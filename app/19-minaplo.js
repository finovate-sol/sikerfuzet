// ============================================================================
//  MAGÁN › QUICK › MI NAPLÓ
//  Amit a „MI megoldja” automatizmus elvégzett helyetted (privat/{uid}_minaplo, a gyorsBe mi_kesz írja).
//  Bejegyzés: { id, d, ido, ts, cim, l, tid, all: kesz|felig|nem|jovahagyva|javitas, ossz, linkek:[{n,u}], maradt, forras }
// ============================================================================
let mnSzuro = 'mind', mnKer = '';
const MN_ALL = { kesz: ['🤖', 'Elkészült', 'kesz'], felig: ['🤝', 'Előkészítve', 'felig'], nem: ['🙋', 'Nem sikerült', 'nem'], jovahagyva: ['✓', 'Jóváhagyva', 'jo'], javitas: ['↻', 'Javításra visszaadva', 'jav'] };
function mnMd(s){
    // kis markdown: **félkövér**, [szöveg](https://…), „- ” listasor
    const sor = esc(s || '').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
        .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, (m, n, u) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`);
    const out = []; let li = false;
    sor.split('\n').forEach(x => { const m = x.match(/^\s*[-•]\s+(.*)$/);
        if(m){ if(!li){ out.push('<ul>'); li = true; } out.push(`<li>${m[1]}</li>`); }
        else { if(li){ out.push('</ul>'); li = false; } if(x.trim()) out.push(`<p>${x}</p>`); } });
    if(li) out.push('</ul>');
    return out.join('');
}
function mnNap(d){
    const ma = new Date(), t = new Date(ma); t.setDate(ma.getDate() - 1);
    const iso = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    if(d === iso(ma)) return 'Ma'; if(d === iso(t)) return 'Tegnap';
    const [y, m, n] = String(d || '').split('-').map(Number); if(!y) return 'Korábban';
    return new Date(y, m - 1, n).toLocaleDateString('hu-HU', { month: 'long', day: 'numeric', weekday: 'long' });
}
function mnIgeny(x, q){
    const f = x.feladat || (q && q.c) || '', ig = x.igeny || (q && q.utasitas) || '', jv = x.javit || (q && q.javit) || '', auto = x.auto || (q && q.auto);
    if(!f && !ig && !jv) return '';
    return `<div class="mn-ig">${f ? `<div><span>📋 Feladat</span>${esc(f)}</div>` : ''}${ig ? `<div><span>💬 Kérés</span>${esc(ig)}</div>` : ''}${jv ? `<div><span>↻ Javítás</span>${esc(jv)}</div>` : ''}
        <small>${auto ? 'Reggel az MI választotta ki' : 'Te adtad át'}</small></div>`;
}
const MN_SZ = { kesz: '#7c3aed', felig: '#d97706', nem: '#94a3b8', jovahagyva: '#059669', javitas: '#2563eb' };
const MN_NAP = ['VAS', 'HÉT', 'KED', 'SZE', 'CSÜ', 'PÉN', 'SZO'];
let mnKiv = null, mnKerNyit = false, mnCache = null;
const mnIsoMa = () => { const x = new Date(); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const mnTeljes = (x, q) => ({ ...x, feladat: x.feladat || (q && q.c) || '', igeny: x.igeny || (q && q.utasitas) || '', javit: x.javit || (q && q.javit) || '', auto: x.auto || !!(q && q.auto) });
const mnSzov = s => String(s || '').replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/^\s*[-•]\s+/gm, '· ').replace(/\s*\n\s*/g, ' ').trim();
function mnKartya(x){
    const a = MN_ALL[x.all] || MN_ALL.kesz, c = MN_SZ[x.all] || MN_SZ.kesz;
    return `<div class="card nl-k nl-k2 mn-k2${x.id === mnKiv ? ' nl-kiv' : ''}" style="--c:${c}"><button type="button" class="nl-k-fo" data-mnkiv="${esc(x.id)}">
        <span class="nl-k2-f"><span class="mn-ik">${a[0]}</span><b>${esc(x.cim)}</b><em>· ${a[1]}</em>${x.ido ? `<small>${esc(x.ido)}</small>` : ''}</span>
        <span class="nl-chipek">${x.feladat ? `<span class="nl-chip">📋 ${esc(x.feladat.length > 60 ? x.feladat.slice(0, 58) + '…' : x.feladat)}</span>` : ''}<span class="nl-chip">${x.auto ? '🌅 Az MI választotta' : '👆 Te adtad át'}</span>${(x.linkek || []).length ? `<span class="nl-chip">🔗 ${x.linkek.length} link</span>` : ''}${x.maradt ? '<span class="nl-chip mn-chip-m">🙋 Rád maradt teendő</span>' : ''}</span>
        ${x.all === 'javitas' && x.javit ? `<span class="mn-javsor">↻ <b>Javítás:</b> ${esc(x.javit.length > 160 ? x.javit.slice(0, 158) + '…' : x.javit)}</span>` : ''}<span class="nl-szov">${esc(mnSzov(x.ossz))}</span>
    </button><div class="mn-reszlet">${mnReszlet(x)}</div></div>`;
}
function mnReszlet(x){
    return `${x.feladat || x.igeny || x.javit ? `<div class="mn-ig">${x.feladat ? `<div><span>📋 Feladat</span>${esc(x.feladat)}</div>` : ''}${x.igeny ? `<div><span>💬 Kérés</span>${esc(x.igeny)}</div>` : ''}${x.javit ? `<div><span>↻ Javítás</span>${esc(x.javit)}</div>` : ''}<small>${x.auto ? 'Reggel az MI választotta ki a mai feladataid közül' : 'Te adtad át az MI-nek'}</small></div>` : ''}
        <div class="mn-sz">${mnMd(x.ossz)}</div>
        ${(x.linkek || []).length ? `<div class="mn-lk">${x.linkek.map(l => `<a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(l.n || 'Link')} ↗</a>`).join('')}</div>` : ''}
        ${x.maradt ? `<div class="mn-mar"><b>Rád maradt:</b> ${esc(x.maradt)}</div>` : ''}
        ${x.lev ? `<p class="mn-forras">📬 A levélfigyelő csendben mentette. A Quickben a „📬 Új levelek” gombbal hívod elő.</p>`
            : ['kesz', 'felig'].includes(x.all) ? `<div class="mn-gombok"><button type="button" class="mn-g jo" data-mnjo="${esc(x.id)}">✓ Jó, kipipálom</button><button type="button" class="mn-g" data-mnjav="${esc(x.id)}">↻ Javítsd…</button></div>`
            : x.all === 'nem' ? `<div class="mn-gombok"><button type="button" class="mn-g" data-mnjav="${esc(x.id)}">↻ Próbáld újra…</button></div>`
            : x.all === 'jovahagyva' ? `<p class="mn-forras">✓ Kész${x.kulso ? ' – a feladatlistában kipipáltad' : ''}.</p>`
            : x.all === 'javitas' ? `<p class="mn-forras">↻ Javításra visszaadva – az MI a következő futásnál átdolgozza (hétköznap 7:40–17:40, óránként).</p>${x.javit ? `<div class="mn-gombok"><button type="button" class="mn-g" data-mnujra="${esc(x.id)}">↻ Újra beküldöm a javítást</button></div>` : ''}` : ''}`;
}
// ===== jóváhagyás / javítás gépről is (ugyanaz, mint a Quick kártyáján) =====
const mnUid = () => (window.sfCurrentUser && window.sfCurrentUser.uid) || (typeof ezUid === 'function' ? ezUid() : '');
async function mnJovahagy(x){
    if(x.l && x.tid && window.sfGtMagan && window.sfGtMagan.patchId) await window.sfGtMagan.patchId(x.l, x.tid, { status: 'completed' }).catch(e => { if(e.status !== 404) throw e; });
    const uid = mnUid();
    await window.sfModPrivat(uid, 'minaplo', d => { const b = (d.bej || []).find(y => y.id === x.id); if(!b) return false; b.all = 'jovahagyva'; b.jts = Date.now(); });
    await window.sfModPrivat(uid, 'mi', d => { let v = false; (d.sor || []).forEach(q => { if(q.id === x.tid || (x.qid && q.qid === x.qid)){ q.all = 'jovahagyva'; v = true; } }); if(!v) return false; });
}
async function mnJavit(x, szoveg){
    const uid = mnUid();
    await window.sfModPrivat(uid, 'mi', d => { const sor = Array.isArray(d.sor) ? d.sor : [];
        const van = sor.find(q => q.id === x.tid && ['kert', 'folyamatban'].includes(q.all));
        if(van){ van.javit = szoveg; van.b = x.id; van.all = 'kert'; delete van.fts; }
        else sor.push({ qid: 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), l: x.l || '', id: x.tid || x.id, c: x.feladat || x.cim, utasitas: x.igeny || '', javit: szoveg, b: x.id, all: 'kert', ts: Date.now(), d: mnIsoMa() });
        d.sor = sor.slice(-200); });
    await window.sfModPrivat(uid, 'minaplo', d => { const b = (d.bej || []).find(y => y.id === x.id); if(!b) return false; b.all = 'javitas'; b.javit = szoveg; });
}
// heti összefoglaló (ugyanaz a becslés, mint a vasárnapi szerveres értesítésben)
const MN_PERC = { kesz: 20, jovahagyva: 20, felig: 10, javitas: 10, nem: 0 };
const mnPercOf = x => Number.isFinite(+x.perc) && +x.perc > 0 ? Math.min(240, +x.perc) : (MN_PERC[x.all] || 0);
const mnOra = p => p < 60 ? `${p} perc` : `${Math.floor(p / 60)} óra${p % 60 ? ' ' + p % 60 + ' p' : ''}`;
function mnHeti(lista){
    const ma = mnIsoMa(), t = new Date(ma + 'T12:00:00'); t.setDate(t.getDate() - 6);
    const tol = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    const het = lista.filter(x => !x.lev && x.d >= tol && x.d <= ma), maradt = het.filter(x => x.maradt && !['jovahagyva', 'nem'].includes(x.all));
    if(!het.length) return '';
    const perc = het.reduce((a, x) => a + mnPercOf(x), 0), kesz = het.filter(x => ['kesz', 'jovahagyva'].includes(x.all)).length, felig = het.filter(x => x.all === 'felig').length;
    return `<section class="mn-heti"><div class="mn-heti-f"><span>Az elmúlt 7 nap</span><b>${mnOra(perc)}</b><em>becsült megtakarítás</em></div>
        <div class="mn-heti-sz"><span><b>${kesz}</b> kész</span><span><b>${felig}</b> előkészítve</span><span><b>${maradt.length}</b> rád maradt</span></div>
        ${maradt.length ? `<ul class="mn-heti-l">${maradt.slice(0, 6).map(x => `<li><button type="button" data-mnkiv="${esc(x.id)}"><b>${esc(x.cim)}</b><span>${esc(x.maradt)}</span></button></li>`).join('')}</ul>` : ''}</section>`;
}
function mnPanel(lista){
    const x = mnKiv && lista.find(y => y.id === mnKiv);
    if(x){ const a = MN_ALL[x.all] || MN_ALL.kesz, c = MN_SZ[x.all] || MN_SZ.kesz, [y, m, n] = String(x.d || '').split('-').map(Number);
        return `<aside class="mn-panel mn-p2" style="--c:${c}"><div class="nl-p2-fej"><span class="mn-ik nagy">${a[0]}</span><span class="nl-p-cim"><small>${y ? new Date(y, m - 1, n).toLocaleDateString('hu-HU', { month: 'long', day: 'numeric', weekday: 'long' }) : ''}${x.ido ? ' · ' + esc(x.ido) : ''}</small><b>${a[1]}</b></span><button type="button" class="nl-p-x" data-mnkiv="" aria-label="Bezárás">×</button></div>
            <div class="nl-p-b"><h3 class="nl-p-h">${esc(x.cim)}</h3>${mnReszlet(x)}${x.forras ? `<p class="mn-forras">Forrás: ${esc(x.forras)}</p>` : ''}</div></aside>`; }
    const het = lista.filter(y => Date.now() - (y.ts || 0) < 7 * 864e5), db = k => lista.filter(y => y.all === k).length;
    const max = Math.max(1, ...Object.keys(MN_ALL).map(db)), te = lista.filter(y => !y.auto).length;
    const cs = (n, v) => `<div class="nl-p-cs"><b>${v}</b><span>${n}</span></div>`;
    return `<aside class="mn-panel"><div class="nl-p-f"><span class="nl-p-k">MI napló</span><b>Áttekintés</b><span class="nl-p-tipp">Kattints egy bejegyzésre a részleteihez</span></div>
        <div class="nl-p-b">${mnHeti(lista)}<div class="nl-p-csempek">${cs('Összes feladat', lista.length)}${cs('Az elmúlt héten', het.length)}</div>
            ${lista.length ? `<h4 class="nl-p-c">Állapot</h4><div class="nl-p-hl">${Object.entries(MN_ALL).map(([k, a]) => `<div><span class="mn-ik kicsi">${a[0]}</span><span class="sav"><i style="width:${Math.round(db(k) / max * 100)}%;background:${MN_SZ[k]}"></i></span><em>${db(k)}</em></div>`).join('')}</div>
            <h4 class="nl-p-c">Ki adta</h4><div class="nl-p-tev"><span>👆 Te adtad át<em>${te}</em></span><span>🌅 Az MI választotta<em>${lista.length - te}</em></span></div>
            <h4 class="nl-p-c">Rád maradt</h4><div class="nl-p-tev"><span>🙋 Befejezendő<em>${lista.filter(y => y.maradt && !['jovahagyva', 'nem'].includes(y.all)).length}</em></span></div>` : '<p class="nl-p-ures">Még nincs bejegyzés.</p>'}
            <p class="mn-tipp">Feladatot a Quickben a 🤖 jelre koppintva, vagy a feladat szerkesztőjében adhatsz át. Az MI semmit nem küld el és nem fizet ki helyetted.</p></div></aside>`;
}
// ha a feladatot máshol (Feladatok, Quick, Google Tasks) kipipáltad, az MI napló bejegyzése is „Jóváhagyva” lesz
let mnSzinkT = 0;
// ---- MI-költés összesítő (a szerver ai_koltes naplójából: Claude, Gemini, diktálás) ----
let mnKolt = {}, mnKoltHo = '', mnKoltTolt = false, mnKoltHiba = '';
const mnUsd = v => { v = Number(v) || 0; return v === 0 ? '0 $' : v < 0.01 ? v.toFixed(4).replace('.', ',') + ' $' : v.toFixed(v < 1 ? 3 : 2).replace('.', ',') + ' $'; };
const MN_HO = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];
const mnHoNev = h => { const [y, m] = String(h || '').split('-').map(Number); return y ? `${y}. ${MN_HO[m - 1]}` : ''; };
async function mnKoltBetolt(ho){
    if(mnKoltTolt) return; mnKoltTolt = true; mnKoltHiba = '';
    try { if(typeof window.sfStravaHivas !== 'function') throw new Error('A szerverkapcsolat még nem állt fel.');
        const r = await window.sfStravaHivas('aiKoltes', ho ? { ho } : {}); mnKolt[r.kert] = r; if(!mnKoltHo) mnKoltHo = r.kert; }
    catch(e){ mnKoltHiba = /not[- ]found|internal/i.test(String(e && e.message)) ? 'Az összesítő a szerveren még nincs telepítve (aiKoltes).' : String(e && e.message || e).slice(0, 160); }
    mnKoltTolt = false; renderMiNaplo();
}
function mnKoltNezet(){
    const r = mnKolt[mnKoltHo] || Object.values(mnKolt)[0];
    if(!r){ if(!mnKoltHiba) mnKoltBetolt(mnKoltHo); return mnKoltHiba ? `<div class="card pv-ures">${esc(mnKoltHiba)}</div>` : '<div class="card pv-ures">Betöltöm a költéseket…</div>'; }
    const h = (r.honapok || []).find(x => x.ho === r.kert) || r, ossz = (h.claude || 0) + (h.gemini || 0) + (h.stt || 0);
    const max = Math.max(0.0001, ...(r.honapok || []).map(x => x.claude + x.gemini + x.stt));
    const hoGomb = (r.honapok || []).slice().reverse().map(x => { const o = x.claude + x.gemini + x.stt;
        return `<button type="button" class="mk-ho${x.ho === r.kert ? ' on' : ''}" data-mnkho="${esc(x.ho)}"><i style="height:${Math.max(3, Math.round(o / max * 56))}px"></i><b>${mnUsd(o)}</b><small>${esc(mnHoNev(x.ho))}</small></button>`; }).join('');
    const doboz = (ik, n, usd, al, sz) => `<div class="mk-d" style="--c:${sz}"><span>${ik} ${n}</span><b>${usd}</b><small>${al}</small></div>`;
    const napok = {}; (r.tetelek || []).forEach(t => { const d = t.ts ? new Date(t.ts) : null, k = d ? d.toLocaleDateString('sv-SE') : '–'; (napok[k] = napok[k] || []).push(t); });
    const ikon = mi => /Claude/.test(mi) ? '✨' : /Gemini/.test(mi) ? '🔷' : '🎙️';
    const tok = t => t.tok_be || t.tok_ki ? `${(t.tok_be || 0).toLocaleString('hu-HU')} + ${(t.tok_ki || 0).toLocaleString('hu-HU')} token` : t.mp ? `${t.mp} mp` : '';
    const lista = Object.entries(napok).map(([d, l]) => `<div class="mk-nap"><div class="mk-nf"><b>${d === '–' ? '–' : new Date(d).toLocaleDateString('hu-HU', { month: 'long', day: 'numeric', weekday: 'short' })}</b><em>${mnUsd(l.reduce((a, t) => a + (Number(t.usd) || 0), 0))}</em></div>
        ${l.map(t => `<div class="mk-t"><span class="mk-ik">${ikon(t.mi)}</span><div><b>${esc(t.mire || t.mi)}</b><small>${esc(t.mi)}${t.ts ? ' · ' + new Date(t.ts).toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' }) : ''}${tok(t) ? ' · ' + tok(t) : ''}</small></div><em>${t.mi === 'Diktálás' ? 'ingyenes keret' : mnUsd(t.usd)}</em></div>`).join('')}</div>`).join('');
    return `<section class="mk"><div class="mk-fej"><span>MI-költés · ${esc(mnHoNev(r.kert))}</span><b>${mnUsd(ossz)}</b><em>≈ ${Math.round(ossz * 370).toLocaleString('hu-HU')} Ft</em></div>
        <div class="mk-dk">${doboz('✨', 'Claude', mnUsd(h.claude), `${h.claudeDb} kérdés · keret ${h.claudeKorlat} $`, '#7c3aed')}${doboz('🔷', 'Gemini', mnUsd(h.gemini), `${h.geminiDb} hívás · becsült listaár`, '#2563eb')}${doboz('🎙️', 'Diktálás', h.stt ? mnUsd(h.stt) : '0 $', `${String(h.sttPerc).replace('.', ',')} perc / ${h.sttIngyen} ingyenes`, '#0d9488')}</div>
        ${(r.honapok || []).length > 1 ? `<div class="mk-hok">${hoGomb}</div>` : ''}
        ${h.claudeKorlat ? `<div class="mk-keret"><span>Claude havi keret</span><i><u style="width:${Math.min(100, Math.round(h.claude / h.claudeKorlat * 100))}%"></u></i><small>${mnUsd(h.claude)} / ${h.claudeKorlat} $</small></div>` : ''}
        <h4 class="mk-c">Kérések</h4>${lista || '<p class="mn-tipp">Ebben a hónapban még nincs naplózott MI-kérés.</p>'}
        <p class="mn-tipp">A Gemini díja becsült listaár; ingyenes kulccsal valójában 0 Ft. Az ütemezett MI-munkák (reggeli eligazítás, levélfigyelő, a fenti napló feladatai) a Claude-előfizetésben futnak, külön díj nélkül. A tételes napló ettől a frissítéstől indul.</p></section>`;
}
async function mnKeszSzinkron(){
    if(Date.now() - mnSzinkT < 60000 || !mnCache || !window.sfGtMagan || !window.sfGtMagan.getId) return; mnSzinkT = Date.now();
    const tol = new Date(Date.now() - 21 * 864e5).toISOString().slice(0, 10), volt = new Set();
    const jelolt = mnCache.filter(x => !x.lev && x.l && x.tid && ['kesz', 'felig', 'javitas'].includes(x.all) && (x.d || '') >= tol)
        .filter(x => { const k = x.l + '|' + x.tid; if(volt.has(k)) return false; volt.add(k); return true; }).slice(0, 40);
    if(!jelolt.length) return;
    const kesz = new Set();
    await Promise.all(jelolt.map(x => window.sfGtMagan.getId(x.l, x.tid).then(t => { if(t && t.status === 'completed') kesz.add(x.tid); }).catch(() => {})));
    if(!kesz.size) return;
    const uid = mnUid(); if(!uid) return;
    const most = Date.now();
    await window.sfModPrivat(uid, 'minaplo', d => { let v = false; (d.bej || []).forEach(b => { if(kesz.has(b.tid) && ['kesz', 'felig', 'javitas'].includes(b.all)){ b.all = 'jovahagyva'; b.jts = most; b.kulso = 1; v = true; } }); if(!v) return false; }).catch(e => console.warn('MI napló szinkron', e));
    await window.sfModPrivat(uid, 'mi', d => { let v = false; (d.sor || []).forEach(q => { if(kesz.has(q.id) && q.all !== 'jovahagyva'){ q.all = 'jovahagyva'; v = true; } }); if(!v) return false; }).catch(() => {});
    mnCache.forEach(x => { if(kesz.has(x.tid) && ['kesz', 'felig', 'javitas'].includes(x.all)){ x.all = 'jovahagyva'; x.jts = most; x.kulso = 1; } });
    renderMiNaplo(false);
}
async function renderMiNaplo(friss){
    const host = document.getElementById('mnBody'); if(!host) return;
    if(typeof ezMasNezet === 'function' && ezMasNezet()){ host.innerHTML = `<div class="card pv-ures">Az MI napló privát – ránézés módban nem látszik.</div>`; return; }
    if(!host.innerHTML) host.innerHTML = typeof sfVaz === 'function' ? sfVaz() : '';
    if(friss || !mnCache){
        const tolt = k => (friss && typeof prvBetoltSzerverrol === 'function' ? prvBetoltSzerverrol(k) : prvBetolt(k));
        const [d, mi] = await Promise.all([tolt('minaplo'), tolt('mi').catch(() => ({}))]);
        const sorQ = {}; (Array.isArray(mi && mi.sor) ? mi.sor : []).forEach(x => { if(x.qid) sorQ[x.qid] = x; });
        mnCache = (Array.isArray(d && d.bej) ? d.bej : []).map(x => mnTeljes(x, sorQ[x.qid])).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    }
    mnKeszSzinkron();
    const lap = document.getElementById('page-minaplo'); if(!lap || lap.hidden) return;
    const lista = mnCache, q = mnKer.trim().toLowerCase(), ma = mnIsoMa();
    const latszik = lista.filter(x => (mnSzuro === 'mind' || x.all === mnSzuro) && (!q || [x.cim, x.ossz, x.maradt, x.feladat, x.igeny].join(' ').toLowerCase().includes(q)));
    const db = k => lista.filter(x => x.all === k && !x.lev).length;
    const tab = (k, n) => `<button type="button" data-mnszuro="${k}"${mnSzuro === k ? ' class="on"' : ''}>${n}</button>`;
    const napok = []; latszik.forEach(x => { const u = napok[napok.length - 1]; if(u && u.d === x.d) u.l.push(x); else napok.push({ d: x.d, l: [x] }); });
    const sorok = napok.map(n => { const [y, m, dd] = String(n.d || '').split('-').map(Number), dt = new Date(y, m - 1, dd);
        return `<div class="nl-tv-sor${n.d === ma ? ' ma' : ''}"><div class="nl-tv-d"><b>${dd || '–'}</b><small>${n.d === ma ? 'MA' : y ? MN_NAP[dt.getDay()] : ''}</small></div>
            <div class="nl-tv-v"><i style="background:${MN_SZ[n.l[0].all] || MN_SZ.kesz}"></i></div><div class="nl-tv-k">${n.l.map(mnKartya).join('')}</div></div>`; }).join('');
    const utolso = lista[0] && lista[0].d, ota = utolso ? Math.round((new Date(ma) - new Date(utolso)) / 864e5) : null;
    // a többi magán oldal szabványos fejléce: hős blokk (gépen a fejléc címe alatti sor lesz), fülek és kereső a Napló mintájára (gépen a fejlécbe kerülnek)
    const het7 = lista.filter(x => !x.lev && Date.now() - (x.ts || 0) < 7 * 864e5 && x.all !== 'nem').length;
    host.innerHTML = `<div class="sf-hos"><span class="c">MI napló</span><b>${lista.length}</b><span class="s">${lista.length ? `az elmúlt héten ${het7} feladatot vett le rólad az MI` : 'amit az MI elvégzett helyetted'}</span></div>
        <div class="mn-vez"><div class="pz-seg2 nl-tabok">${tab('mind', 'Mind')}${tab('kesz', 'Elkészült')}${tab('felig', 'Előkészítve')}${tab('jovahagyva', 'Jóváhagyva')}${db('javitas') ? tab('javitas', 'Javításra') : ''}${db('nem') ? tab('nem', 'Nem sikerült') : ''}${tab('koltes', '💰 Költés')}</div>
            <div class="nl-fej mn-nlfej"><button type="button" class="nl-ker-g${mnKerNyit || mnKer ? ' on' : ''}" data-mnkerg aria-label="Keresés"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 11m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M21 21l-5-5"/></svg></button></div></div>
        ${mnKerNyit || mnKer ? `<input type="search" class="nl-ker mn-ker" data-mnker value="${esc(mnKer)}" placeholder="Keresés a feladatokban, összefoglalókban…" autocomplete="off">` : ''}
        <div class="mn-ket"><div class="mn-bal">${mnSzuro === 'koltes' ? mnKoltNezet() : `${mnSzuro === 'mind' && !mnKer ? `<div class="mn-heti-mob">${mnHeti(lista)}</div>` : ''}${lista.length ? `<p class="nl-ota mn-ota">${ota === 0 ? 'Ma is dolgozott helyetted az MI ✓' : ota != null ? `${ota} napja volt az utolsó MI-munka` : ''}</p>` : ''}
            ${sorok ? `<div class="nl-tv">${sorok}</div>` : lista.length ? '<div class="card pv-ures">Nincs találat.</div>'
                : `<section class="card pv-kartya pv-ures-k"><h4 class="pv-cim">Még nincs bejegyzés</h4><p>A Quickben a feladat melletti <b>🤖</b> jelre koppintva, vagy a feladat szerkesztőjében a <b>MI megoldja</b> gombbal adhatsz át feladatot, és reggelente az MI magától is kiválasztja, mit tud megcsinálni. Amit elvégez, itt találod.</p></section>`}`}</div>
            ${mnPanel(lista)}</div>`;
}
window.sfShowMiNaplo = () => renderMiNaplo(true);
document.addEventListener('click', async e => {
    if(!e.target.closest || !e.target.closest('#page-minaplo')) return;
    const s = e.target.closest('[data-mnszuro]'); if(s){ mnSzuro = s.dataset.mnszuro; if(mnSzuro === 'koltes' && mnKoltHo){ delete mnKolt[mnKoltHo]; mnKoltHiba = ''; } renderMiNaplo(); return; }
    const kh = e.target.closest('[data-mnkho]'); if(kh){ mnKoltHo = kh.dataset.mnkho; if(!mnKolt[mnKoltHo]) mnKoltBetolt(mnKoltHo); renderMiNaplo(); return; }
    if(e.target.closest('[data-mnkerg]')){ mnKerNyit = !(mnKerNyit || mnKer); if(!mnKerNyit) mnKer = ''; await renderMiNaplo(); const i = document.querySelector('[data-mnker]'); if(i) i.focus(); return; }
    const uj = e.target.closest('[data-mnujra]');
    if(uj){ const x = (mnCache || []).find(y => y.id === uj.dataset.mnujra); if(!x || !x.javit) return; uj.disabled = true; uj.textContent = 'Beküldöm…';
        try { await mnJavit(x, x.javit); if(typeof sfToast === 'function') sfToast('Újra beküldve – az MI a következő futásnál átdolgozza'); await renderMiNaplo(true); }
        catch(er){ uj.disabled = false; uj.textContent = 'Nem sikerült – újra'; } return; }
    const jo = e.target.closest('[data-mnjo]'), jv = e.target.closest('[data-mnjav]');
    if(jo || jv){ const x = (mnCache || []).find(y => y.id === (jo || jv).dataset[jo ? 'mnjo' : 'mnjav']); if(!x) return;
        const g = jo || jv; let szoveg = '';
        if(jv){ szoveg = (await mnSzovegAblak(x.all === 'nem' ? 'Mit próbáljon másképp az MI?' : 'Mit javítson az MI?', x.c || x.cim || '') || '').trim(); if(!szoveg) return; }
        g.disabled = true; g.textContent = jo ? 'Kipipálom…' : 'Átadom…';
        try { if(jo) await mnJovahagy(x); else await mnJavit(x, szoveg);
            if(typeof sfToast === 'function') sfToast(jo ? 'Jóváhagyva, a feladat kipipálva ✓' : 'Visszaadva az MI-nek – a következő futásnál átdolgozza');
            await renderMiNaplo(true);
        } catch(er){ g.disabled = false; g.textContent = 'Nem sikerült – újra'; console.warn('MI napló', er); }
        return; }
    const k = e.target.closest('[data-mnkiv]'); if(k){ if(e.target.closest('a')) return; const id = k.dataset.mnkiv; mnKiv = id && mnKiv !== id ? id : null; renderMiNaplo(); }
});
document.addEventListener('input', e => {
    if(!e.target.matches || !e.target.matches('[data-mnker]')) return;
    mnKer = e.target.value; const pos = e.target.selectionStart;
    renderMiNaplo().then(() => { const i = document.querySelector('[data-mnker]'); if(i){ i.focus(); try { i.setSelectionRange(pos, pos); } catch(_){} } });
});

// Javítás szövege: rendes ablak többsoros mezővel (a böngésző prompt() helyett)
function mnSzovegAblak(cim, targy){
    return new Promise(ok => {
        const e_ = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
        const ov = document.createElement('div'); ov.className = 'modal-overlay'; ov.style.zIndex = '10050';
        ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true" style="max-width:500px"><div class="modal-head"><h3>${e_(cim)}</h3><button class="modal-x" data-mnsx aria-label="Bezárás">&times;</button></div>
            <div class="modal-body">${targy ? `<p style="margin:0 0 10px;font-size:13.5px;color:var(--muted)">„${e_(targy)}”</p>` : ''}
            <textarea rows="6" style="width:100%;box-sizing:border-box;min-height:140px;resize:vertical;border:1px solid var(--border,#dbe2ec);border-radius:12px;padding:11px 13px;font:inherit;font-size:14.5px;line-height:1.45" placeholder="pl. rövidebben, tegezve, és kérdezz rá a határidőre is"></textarea></div>
            <div class="modal-foot"><button class="btn" data-mnsx>Mégse</button><button class="pv-ment" data-mnsok disabled>Átadom javításra</button></div></div>`;
        document.body.appendChild(ov);
        const t = ov.querySelector('textarea'), g = ov.querySelector('[data-mnsok]');
        t.addEventListener('input', () => { g.disabled = !t.value.trim(); }); setTimeout(() => t.focus(), 60);
        const vege = v => { document.removeEventListener('keydown', bill, true); ov.remove(); ok(v); };
        const bill = e => { if(e.key === 'Escape'){ e.preventDefault(); vege(null); } else if(e.key === 'Enter' && (e.metaKey || e.ctrlKey) && t.value.trim()){ e.preventDefault(); vege(t.value.trim()); } };
        document.addEventListener('keydown', bill, true);
        ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('[data-mnsx]')) return vege(null); if(e.target.closest('[data-mnsok]') && t.value.trim()) vege(t.value.trim()); });
    });
}
