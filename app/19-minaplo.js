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
async function renderMiNaplo(friss){
    const host = document.getElementById('mnBody'); if(!host) return;
    if(typeof ezMasNezet === 'function' && ezMasNezet()){ host.innerHTML = `<div class="card pv-ures">Az MI napló privát – ránézés módban nem látszik.</div>`; return; }
    if(!host.innerHTML) host.innerHTML = typeof sfVaz === 'function' ? sfVaz() : '';
    const d = await (friss && typeof prvBetoltSzerverrol === 'function' ? prvBetoltSzerverrol('minaplo') : prvBetolt('minaplo'));
    // a régebbi bejegyzéseknél a feladat és a kérés az átadási sorból (privat/{uid}_mi) jön
    const mi = await (friss && typeof prvBetoltSzerverrol === 'function' ? prvBetoltSzerverrol('mi') : prvBetolt('mi')).catch(() => ({}));
    const sorQ = {}; (Array.isArray(mi && mi.sor) ? mi.sor : []).forEach(x => { if(x.qid) sorQ[x.qid] = x; });
    const lap = document.getElementById('page-minaplo'); if(!lap || lap.hidden) return;
    const lista = (Array.isArray(d.bej) ? d.bej : []).slice().sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const q = mnKer.trim().toLowerCase();
    const latszik = lista.filter(x => (mnSzuro === 'mind' || x.all === mnSzuro) && (!q || [x.cim, x.ossz, x.maradt, x.feladat, x.igeny].join(' ').toLowerCase().includes(q)));
    const db = k => lista.filter(x => x.all === k).length;
    const csop = []; latszik.forEach(x => { const g = csop.find(y => y.d === x.d); if(g) g.l.push(x); else csop.push({ d: x.d, l: [x] }); });
    const chip = (k, n) => `<button type="button" class="${mnSzuro === k ? 'on' : ''}" data-mnszuro="${k}">${n}</button>`;
    const het = lista.filter(x => Date.now() - (x.ts || 0) < 7 * 864e5 && x.all !== 'nem').length;
    const kartya = x => { const a = MN_ALL[x.all] || MN_ALL.kesz;
        return `<article class="mn-k mn-${a[2]}"><div class="mn-f"><span class="mn-all">${a[0]} ${a[1]}</span><span class="mn-ido">${esc(x.ido || '')}${x.forras ? ' · ' + esc(x.forras) : ''}</span></div>
            <h4>${esc(x.cim)}</h4>${mnIgeny(x, sorQ[x.qid])}<div class="mn-sz">${mnMd(x.ossz)}</div>
            ${(x.linkek || []).length ? `<div class="mn-lk">${x.linkek.map(l => `<a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(l.n || 'Link')} ↗</a>`).join('')}</div>` : ''}
            ${x.maradt ? `<div class="mn-mar"><b>Rád maradt:</b> ${esc(x.maradt)}</div>` : ''}</article>`; };
    host.innerHTML = `
        <div class="sf-hos"><span class="c">MI napló</span><b>${lista.length}</b><span class="s">${lista.length ? `az elmúlt héten <b>${het}</b> feladatot vett le rólad az MI` : 'amit az MI elvégez helyetted, itt dokumentálódik'}</span></div>
        ${lista.length ? `<div class="mt-szur"><input type="search" class="mt-ker" data-mnker value="${esc(mnKer)}" placeholder="Keresés az MI naplóban…" aria-label="Keresés az MI naplóban">
            <div class="pv-chipek mt-chipek">${chip('mind', 'Mind')}${db('kesz') ? chip('kesz', `🤖 Elkészült (${db('kesz')})`) : ''}${db('felig') ? chip('felig', `🤝 Előkészítve (${db('felig')})`) : ''}${db('jovahagyva') ? chip('jovahagyva', `✓ Jóváhagyva (${db('jovahagyva')})`) : ''}${db('javitas') ? chip('javitas', `↻ Javításra (${db('javitas')})`) : ''}${db('nem') ? chip('nem', `🙋 Nem sikerült (${db('nem')})`) : ''}</div></div>
            ${csop.length ? csop.map(g => `<h4 class="mt-cs">${esc(mnNap(g.d))}<span>${g.l.length}</span></h4><section class="card mn-lista">${g.l.map(kartya).join('')}</section>`).join('') : '<div class="card pv-ures">Nincs találat.</div>'}`
        : `<section class="card pv-kartya pv-ures-k"><h4 class="pv-cim">Még nincs bejegyzés</h4><p>A Quickben egy feladat szerkesztőjében a <b>🤖 MI megoldja</b> gombbal adhatsz át feladatot, és reggelente az MI magától is kiválasztja, mit tud megcsinálni a mai teendőidből. Amit elvégez – vázlat, utánajárás, összefoglaló –, itt találod, a linkekkel együtt. Semmit nem küld el és nem fizet ki helyetted.</p></section>`}`;
}
window.sfShowMiNaplo = () => renderMiNaplo(true);
document.addEventListener('click', e => {
    const s = e.target.closest('[data-mnszuro]'); if(!s) return;
    mnSzuro = s.dataset.mnszuro; renderMiNaplo();
});
document.addEventListener('input', e => {
    if(!e.target.matches || !e.target.matches('[data-mnker]')) return;
    mnKer = e.target.value; const pos = e.target.selectionStart;
    renderMiNaplo().then(() => { const i = document.querySelector('[data-mnker]'); if(i){ i.focus(); try { i.setSelectionRange(pos, pos); } catch(_){} } });
});
