// Sikerfüzet – Edzés
// (Az app/app.js-ből kiszervezve. A fájlok sorrendje az index.html-ben számít: mind ugyanabban a globális térben futnak.)
// ===== Stoa: Edzés · Ma (design_handoff_edzes) =====
let ezStSel = null, ezStSzabaly = false, ezStKapcs = false;
// Lépések: gyakorlatok (név + mennyiség) és a leírás sorai; körök = a gyakorlatok szettszáma (legnagyobb).
function ezStLepesek(e){
    const l = (e.gyak || []).map(g => { const gy = ezGyak(g.gid); if(!gy) return null;
        const q = gy.tip === 'ido' ? `${g.mp || 0} mp` : gy.tip === 'tavido' ? `${g.m || 0} m` : g.ism ? `${g.ism2 ? g.ism + '–' + g.ism2 : g.ism} db` : '';
        return { n: gy.n + (g.megj ? ` (${g.megj})` : ''), q, sz: g.sz || 1 }; }).filter(Boolean);
    for(const x of String(e.leiras || '').split('\n').map(x => x.trim()).filter(Boolean)) l.push({ n: x, q: '', sz: 1 });
    return { l, kor: Math.max(1, ...l.map(x => x.sz)) };
}
const EZ_ST_SZIN = { fut:'var(--oc-ac2)', ero:'var(--oc-ac)', bri:'var(--oc-ac7)', usz:'var(--oc-ac2-8)' };
const ezStSzin = sp => EZ_ST_SZIN[sp] || '#6b7f88';
// Az edzés neve alapján pontosabb ikon (foci, túra, tenisz, snowboard…); ha nincs találat, a sportág ikonja.
const EZ_NEV_IK = [
    [/foci|futball|labdarúg|football|soccer/, 'M12 3a9 9 0 1 0 .01 0M12 7.5l3.8 2.8-1.4 4.4H9.6L8.2 10.3zM12 7.5V3.2M15.8 10.3l4.3-1.4M14.4 14.7l2.6 3.7M9.6 14.7 7 18.4M8.2 10.3 3.9 8.9', 'Foci'],
    [/kosár|basket|röplabda|volley|kézilabda|handball/, 'M12 3a9 9 0 1 0 .01 0M3 12h18M12 3v18M5.6 5.6c3 3 3 9.8 0 12.8M18.4 5.6c-3 3-3 9.8 0 12.8', 'Labdajáték'],
    [/tenisz|padel|squash|tollas|badminton|ping.?pong|asztalitenisz/, 'M14.5 3.5a5.5 5.5 0 1 0 .01 0M10.6 13.4 4 20M3 19l2 2M12 6.5l5 5M10.5 9l5 5', 'Tenisz / ütős'],
    [/snowboard|síel|sielés|(^|[\s–-])sí($|[\s–-])|\bski|korcsoly|szánkó/, 'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 3.5l3 2 3-2M9 20.5l3-2 3 2M4 10.5l3.2-.8-.8-3.2M20 13.5l-3.2.8.8 3.2M4 13.5l3.2.8-.8 3.2M20 10.5l-3.2-.8.8-3.2', 'Snowboard / sí'],
    [/túr[aá]|hegy|hike|hiking|trekking|nordic/, 'M2 20 9 8l4 6.5 2.5-3.5L22 20zM9 8l1.8 3', 'Túrázás'],
    [/séta|gyalog|walk/, 'M13 2.5a1.6 1.6 0 1 0 .01 0M9.5 21l2.2-6.5M14 21l-1.5-4.5-1-3 1-4.5M12.5 9 9 10.5 7.5 14M12.5 9l2.5 3 3 1', 'Séta'],
    [/evez|rowing|kajak|kenu|sup\b/, 'M2 17c3.3 2 6.7 2 10 0s6.7-2 10 0M4.5 14 19.5 4M7.5 12l-2 4.5M16 6.3l2.3 3.2', 'Evezés'],
    [/ellipt|taposó|stepper|lépcső/, 'M5 21h14M8.5 21 12 10l3.5 11M12 10V5M8 3.5h8M6.5 8.5 12 10l5.5-1.5', 'Elliptikus'],
    [/tánc|zumba|dance|aerobic/, 'M9 18V5.5l11-2v12.5M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M20 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M9 9.5l11-2', 'Tánc'],
    [/jóga|yoga|pilates|nyújt|stretch/, 'M12 3.5a1.8 1.8 0 1 0 .01 0M12 7.5v6M5 10l7 1.5 7-1.5M8 21l4-7.5 4 7.5M5 21h14', 'Jóga / nyújtás'],
    [/box|ökölv|küzd|harcm|judo|karate|thai|mma/, 'M7 10V7a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v6a5 5 0 0 1-5 5h-1a4 4 0 0 1-4-4zM7 10h6M10 18v3h4v-3', 'Küzdősport'],
    [/mász|bouldering|climb/, 'M7 21l3-6-2-4 3-5 4 1M15 7l3 3-2 5 2 6M11 6a1.5 1.5 0 1 0 .01 0M5 3l2 2M19 14l2-1', 'Mászás'],
    [/golf/, 'M12 18V3l7 3.5-7 3.5M8 18.5c0 1.4 1.8 2.5 4 2.5s4-1.1 4-2.5S14.2 16 12 16s-4 1.1-4 2.5', 'Golf'],
    [/interval|gyorsít|sprint|fartlek|800 ?m|400 ?m/, 'M13 2 4.5 13.5H11L10 22l8.5-11.5H12z', 'Intervallum'],
    [/tempó|küszöb|threshold/, 'M4.5 18a8.5 8.5 0 1 1 15 0M12 14l4-5M12 14a1.3 1.3 0 1 0 .01 0', 'Tempófutás'],
    [/hosszú|long run|félmaraton|maraton/, 'M5 21c0-6 6-5 6-10S6 6 6 3M19 21c0-6-6-5-6-10s5-5 5-8M12 19v1M12 14v1M12 9v1', 'Hosszú futás'],
];
// az „Egyéb” sportágon belül mi volt: a név szerinti címke, ennek híján a név eleje
const ezEgyCimke = n => { const k = String(n || '').toLowerCase(); for(const [re, , c] of EZ_NEV_IK) if(re.test(k)) return c; const t = String(n || '').split(/\s+[–—-]\s+|[,(]/)[0].trim(); return t ? t[0].toUpperCase() + t.slice(1) : 'Egyéb'; };
const ezIkP = (sp, n) => { if(n){ const k = String(n).toLowerCase(); for(const [re, d] of EZ_NEV_IK) if(re.test(k)) return d; } return ezSp(sp)[2]; };
const ezStIk = (sp, cls, n) => `<i class="st-ez-ik ${cls || ''}" style="--sz:${ezStSzin(sp)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ezIkP(sp, n)}"/></svg></i>`;
const EZ_ST_ALL = { ok:'Teljesítve', resz:'Részben', ki:'Kihagyva', jel:'Nincs jelölve', terv:'Tervezett', var:'Strava-ra vár', pih:'Pihenő' };
function ezStMaHtml(){
    const ma = ezMa(), het = ezHet7(ezHet);
    if(!ezStSel || !het.includes(ezStSel)) ezStSel = het.includes(ma) ? ma : het[0];
    const sel = ezStSel, st = ezStat(het), dS = ezD(sel);
    const PIP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>', XX = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
    const ZZ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h6l-6 8h6M14 4h6l-6 8h6"/></svg>';
    const korong = s => { const l = ezNapLista(s), ed = l.filter(e => e.sport !== 'pih');
        if(!ed.length) return `<span class="ko pih">${ZZ}</span>`;
        const a = ed.map(e => ezAll(e, s));
        if(a.every(x => x === 'ok')) return `<span class="ko ok">${PIP}</span>`;
        if(a.some(x => x === 'ok' || x === 'resz')) return `<span class="ko resz">${PIP}</span>`;
        if(a.every(x => x === 'ki' || x === 'jel')) return `<span class="ko ki">${XX}</span>`;
        return `<span class="ko terv" style="--sz:${ezStSzin(ed[0].sport)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ezSp(ed[0].sport)[2]}"/></svg></span>`; };
    const hetsav = `<div class="st-ez-hf"><span><b>${ezHet === ezHetfo(ma) ? 'Ez a hét' : 'A hét'}</b> · ${esc(ezHetCim(ezHet))}</span>
            ${ezHet !== ezHetfo(ma) ? '<span class="g"><button type="button" data-ezlep="0">Ma</button></span>' : ''}
            <em>${st.ok} / ${st.n} kész</em></div>
        <div class="st-ez-het">${het.map((s, i) => `<button type="button" class="${s === sel ? 'on' : ''}${s === ma ? ' ma' : ''}" data-ezstnap="${s}"><span class="n">${EZ_NAP_R[i]}</span><b>${+s.slice(8)}</b>${korong(s)}</button>`).join('')}</div>`;
    const l = ezIdoRend(ezNapLista(sel)), ed = l.filter(e => e.sport !== 'pih');
    const fo = ed.find(e => ['terv', 'var', 'jel'].includes(ezAll(e, sel))) || ed[0] || null;
    const kicker = `${sel === ma ? 'Ma · ' : sel === ezPlusz(ma, 1) ? 'Holnap · ' : sel === ezPlusz(ma, -1) ? 'Tegnap · ' : ''}${EZ_NAP[ezNapIdx(sel)]}, ${EZ_HO_R[dS.getMonth()]} ${dS.getDate()}.`;
    let kartya;
    if(fo){
        // a hős maga az edzés: a kártyában csak a gyakorlatok és a gombok; több edzésnél a kártyák nevet kapnak
        const egyK = (e, nevvel) => {
            const er = ezEr(e, sel), a = er.a, { l: lep, kor } = ezStLepesek(e), lezart = ['ok', 'resz'].includes(a), kihagyva = a === 'ki';
            const jel = (allas, cls, t) => `<button type="button" class="${cls}" data-ezjel="${allas}" data-ezd="${sel}" data-ezid="${esc(e.id)}">${t}</button>`;
            const ath = t => `<button type="button" class="${t ? 'pk' : ''}" data-ezstath="${sel}|${esc(e.id)}">${t || 'Áthelyezés'}</button>`;
            const fej = nevvel ? `<div class="fej"><div class="t"><h3>${esc(e.n)}</h3><span class="m">${esc([e.ido, ezCel(e) !== '—' ? ezCel(e) : ''].filter(Boolean).join(' · '))}</span></div><span class="all a-${a}">${EZ_ST_ALL[a] || ''}</span></div>` : '';
            const gb = kihagyva ? ath('Pótlás áthelyezéssel')
                : lezart ? jel('terv', 'mas', 'Visszavonás')
                : `${lep.length ? `<button type="button" class="p" data-ezstinditas="${sel}|${esc(e.id)}">▶ Indítás</button>` : ''}${jel('ok', lep.length ? 'mas' : 'p', '✓ Kész')}`;
            const sz = kihagyva ? `${jel('ok', '', 'Mégis megvolt')}${jel('resz', '', 'Részben')}<button type="button" data-ezsttorol="${sel}|${esc(e.id)}">Törlés</button>`
                : `${lezart ? '' : jel('ki', '', 'Kihagyom') + jel('resz', '', 'Részben')}${ath('')}<button type="button" data-ezszerk data-ezd="${sel}" data-ezid="${esc(e.id)}">Módosítás</button>`;
            return `<article class="st-ez-nap${nevvel ? ' nevvel' : ''}${kihagyva ? ' ki' : ''}"><i class="dk"></i>${fej}
            ${lep.length ? `<div class="lep">${lep.map((x, i) => `<div><i>${i + 1}</i><span>${esc(x.n)}</span>${x.q ? `<em>${esc(x.q)}</em>` : ''}</div>`).join('')}${kor > 1 ? `<span class="kor">× ${kor} kör</span>` : ''}</div>` : ''}
            <div class="gb">${gb}</div><div class="sz">${sz}</div>${lezart ? ezErzHtml(e, sel) : ''}</article>`; };
        const tobb = ed.length > 1;
        kartya = tobb ? ed.map(e => egyK(e, true)).join('') : egyK(fo, false);
        const er = ezEr(fo, sel), a = er.a;
        const sv = er.src === 'strava' && er.akt && er.akt.length;
        kartya += `<div class="st-ez-sv${sv || a === 'ok' ? ' ok' : ''}"><i>S</i><span><b>${sv ? 'Strava által validálva ✓' : 'Strava-ellenőrzés'}</b><em>${sv ? esc(er.akt.map(x => x.n).join(', ')) + ' · ' + esc(ezAktSzoveg({ perc: er.tp, km: er.tk })) : !ezStravaKapcs() ? 'Nincs összekötve – kézzel jelölöd' : `${ezSvSzoveg(fo, sel, er).replace(/^Strava: /, '')} · szinkron: ${esc(ezSzinkIdo())}`}</em></span>
            <button type="button" data-ezstszab aria-label="Szabály" aria-expanded="${ezStSzabaly}">i</button></div>${ezStSzabaly ? `<div class="st-ez-szab">${ezSzabaly(fo)}</div>` : ''}${ezParositHtml(sel, fo)}`;
    } else kartya = `<article class="st-ez-pih">${window.stoaIllu(l.length ? 'moon' : 'calendar', { size: 84, seed: 2, tone: l.length ? 'a' : 'a2' })}
        <div><span class="k">${kicker}</span><h3>${l.length ? 'Pihenőnap' : 'Nincs betervezett edzés'}</h3><span class="m">${l.length ? 'A regeneráció is az edzés része – a pihenőnap is a terv része.' : 'Válassz egyet a sablonjaid közül, vagy tervezd meg a hetet.'}</span></div></article>`;
    const tovabb = `<button type="button" class="st-ez-uj" data-ezuj="${sel}">+ ${fo ? 'Még egy edzés erre a napra' : 'Edzés hozzáadása'}</button>`;
    // a következő (legfeljebb 3) betervezett edzés a kiválasztott nap után
    const kovL = [];
    for(let i = 1; i <= 21 && kovL.length < 3; i++){ const d = ezPlusz(sel, i); for(const e of ezIdoRend(ezNapLista(d)).filter(x => x.sport !== 'pih')) if(kovL.length < 3) kovL.push([d, e]); }
    const kovHtml = kovL.map(kov => { const [d, e] = kov, dd = ezD(d); return `<button type="button" class="st-ez-kov" data-ezstnap="${het.includes(d) ? d : ''}" ${het.includes(d) ? '' : `data-ezszerk data-ezd="${d}" data-ezid="${esc(e.id)}"`}>
        <span class="d"><b>${dd.getDate()}</b><em>${EZ_HO_R[dd.getMonth()]}</em></span><span class="t"><b>${esc(e.n)}</b><em>${[e.ido, EZ_NAP[ezNapIdx(d)], ezCel(e)].filter(x => x && x !== '—').map(esc).join(' · ')}</em></span>${ezStIk(e.sport, 'kicsi', e.n)}</button>`; }).join('');
    const halad = ezStHaladHtml(het, st), kapcs = ezStKapcsHtml();
    const regiKapcs = ezStKapcs ? (() => { const m = ezMaHtmlRegi().match(/<section class="card eza-kapcs">[\s\S]*?<\/details>\s*<\/section>/); return m ? m[0].replace('<details class="eza-kapcs-r"', '<details class="eza-kapcs-r" open') : ''; })() : '';
    // Ma fül: balra a hét, a kiválasztott nap (hős kártya), a heti cél és a legutóbbi edzések;
    // jobbra (állandó panel) a készenlét, a figyelmeztetések, a verseny-visszaszámlálás, a következő edzés, a heti haladás és a kapcsolatok.
    // Telefonon a burkolók display:contents, így minden egymás alatt, ebben a sorrendben.
    const chip = (ik, t) => `<span class="c">${ik}${esc(t)}</span>`;
    const CLK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>', TAV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19c4 0 4-6 8-6s4 6 8 6M4 5h.01M12 9V5M20 5h.01"/></svg>', CEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></svg>';
    const meta = fo && ed.length === 1 ? [fo.ido ? chip(CLK, fo.ido) : '', fo.perc ? chip(CLK, fo.perc + ' perc') : '', fo.km ? chip(TAV, ezKm(fo.km) + ' km') : '', fo.cel ? chip(CEL, fo.cel) : ''].join('') : '';
    const fosp = fo ? fo.sport : 'pih';
    const fej = `<div class="st-ez-fo-f"><span class="k">${esc(kicker)}</span><b>${fo && ed.length === 1 ? esc(fo.n) : ed.length > 1 ? ed.length + ' edzés' : l.length ? 'Pihenőnap' : 'Nincs edzés'}</b>
        ${meta ? `<div class="st-ez-fo-m">${meta}</div>` : ''}<p class="st-ez-fo-u">${ezMaUzenet(sel, ed)}</p>
        ${fo ? `<i class="st-ez-fo-ik" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${ezIkP(fosp, fo && fo.n)}"/></svg></i>` : `<span class="st-ez-fo-ill">${window.stoaIllu ? window.stoaIllu(l.length ? 'moon' : 'calendar', { size: 96, seed: 4, tone: 'a2' }) : ''}</span>`}</div>`;
    return `<div class="st-ez st-ez-ma"><div class="st-ez-b"><section class="st-ez-fo" style="--sz:${ezStSzin(fosp)}">${fej}<div class="st-ez-fo-b">${ezMaIdojHtml(sel, ed)}${fo ? kartya : ''}${tovabb}</div></section>
            ${ezMaKompaktHtml(sel, l, ed, kicker)}
            ${typeof edzEgHtml === 'function' ? `<div class="ez-ma-eg" data-edzeghost>${edzEgHtml()}</div>` : ''}
            ${ezMaHet2Html(het, st)}
            <div class="st-ez-ma-2">${ezLegutobbiHtml(4)}</div></div>
        <aside class="st-ez-p" aria-label="Állapot"><div class="st-ez-p-f"><span>${esc(ezHetCim(ezHet))}</span><b>Állapot és teendők</b></div>
        <div class="st-ez-p-b">${sel === ma || ezHet === ezHetfo(ma) ? ezKeszenletHtml() : ''}${ezFigyHtml()}${ezVersenyVisszaHtml()}${sel === ma ? ezMaTeendokHtml() : ''}${kovHtml ? `<section class="st-pz-kartya pad ez-kovl"><div class="st-pz-fej"><h4>Következő edzések</h4><button type="button" class="lnk" data-eztab="terv">Terv ›</button></div>${kovHtml}</section>` : ''}${kapcs}</div></aside>
        ${regiKapcs ? `<div class="ez-kapcs-ov" data-ezstkapcsbg><div class="ez-kapcs-ab" role="dialog" aria-label="Kapcsolatok"><div class="ez-kapcs-fej"><b>Kapcsolatok</b><button type="button" data-ezstkapcs aria-label="Bezárás">×</button></div>${regiKapcs}</div></div>` : ''}</div>`;
}
// ---- Ma (gépen): kompakt nap-sáv – balra az edzés adatai, jobbra a gombok ----
function ezMaKompaktHtml(d, l, ed, kicker){
    const ma = ezMa();
    const CLK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>', TAV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19c4 0 4-6 8-6s4 6 8 6"/></svg>';
    const idoj = (() => { if(d < ma || !ed.some(e => EZ_KULTERI.has(e.sport)) || !ezIdojTar.adat || !ezIdojTar.adat[d]) return '';
        const w = ezIdojTar.adat[d], [ik, n] = ezIdojLeiras(w), r = ezIdojRossz(w), j = ezIdojJo(w);
        return `<span class="c idoj${r ? ' rossz' : j ? ' jo' : ''}" title="${esc(n)} · ${Math.round(w.min)}–${Math.round(w.max)} °C · csapadék ${w.eso}% · szél ${Math.round(w.szel)} km/h${r ? ' – kedvezőtlen idő, fontold meg az áthelyezést' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${EZ_IDOJ_IK[ik]}"/></svg>${esc(n)} ${Math.round(w.max)}°${w.eso >= 30 ? ` · ${w.eso}%` : ''}</span>`; })();
    if(!ed.length){
        return `<section class="ez-ko ures" style="--sz:${ezStSzin('pih')}"><div class="ez-ko-b"><span class="k">${esc(kicker)}</span><b>${l.length ? 'Pihenőnap' : 'Nincs betervezett edzés'}</b>
            <p>${ezMaUzenet(d, ed)}</p></div><div class="ez-ko-j"><button type="button" class="p" data-ezuj="${d}">+ Edzés hozzáadása</button><button type="button" data-eztab="terv">Tervezés</button></div></section>`;
    }
    const sor = (e, egy) => {
        const er = ezEr(e, d), a = er.a, { l: lep, kor } = ezStLepesek(e), lezart = ['ok', 'resz'].includes(a), ki = a === 'ki';
        const jel = (allas, cls, t) => `<button type="button" class="${cls}" data-ezjel="${allas}" data-ezd="${d}" data-ezid="${esc(e.id)}">${t}</button>`;
        const ath = t => `<button type="button" data-ezstath="${d}|${esc(e.id)}">${t}</button>`;
        const szerk = `<button type="button" data-ezszerk data-ezd="${d}" data-ezid="${esc(e.id)}">Módosítás</button>`;
        const fo = ki ? `${jel('ok', 'p', 'Mégis megvolt')}${ath('Pótlás áthelyezéssel')}`
            : lezart ? `<span class="all a-${a}">✓ ${EZ_ST_ALL[a]}</span>${jel('terv', '', 'Visszavonás')}`
            : `${lep.length ? `<button type="button" class="p2" data-ezstinditas="${d}|${esc(e.id)}">▶ Indítás</button>` : ''}${jel('ok', 'p', '✓ Kész')}`;
        const mas = ki || lezart ? szerk : `${jel('ki', 'l', 'Kihagyom')}${jel('resz', 'l', 'Részben')}${ath('Áthelyezés').replace('<button type="button"', '<button type="button" class="l"')}${szerk.replace('<button type="button"', '<button type="button" class="l"')}`;
        const chips = [e.ido ? `<span class="c">${CLK}${esc(e.ido)}</span>` : '', e.perc ? `<span class="c">${CLK}${e.perc} perc</span>` : '', e.km ? `<span class="c">${TAV}${ezKm(e.km)} km</span>` : '', e.cel ? `<span class="c">${esc(e.cel)}</span>` : '', egy ? idoj : ''].join('');
        const lepS = lep.length ? `<div class="ez-ko-lep">${lep.slice(0, 5).map(x => `<span>${esc(x.n)}${x.q ? ` <em>${esc(x.q)}</em>` : ''}</span>`).join('')}${lep.length > 5 ? `<span class="t">+${lep.length - 5}</span>` : ''}${kor > 1 ? `<span class="t">× ${kor} kör</span>` : ''}</div>` : '';
        const sv = er.src === 'strava' && er.akt && er.akt.length;
        return `<div class="ez-ko-e${ki ? ' ki' : ''}${lezart ? ' kesz' : ''}" style="--sz:${ezStSzin(e.sport)}">
            <div class="ez-ko-b">${egy ? `<span class="k">${esc(kicker)}</span>` : ''}<b>${esc(e.n)}</b><div class="ez-ko-c">${chips}</div>${lepS}
                ${egy ? `<p>${ezMaUzenet(d, ed)}</p>` : ''}</div>
            <div class="ez-ko-j"><div class="f">${fo}</div><div class="m">${mas}</div>
                ${sv ? `<span class="sv ok">${ezSvJel(er.akt)}<em>${ezSvSzoveg(e, d, er)}</em></span>` : `<span class="sv${a === 'ok' ? ' ok' : ''}"><i>S</i>${ezSvSzoveg(e, d, er)}</span>`}
                ${ezParositHtml(d, e)}${lezart ? ezErzHtml(e, d) : ''}</div>
            <i class="ez-ko-ik" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${ezIkP(e.sport, e.n)}"/></svg></i></div>`; };
    return `<section class="ez-ko${ed.length > 1 ? ' tobb' : ''}">${ed.length > 1 ? `<div class="ez-ko-fej"><span class="k">${esc(kicker)}</span><b>${ed.length} edzés</b><span class="u">${ezMaUzenet(d, ed)}</span></div>` : ''}
        ${ed.map(e => sor(e, ed.length === 1)).join('')}<button type="button" class="ez-ko-uj" data-ezuj="${d}">+ Még egy edzés erre a napra</button></section>`;
}
// ---- Ma: személyre szóló üzenet a hős kártyán ----
function ezMaUzenet(d, ed){
    const ma = ezMa(), h = ezHetfo(ma), o = new Date().getHours();
    const ksz = o < 10 ? 'Jó reggelt!' : o < 18 ? 'Szia!' : 'Jó estét!';
    if(d !== ma) return d < ma ? 'Egy korábbi nap – nézd meg, hogyan sikerült.' : 'Előre tervezel – ügyes!';
    const kesz = ed.filter(e => ['ok', 'resz'].includes(ezAll(e, d))).length;
    if(ed.length && kesz >= ed.length) return `💪 Szép munka! A mai ${ed.length > 1 ? 'edzések megvannak' : 'edzés megvan'}${ed.some(e => !e.erz) ? ' – értékeld, hogy érezted magad.' : '.'}`;
    const cel = ezHetiCel(), most = ezOsszeg(ezIdoszakTelj(h, ma));
    if(cel && cel.perc && most.perc < cel.perc && cel.perc - most.perc <= 90) return `${ksz} Már csak ${Math.round(cel.perc - most.perc)} perc a heti célodig.`;
    const napI = ezNapIdx(ma), mult = ezOsszeg(ezIdoszakTelj(ezPlusz(h, -7), ezPlusz(h, -7 + napI)));
    if(mult.perc >= 30 && most.perc > mult.perc * 1.1) return `${ksz} Ezen a héten eddig ${Math.round((most.perc / mult.perc - 1) * 100)}%-kal többet mozogtál, mint a múlt hét ugyanezen napjáig.`;
    if(!ed.length) return ezNapLista(d).length ? `${ksz} Pihenőnap – a regeneráció is az edzés része.` : `${ksz} Ma nincs betervezett edzés. Válassz egy sablont, vagy mozogj egy jót kötetlenül.`;
    const tegnap = ezNapTeljesitett(ezPlusz(ma, -1)).length;
    return `${ksz} ${tegnap ? 'Tegnap is edzettél – tartsd a lendületet!' : 'Vágjunk bele – minden edzés számít.'}`;
}
// ---- Ma: a hét gyűrűkkel és napi oszlopokkal ----
function ezMaHetKartyaHtml(het, st){
    const ma = ezMa(), cel = ezHetiCel() || {};
    const napok = het.map(d => { const t = ezOsszeg(ezNapTeljesitett(d)), terv = ezNapLista(d).filter(e => e.sport !== 'pih'); return { d, t, tp: terv.reduce((a, e) => a + (e.perc || 0), 0), sp: (terv[0] || {}).sport || (ezNapTeljesitett(d)[0] || {}).sport }; });
    const kesz = ezOsszeg(het.flatMap(d => d <= ma ? ezNapTeljesitett(d) : []));
    const tervP = napok.reduce((a, x) => a + x.tp, 0), tervK = het.reduce((a, d) => a + ezNapLista(d).filter(e => e.sport !== 'pih').reduce((b, e) => b + (e.km || 0), 0), 0);
    const gy = [['Edzések', st.ok, st.n, v => String(v), '#e0524c'], ['Idő', kesz.perc, cel.perc || tervP, v => ezIdoR(v), '#2f55a4'], ['Táv', kesz.km, cel.km || tervK, v => ezKm(Math.round(v * 10) / 10) + ' km', '#0ea47a']];
    const R = [50, 38, 26];
    const gyuruk = gy.map(([, v, c, , sz], i) => { const K = 2 * Math.PI * R[i], p = c ? Math.min(1, v / c) : 0;
        return `<circle cx="60" cy="60" r="${R[i]}" fill="none" stroke="${sz}" stroke-opacity=".15" stroke-width="10"/>${p ? `<circle cx="60" cy="60" r="${R[i]}" fill="none" stroke="${sz}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(p * K).toFixed(1)} ${K.toFixed(1)}" transform="rotate(-90 60 60)"/>` : ''}`; }).join('');
    const max = Math.max(30, ...napok.map(x => Math.max(x.t.perc, x.tp)));
    const osz = napok.map((x, i) => `<button type="button" class="o${x.d === ma ? ' ma' : ''}${x.d === ezStSel ? ' on' : ''}" data-ezstnap="${x.d}" title="${EZ_NAP[i]}: ${x.t.perc ? ezIdoR(x.t.perc) + ' edzés' : 'nincs elvégzett edzés'}${x.tp ? ' · terv: ' + ezIdoR(x.tp) : ''}">
        <span class="h">${x.tp ? `<i class="t" style="height:${Math.round(x.tp / max * 100)}%"></i>` : ''}${x.t.perc ? `<i class="k" style="height:${Math.round(x.t.perc / max * 100)}%;background:${ezStSzin(x.sp)}"></i>` : ''}</span><em>${EZ_NAP_R[i]}</em></button>`).join('');
    const ezaHet = ezHet === ezHetfo(ma);
    return `<section class="st-pz-kartya pad ez-mh"><div class="st-pz-fej"><h4>${ezaHet ? 'Ez a hét' : 'A hét'} <span class="ez-mh-d">${esc(ezHetCim(ezHet))}</span></h4>
        <span class="ez-mh-lep"><button type="button" data-ezlep="-1" aria-label="Előző hét">‹</button>${ezaHet ? '' : '<button type="button" class="m" data-ezlep="0">Ma</button>'}<button type="button" data-ezlep="1" aria-label="Következő hét">›</button></span></div>
        <div class="ez-mh-b"><svg viewBox="0 0 120 120" class="ez-mh-gy" role="img" aria-label="${gy.map(([n, v, c, f]) => `${n}: ${f(v)} / ${f(c)}`).join(', ')}">${gyuruk}</svg>
            <div class="ez-mh-j">${gy.map(([n, v, c, f, sz]) => `<div><i style="background:${sz}"></i><span>${n}</span><b>${f(v)}</b><em>/ ${c ? f(c) : '—'}${n !== 'Edzések' && (n === 'Idő' ? cel.perc : cel.km) ? ' cél' : ''}</em></div>`).join('')}</div></div>
        <div class="ez-mh-o">${osz}</div>
        <div class="ez-mh-l"><button type="button" data-ezhcel>${cel.perc || cel.km ? `Heti cél: ${[cel.perc ? ezIdoR(cel.perc) : '', cel.km ? ezKm(cel.km) + ' km' : ''].filter(Boolean).join(' · ')}` : '+ Heti cél'}</button><button type="button" data-ezhet>Heti terv</button><button type="button" data-ezauto>Automatikus terv</button></div></section>`;
}
// ---- Ma: a hét napjai (tervezett / elvégzett) és a 8 hetes terhelés egy kártyában ----
function ezMaHet2Html(het, st){
    const ma = ezMa(), cel = ezHetiCel() || {}, ezaHet = ezHet === ezHetfo(ma), y = +ma.slice(0, 4), h0 = ezHetfo(ma);
    const napok = het.map((d, i) => {
        const lista = ezNapLista(d), terv = ezIdoRend(lista).filter(e => e.sport !== 'pih'), telj = ezNapTeljesitett(d);
        const kesz = telj.length > 0, fo = terv[0] || telj[0] || null;
        const sp = fo ? fo.sport : 'pih', nev = fo ? (fo.n || (EZ_SPORT[sp] || EZ_SPORT.egy)[0]) : lista.length ? 'pihenő' : '';
        const perc = kesz ? ezOsszeg(telj).perc : terv.reduce((a, e) => a + (e.perc || 0), 0);
        return `<button type="button" class="ez-h2-n${d === ma ? ' ma' : ''}${d === ezStSel ? ' on' : ''}${kesz ? ' kesz' : fo ? ' terv' : ''}${!kesz && d < ma && terv.length ? ' mult' : ''}" style="--sz:${ezStSzin(sp)}" data-ezstnap="${d}">
            <span class="h">${EZ_NAP_R[i]} ${+d.slice(8)}</span>${fo ? ezStIk(sp, 'kicsi') : '<i class="ez-h2-ures"></i>'}<b>${esc(nev || '–')}</b><em>${perc ? `${kesz ? '✓ ' : ''}${ezIdoR(perc)}` : '&nbsp;'}</em></button>`; }).join('');
    // terhelés: az utolsó 8 hét, a szaggatott vonal a megelőző 4 hét átlaga
    const het8 = [7, 6, 5, 4, 3, 2, 1, 0].map(i => ezHetTerheles(ezPlusz(h0, -7 * i)).perc), atl4 = (het8[2] + het8[3] + het8[4] + het8[5]) / 4;
    const max = Math.max(30, atl4, ...het8), H = 96;
    const oszl = het8.map((v, i) => { const h = Math.max(v ? 4 : 2, Math.round(v / max * H)); return `<rect x="${i * 37 + 4}" y="${H - h + 4}" width="26" height="${h}" rx="4"${i === 7 ? ' class="most"' : ''}><title>${i === 7 ? 'Ez a hét' : i === 6 ? 'Múlt hét' : `${7 - i} hete`}: ${ezIdoR(v)}</title></rect>`; }).join('');
    const vy = Math.round(H - atl4 / max * H + 4), ar = atl4 >= 30 ? Math.round((het8[6] / atl4 - 1) * 100) : null;
    let sor = het8[7] > 0 ? 1 : 0; for(let i = 1; i <= 104; i++){ if(ezHetTerheles(ezPlusz(h0, -7 * i)).perc > 0) sor++; else break; }
    const iden = ezOsszeg(ezIdoszakTelj(`${y}-01-01`, ma)), tavaly = ezOsszeg(ezIdoszakTelj(`${y - 1}-01-01`, `${y - 1}-${ma.slice(5)}`)), v = ezSzazVal(iden.perc, tavaly.perc);
    const terv = het.reduce((a, d) => a + ezNapLista(d).filter(e => e.sport !== 'pih').reduce((b, e) => b + (e.perc || 0), 0), 0);
    return `<section class="st-pz-kartya pad ez-h2"><div class="ez-h2-b">
        <div class="ez-h2-f"><h4>${ezaHet ? 'Ez a hét' : 'A hét'} <span>${esc(ezHetCim(ezHet))} · ${st.ok} / ${st.n} kész${terv || cel.perc ? ` · ${ezIdoR(st.perc)} / ${ezIdoR(cel.perc || terv)}` : ''}</span></h4>
            <span class="ez-mh-lep"><button type="button" data-ezlep="-1" aria-label="Előző hét">‹</button>${ezaHet ? '' : '<button type="button" class="m" data-ezlep="0">Ma</button>'}<button type="button" data-ezlep="1" aria-label="Következő hét">›</button></span></div>
        <div class="ez-h2-nk">${napok}</div>
        <div class="ez-h2-gb"><button type="button" data-ezhcel>${cel.perc || cel.km ? `Heti cél: ${[cel.perc ? ezIdoR(cel.perc) : '', cel.km ? ezKm(cel.km) + ' km' : ''].filter(Boolean).join(' · ')}` : '+ Heti cél'}</button><button type="button" data-ezhet>Heti terv</button><button type="button" data-ezauto>Automatikus terv</button></div></div>
      <div class="ez-h2-t"><div class="ez-h2-f"><h4>Terhelés <span>8 hét</span></h4>${ar != null ? `<em class="${ar > 30 ? 'fel' : ar < -30 ? 'le' : ''}" title="A múlt hét a megelőző 4 hét átlagához képest">${ar > 0 ? '+' : ''}${ar}% a 4 heti átlaghoz</em>` : ''}</div>
        <svg viewBox="0 0 300 ${H + 8}" preserveAspectRatio="none" class="ez-h2-g" role="img" aria-label="Heti edzésidő az utolsó 8 hétben">${oszl}${atl4 ? `<line x1="0" x2="300" y1="${vy}" y2="${vy}"/>` : ''}</svg>
        <div class="ez-h2-l"><button type="button" data-eztab="halad">${sor ? `🔥 ${sor} hét sorozat` : 'Kezdj ma egy új sorozatot'}</button><button type="button" data-eztab="halad">idén ${iden.db} edzés · ${ezIdoR(iden.perc)}${v != null ? ` · ${v >= 0 ? '▲' : '▼'}${Math.abs(v)}%` : ''}</button></div></div></section>`;
}
// ---- Ma: a mai teendők a jobb panelben (edzés, alvás, súly, víz, érzet) ----
function ezMaTeendokHtml(){
    const ma = ezMa(), l = [];
    const ed = ezIdoRend(ezNapLista(ma)).filter(e => e.sport !== 'pih');
    for(const e of ed){ const a = ezAll(e, ma), k = a === 'ok' || a === 'resz';
        l.push({ k, n: e.n, r: k ? (a === 'resz' ? 'részben' : 'kész') : (e.ido || (e.perc ? e.perc + ' p' : '')), cls: k ? '' : 'fo', attr: `data-ezstnap="${ma}"` });
        if(k && !e.erz) l.push({ k: false, n: 'Érzet értékelése', r: e.n, attr: `data-ezstnap="${ma}"` }); }
    if(!ezMasNezet() && typeof nlNapAlv === 'function' && typeof PRV !== 'undefined' && PRV[nlEvKulcs(ma.slice(0, 4))]){
        const alv = nlNapAlv(ma), viz = nlNapViz(ma), cel = typeof NL_VIZ_CEL === 'number' ? NL_VIZ_CEL : 8;
        l.push({ k: alv > 0, n: 'Alvás rögzítve', r: alv ? `${Math.floor(alv / 60)} ó ${String(alv % 60).padStart(2, '0')} p` : '', attr: 'data-ezmaalv' });
        if(ezAdat.torzs){ const m = ezMeresek().find(x => x.d === ma); l.push({ k: !!m, n: 'Testsúly mérése', r: m ? ezMKg(m.kg) + ' kg' : '', attr: 'data-ezmakg' }); }
        l.push({ k: viz >= cel, n: `Víz · ${cel} pohár`, r: `${viz} / ${cel}`, attr: 'data-ezmaviz' });
    }
    if(!l.length) return '';
    const kesz = l.filter(x => x.k).length;
    return `<section class="st-pz-kartya pad ez-ted"><div class="st-pz-fej"><h4>Mai teendők</h4><span class="ez-kesz-m">${kesz} / ${l.length}</span></div>
        ${l.map(x => `<button type="button" class="ez-ted-s${x.k ? ' ok' : ''}${x.cls ? ' ' + x.cls : ''}" ${x.attr || ''}><i aria-hidden="true">${x.k ? '<svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>' : ''}</i><span>${esc(x.n)}</span>${x.r ? `<em>${esc(x.r)}</em>` : ''}</button>`).join('')}</section>`;
}
document.addEventListener('click', e => {
    if(!e.target.closest('#page-edzes .ez-ted')) return;
    if(e.target.closest('[data-ezmaviz]') && typeof maEgValt === 'function'){ maEgValt('viz', 1); setTimeout(() => { if(ezTab === 'ma') renderEdz(); }, 60); return; }
    if(e.target.closest('[data-ezmaalv]') && typeof alvModal === 'function'){ alvModal(); return; }
    if(e.target.closest('[data-ezmakg]')){ const k = document.querySelector('#page-edzes [data-edzkg]'); if(k) k.click(); }
});
// ---- Ma: mutató-csempék (sorozat, idén eddig, ez a hónap) ----
function ezMaCsempekHtml(){
    const ma = ezMa(), y = +ma.slice(0, 4), h0 = ezHetfo(ma);
    let sor = ezHetTerheles(h0).perc > 0 ? 1 : 0; for(let i = 1; i <= 104; i++){ if(ezHetTerheles(ezPlusz(h0, -7 * i)).perc > 0) sor++; else break; }
    const iden = ezOsszeg(ezIdoszakTelj(`${y}-01-01`, ma)), tavaly = ezOsszeg(ezIdoszakTelj(`${y - 1}-01-01`, `${y - 1}-${ma.slice(5)}`)), v = ezSzazVal(iden.perc, tavaly.perc);
    const ho = ezOsszeg(ezIdoszakTelj(ma.slice(0, 8) + '01', ma));
    return `<div class="ez-cs3">
        <div class="ez-cs t1"><span class="i">🔥</span><em>Sorozat</em><b>${sor} hét</b><span>${sor ? 'egymás után edzettél' : 'kezdj ma egy újat'}</span></div>
        <button type="button" class="ez-cs t2" data-eztab="halad"><span class="i">📈</span><em>Idén eddig</em><b>${ezIdoR(iden.perc)}</b><span>${iden.db} edzés${v != null ? ` · ${v >= 0 ? '▲' : '▼'} ${Math.abs(v)}% tavalyhoz` : ''}</span></button>
        <button type="button" class="ez-cs t3" data-eztab="naplo"><span class="i">🗓️</span><em>${EZ_HO[+ma.slice(5, 7) - 1][0].toUpperCase() + EZ_HO[+ma.slice(5, 7) - 1].slice(1)}</em><b>${ho.db} edzés</b><span>${ezIdoR(ho.perc)}${ho.km ? ' · ' + ezKm(Math.round(ho.km)) + ' km' : ''}</span></button></div>`;
}
// ---- Érzet: egy elvégzett edzés értékelése (1–5) – a Készenlét és a Napló is használja ----
const EZ_ERZ = [['😫', 'Nagyon nehéz'], ['😓', 'Nehéz'], ['🙂', 'Rendben'], ['😀', 'Jó'], ['🤩', 'Kiváló']];
// „Strava által validálva” jelvény: mindenhol ez jelzi, hogy egy edzést a Strava igazolt.
// kicsi: listasorokba (rövid felirat, a teljes szöveg a buborékban)
function ezSvJel(akt, kicsi){
    if(!akt || !akt.length) return '';
    const t = 'Strava által validálva: ' + akt.map(x => x.n + (ezAktSzoveg(x) ? ' (' + ezAktSzoveg(x) + ')' : '')).join(', ');
    return `<span class="ez-svj${kicsi ? ' k' : ''}" title="${esc(t)}"><i>S</i>${kicsi ? 'Strava ✓' : 'Strava által validálva'}</span>`;
}
// Kézi összevonás: ha a tervtől eltérő edzés lett (pl. foci helyett HIIT), a nap Strava-aktivitását a tervhez rendelheted.
// Tervezett edzésnél: az aznapi, párosítatlan aktivitások; terven felüli aktivitásnál: az aznapi, igazolatlan tervek.
function ezParositHtml(d, e, aktId){
    if(!ezStravaKapcs()) return '';
    const sv = ezSvNap(d); if(!sv) return '';
    const p = e ? sv.par.get(e.id) : null;
    if(e && p && p.kezi) return `<div class="ez-par"><button type="button" class="b" data-ezsvbont="${d}|${esc(e.id)}">Összevonás bontása</button></div>`;
    if(e){
        if(p && p.akt.length || !sv.extra.length || e.sport === 'pih') return '';
        return `<div class="ez-par"><span>Más edzés lett? Vond össze a Strava-aktivitással:</span>${sv.extra.map(a => `<button type="button" data-ezsvpar="${d}|${esc(e.id)}|${esc(String(a.id))}"><i>S</i>${esc(a.n)}${ezAktSzoveg(a) ? ' · ' + esc(ezAktSzoveg(a)) : ''}</button>`).join('')}</div>`;
    }
    const tervek = ezNapLista(d).filter(x => x.sport !== 'pih' && x.st !== 'ki' && !(sv.par.get(x.id) || {}).akt?.length);
    if(!tervek.length) return '';
    return `<div class="ez-par"><span>Ez volt helyette a tervezett edzés? Vond össze:</span>${tervek.map(x => `<button type="button" data-ezsvpar="${d}|${esc(x.id)}|${esc(String(aktId))}">${esc(x.n)}</button>`).join('')}</div>`;
}
document.addEventListener('click', e => {
    const pr = e.target.closest('[data-ezsvpar], [data-ezsvbont]'); if(!pr) return;
    const [d, id, aid] = (pr.dataset.ezsvpar || pr.dataset.ezsvbont).split('|');
    const regi = ezNapLista(d).slice();
    ezNapSet(d, regi.map(x => x.id !== id ? x : pr.dataset.ezsvpar ? Object.assign({}, x, { svk: [aid], st: x.st === 'resz' ? 'resz' : 'ok' }) : (({ svk, ...m }) => m)(x)));
    ezMent(d.slice(0, 4)); renderEdz();
    if(typeof stRToast === 'function') stRToast(pr.dataset.ezsvpar ? 'Összevonva – Strava által validálva' : 'Összevonás bontva', '', () => { ezNapSet(d, regi); ezMent(d.slice(0, 4)); renderEdz(); });
});
// A Strava-sor szövege egy tervezett edzéshez: mit talált aznap a Strava (az egyezőt, vagy ha nincs, a nap többi aktivitását).
function ezSvSzoveg(e, d, er){
    const nev = l => l.map(x => x.n + (ezAktSzoveg(x) ? ' (' + ezAktSzoveg(x) + ')' : '')).join(', ');
    if(er && er.src === 'strava' && er.akt && er.akt.length) return esc(nev(er.akt));
    if(!ezStravaKapcs()) return 'Strava nincs összekötve';
    const sv = ezSvNap(d);
    if(!sv) return 'Strava: erre a napra még nincs szinkron';
    const p = sv.par.get(e.id);
    if(p && p.akt.length) return 'Strava: ' + esc(nev(p.akt));
    if(sv.extra.length) return `Strava: ${esc(nev(sv.extra))} – nem ${esc((EZ_SPORT[e.sport] || EZ_SPORT.egy)[0].toLowerCase())}`;
    return 'Strava: ezen a napon nincs aktivitás';
}
function ezErzHtml(e, d){
    return `<div class="ez-erz"><span>${e.erz ? 'Érzet' : 'Hogy érezted magad?'}</span><div>${EZ_ERZ.map(([ik, n], i) => `<button type="button" class="${e.erz === i + 1 ? 'on' : ''}" data-ezerz="${d}|${esc(e.id)}|${i + 1}" title="${n}" aria-label="${n}" aria-pressed="${e.erz === i + 1}">${ik}</button>`).join('')}</div>${e.erz ? `<em>${EZ_ERZ[e.erz - 1][1]}</em>` : ''}</div>`;
}
async function ezErzMent(d, id, n){
    await ezEvekBetolt(d);
    ezNapSet(d, ezNapLista(d).map(e => e.id !== id ? e : ezTiszta({ ...e, erz: e.erz === n ? undefined : n })));
    ezMent(d.slice(0, 4)); renderEdz();
}
// ---- Sorozat: egymást követő aktív hetek ----
function ezSorozatChip(){
    const h0 = ezHetfo(ezMa()); let n = ezHetTerheles(h0).perc > 0 ? 1 : 0;
    for(let i = 1; i <= 104; i++){ const t = ezHetTerheles(ezPlusz(h0, -7 * i)); if(t.perc > 0) n++; else break; }
    return n >= 2 ? `<span class="ez-sor" title="${n} egymást követő héten edzettél">🔥 ${n} hét</span>` : '';
}
// ---- Időjárás a kiválasztott napra (kültéri edzésnél), az Open-Meteo előrejelzéséből (16 nap) ----
const EZ_KULTERI = new Set(['fut', 'bri', 'tri', 'dua']);
let ezMaIdojKert = false;
function ezMaIdojHtml(d, ed){
    if(d < ezMa() || !ed.some(e => EZ_KULTERI.has(e.sport))) return '';
    const adat = ezIdojTar.adat;
    if(!adat){ if(!ezMaIdojKert){ ezMaIdojKert = true; ezIdojaras().then(() => { if(ezTab === 'ma') renderEdz(); }).catch(() => {}); } return ''; }
    const w = adat[d]; if(!w) return '';
    const [ik, n] = ezIdojLeiras(w), rossz = ezIdojRossz(w), jo = ezIdojJo(w);
    const tipp = rossz ? (w.eso >= 60 || w.mm >= 3 ? 'Esős idő várható – vigyél esőkabátot, vagy helyezd át az edzést.' : w.max >= 33 ? 'Hőség várható – eddz reggel vagy este, és igyál sokat.' : w.max <= -2 ? 'Fagy várható – öltözz rétegesen, figyelj a csúszós útra.' : w.szel >= 45 ? 'Erős szél várható – számíts lassabb tempóra.' : 'Kedvezőtlen idő várható.')
        : jo ? 'Ideális idő a szabadtéri edzéshez.' : '';
    return `<div class="ez-maidoj${rossz ? ' rossz' : jo ? ' jo' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${EZ_IDOJ_IK[ik]}"/></svg>
        <span><b>${esc(n)} · ${Math.round(w.min)}–${Math.round(w.max)} °C</b><em>csapadék ${w.eso}%${w.mm >= 0.5 ? ` (${String(Math.round(w.mm * 10) / 10).replace('.', ',')} mm)` : ''} · szél ${Math.round(w.szel)} km/h · ${esc(ezHely().nev || '')}</em>${tipp ? `<i>${esc(tipp)}</i>` : ''}</span></div>`;
}
// ---- Készenlét: mennyire vagy kész ma edzeni ----
// Alvás (az Egészség / Napló adataiból), a múlt heti terhelés a megelőző 4 hét átlagához képest,
// és hány napja edzel pihenő nélkül. Egyszerű pontszám (0–100) és javaslat – tájékoztató jellegű.
function ezKeszenletHtml(){
    const ma = ezMa(), h = ezHetfo(ma);
    const tenyezok = []; let pont = 100;
    // alvás
    const alv = typeof nlNapAlv === 'function' ? nlNapAlv(ma) : 0, alvM = typeof nlNapAlvM === 'function' ? nlNapAlvM(ma) : null;
    if(alv){
        const o = alv / 60, lev = o < 6 ? 25 : o < 7 ? 10 : 0; pont -= lev;
        tenyezok.push({ n: 'Alvás', v: `${Math.floor(alv / 60)} ó ${String(alv % 60).padStart(2, '0')} p${alvM != null ? ` · ${alvM}` : ''}`, a: lev >= 25 ? 'rossz' : lev ? 'kozep' : 'jo', p: Math.min(100, alv / 480 * 100) });
        if(alvM != null && alvM < 40){ pont -= 15; }
    } else tenyezok.push({ n: 'Alvás', v: 'nincs rögzítve', a: 'nincs' });
    // terhelés: a múlt hét a megelőző 4 hét átlagához képest
    const mult = ezHetTerheles(ezPlusz(h, -7)).perc;
    const elozo = [2, 3, 4, 5].map(i => ezHetTerheles(ezPlusz(h, -7 * i)).perc), atl = elozo.reduce((a, b) => a + b, 0) / 4;
    if(atl >= 30){
        const ar = mult / atl, lev = ar > 1.5 ? 30 : ar > 1.3 ? 20 : 0; pont -= lev;
        tenyezok.push({ n: 'Terhelés', v: ar >= 3 ? `${ar >= 10 ? 'sokszorosa' : Math.round(ar * 10) / 10 + '×'} a 4 heti átlagnak` : `${ar >= 1 ? '+' : ''}${Math.round((ar - 1) * 100)}% a 4 heti átlaghoz`, a: lev >= 30 ? 'rossz' : lev ? 'kozep' : 'jo', p: Math.min(100, ar * 50) });
    } else if(mult) tenyezok.push({ n: 'Terhelés', v: `${ezIdoSzo(Math.round(mult))} a múlt héten`, a: 'jo' });
    // egymás utáni edzésnapok (tegnaptól visszafelé)
    let sor = 0; for(let i = 1; i <= 14; i++){ const a = ezNapAll(ezPlusz(ma, -i)); if(a === 'ok' || a === 'extra' || a === 'resz') sor++; else break; }
    { const lev = sor >= 6 ? 25 : sor >= 4 ? 15 : 0; pont -= lev;
      tenyezok.push({ n: 'Pihenő óta', v: sor ? `${sor} edzésnap egymás után` : 'tegnap pihentél', a: lev >= 25 ? 'rossz' : lev ? 'kozep' : 'jo', p: Math.min(100, sor / 6 * 100) }); }
    // az elmúlt 3 nap edzéseinek érzete (ha értékelted őket)
    { const erz = []; for(let i = 0; i <= 3; i++){ const d = ezPlusz(ma, -i); ezNapLista(d).forEach(e => { if(e.erz) erz.push(e.erz); }); }
      if(erz.length){ const at = erz.reduce((a, b) => a + b, 0) / erz.length, lev = at <= 1.8 ? 20 : at <= 2.6 ? 10 : 0; pont -= lev;
        tenyezok.push({ n: 'Érzet', v: `${EZ_ERZ[Math.round(at) - 1][0]} ${EZ_ERZ[Math.round(at) - 1][1].toLowerCase()} (utóbbi napok)`, a: lev >= 20 ? 'rossz' : lev ? 'kozep' : 'jo', p: at / 5 * 100 }); } }
    pont = Math.max(0, Math.min(100, pont));
    const [cim, tipp, szin] = pont >= 75 ? ['Jó formában', 'Mehet a tervezett vagy akár egy keményebb edzés.', '#0ea47a']
        : pont >= 50 ? ['Közepes', 'Mérsékelt intenzitás ajánlott – figyelj a testedre.', '#d97706'] : ['Fáradt', 'Könnyű mozgás vagy pihenőnap ajánlott.', '#dc2626'];
    const K = 2 * Math.PI * 22;
    return `<section class="st-pz-kartya pad ez-kesz"><div class="st-pz-fej"><h4>Készenlét</h4><span class="ez-kesz-m">ma</span></div>
        <div class="ez-kesz-f"><span class="ez-kesz-gy" style="--c:${szin}"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="22" class="h"/><circle cx="26" cy="26" r="22" class="f" stroke-dasharray="${(pont / 100 * K).toFixed(1)} ${K.toFixed(1)}" transform="rotate(-90 26 26)"/></svg><b>${pont}</b></span>
            <span class="ez-kesz-t"><b style="color:${szin}">${cim}</b><em>${tipp}</em></span></div>
        <div class="ez-kesz-l">${tenyezok.map(t => `<div class="a-${t.a}"><i></i><span>${t.n}</span>${t.p != null ? `<u class="sv"><s style="width:${Math.max(4, Math.round(t.p))}%"></s></u>` : ''}<b>${esc(t.v)}</b></div>`).join('')}</div>
        ${alv ? '' : '<p class="ez-kesz-megj">Az alvást az Egészség oldalon rögzítheted – így pontosabb a kép.</p>'}</section>`;
}
// ---- Visszaszámlálás a következő versenyig ----
function ezVersenyVisszaHtml(){
    const ma = ezMa(), v = ezVersenyek().find(x => x.d >= ma); if(!v) return '';
    const nap = Math.round((ezD(v.d) - ezD(ma)) / 864e5), dd = ezD(v.d);
    // edzések a versenyig (betervezett / teljesített a mai naptól)
    let terv = 0; for(let i = 0; i < Math.min(nap, 60); i++) terv += ezNapLista(ezPlusz(ma, i)).filter(e => e.sport !== 'pih').length;
    return `<button type="button" class="st-pz-kartya pad ez-vv" data-eztab="verseny"><span class="ez-vv-sz"><b>${nap}</b><em>${nap === 0 ? 'ma!' : 'nap'}</em></span>
        <span class="ez-vv-t"><span class="k">Következő verseny${nap >= 14 ? ` · ${Math.floor(nap / 7)} hét` : ''}</span><b>${esc(v.n)}</b>
            <em>${EZ_NAP[ezNapIdx(v.d)]}, ${EZ_HO_R[dd.getMonth()]} ${dd.getDate()}.${terv ? ` · ${terv} betervezett edzés addig` : ' · még nincs betervezett edzés'}</em></span>${ezVersIk ? ezVersIk('mini') : ''}</button>`;
}
// Heti haladás (csíkok) és a kapcsolatok sora – a Ma fülön és a többi fül jobb oldali paneljében is
function ezStHaladHtml(het, st){
    const terv = { perc: 0, km: 0 };
    for(const d of het) for(const e of ezNapLista(d)) if(e.sport !== 'pih'){ terv.perc += e.perc || 0; terv.km += e.km || 0; }
    const csik = (n, ert, x, y) => `<div class="st-ez-cs"><div><span>${n}</span><b>${ert}</b></div><i><b style="width:${y ? Math.min(100, x / y * 100).toFixed(0) : 0}%"></b></i></div>`;
    return `<section class="st-pz-kartya pad"><div class="st-pz-fej"><h4>Heti haladás</h4><button type="button" class="lnk" data-ezhet>Heti terv ›</button></div>
        ${csik('Edzések', `${st.ok} / ${st.n}`, st.ok, st.n)}
        ${csik('Mozgás', `${st.perc ? ezIdoSzo(Math.round(st.perc)) : '0 p'}${terv.perc ? ' / ' + ezIdoSzo(terv.perc) : ''}`, st.perc, terv.perc)}
        ${csik('Táv', `${st.km ? ezKm(st.km) : 0} km${terv.km ? ' / ' + ezKm(terv.km) + ' km' : ''}`, st.km, terv.km)}
        <button type="button" class="st-ez-auto" data-ezauto>Automatikus terv a jövő hétre</button></section>`;
}
function ezStKapcsHtml(){
    const gc = ezGcNaptar(), gcIdo = (String(ezGcAllapot).match(/\d{1,2}:\d{2}/) || [])[0];
    return `<div class="st-ez-kapcs"><span><i class="${ezStravaKapcs() ? 'on' : ''}"></i>Strava${ezStravaKapcs() ? ' · ' + esc(ezSzinkIdo()) : ''}</span>
        <span><i class="${gc && gc.id ? 'on' : ''}"></i>Google Naptár${gc && gc.id && gcIdo ? ' · ' + esc(gcIdo) : ''}</span><button type="button" data-ezstkapcs>Kapcsolatok ›</button></div>`;
}
// A Ma fülön kívüli fülek jobb oldali panelje (gépen): az Áttekintésnél a saját jobb oszlopa,
// a többinél a mai/következő edzés, a heti haladás és a kapcsolatok.
let ezAtJobb = '', ezAtResz = null;
function ezFulPanelHtml(){
    const ma = ezMa(), het = ezHet7(ezHetfo(ma)), st = ezStat(het);
    if(ezTab === 'attek') return `<aside class="st-ez-p ez-ket-p" aria-label="Sablonok és összesítők"><div class="st-ez-p-f"><span>${esc(EZ_HO[+ezHo.slice(5, 7) - 1])}</span><b>Sablonok és összesítő</b></div><div class="st-ez-p-b">${ezAtJobb}</div></aside>`;
    let kov = null;
    for(let i = 0; i <= 14 && !kov; i++){ const d = ezPlusz(ma, i); const e = ezIdoRend(ezNapLista(d)).find(x => x.sport !== 'pih' && (i > 0 || ['terv', 'var', 'jel'].includes(ezAll(x, d)))); if(e) kov = [d, e]; }
    const kovHtml = kov ? (() => { const [d, e] = kov, dd = ezD(d); return `<h4 class="st-ez-p-c">${d === ma ? 'Mai edzés' : 'Következő edzés'}</h4><button type="button" class="st-ez-kov" data-ezszerk data-ezd="${d}" data-ezid="${esc(e.id)}">
        <span class="d"><b>${dd.getDate()}</b><em>${EZ_HO_R[dd.getMonth()]}</em></span><span class="t"><b>${esc(e.n)}</b><em>${[e.ido, EZ_NAP[ezNapIdx(d)], ezCel(e)].filter(x => x && x !== '—').map(esc).join(' · ')}</em></span>${ezStIk(e.sport, 'kicsi', e.n)}</button>`; })() : '';
    return `<aside class="st-ez-p ez-ket-p ez-ket-csak" aria-label="A hét áttekintése"><div class="st-ez-p-f"><span>${esc(ezHetCim(ezHetfo(ma)))}</span><b>Ez a hét</b></div>
        <div class="st-ez-p-b">${kovHtml}${ezStHaladHtml(het, st)}${ezStKapcsHtml()}</div></aside>`;
}
// Áthelyezés: dátumválasztó, és az edzés átkerül a választott napra
function ezStAthelyez(d, id){
    const inp = document.createElement('input'); inp.type = 'date'; inp.value = d;
    inp.style.cssText = 'position:fixed;opacity:0;pointer-events:none;left:50%;top:50%'; document.body.appendChild(inp);
    inp.addEventListener('change', async () => { const uj = inp.value; inp.remove(); if(uj && uj !== d){ await ezEvekBetolt(uj); await ezAthelyez(d, id, uj); ezStSel = uj; ezHet = ezHetfo(uj); renderEdz(); } });
    inp.addEventListener('blur', () => setTimeout(() => inp.remove(), 300));
    try { inp.showPicker(); } catch(_){ inp.focus(); inp.click(); }
}
// ===== Edzés közben: időzítő, körök, pipálható lépések =====
let ezFut = null;
function ezStInditas(d, id){
    const e = ezNapLista(d).find(x => x.id === id); if(!e) return;
    const { l, kor } = ezStLepesek(e);
    ezFut = { d, id, n: e.n, l, kor, k: 1, kesz: new Set(), t0: Date.now(), elt: 0, szun: false, cel: (e.perc || 0) * 60 };
    document.getElementById('ezFutLap')?.remove();
    const ov = document.createElement('div'); ov.id = 'ezFutLap'; ov.className = 'st-fut'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    document.body.appendChild(ov); ezFutRajz();
    ezFut.tick = setInterval(() => { const o = document.querySelector('#ezFutLap .ido b'); if(o && ezFut && !ezFut.szun) o.textContent = ezFutIdo(); }, 500);
    try { navigator.wakeLock && navigator.wakeLock.request('screen').then(w => { if(ezFut) ezFut.wl = w; }).catch(() => {}); } catch(_){}
}
const ezFutMp = () => Math.floor((ezFut.elt + (ezFut.szun ? 0 : Date.now() - ezFut.t0)) / 1000);
const ezFutIdo = () => { const m = ezFutMp(); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
function ezFutRajz(){
    const ov = document.getElementById('ezFutLap'); if(!ov || !ezFut) return;
    const F = ezFut, akt = F.l.findIndex((_, i) => !F.kesz.has(i)), mindKesz = akt < 0, utolsoKor = F.k >= F.kor;
    const cel = F.cel ? `${String(Math.floor(F.cel / 60)).padStart(2, '0')}:${String(F.cel % 60).padStart(2, '0')}` : '';
    ov.innerHTML = `<div class="b">
        <div class="fej"><button type="button" class="x" data-ezfutzar aria-label="Bezárás">✕</button><span><em>${esc(F.n)}</em><b>${F.kor > 1 ? `${F.k}. kör / ${F.kor}` : 'Edzés'}</b></span></div>
        <div class="ido"><b>${ezFutIdo()}</b><span>${F.szun ? 'Szüneteltetve' : `eltelt idő${cel ? ' · cél ' + cel : ''}`}</span></div>
        ${F.kor > 1 ? `<div class="korok">${Array.from({ length: F.kor }, (_, i) => `<i class="${i + 1 < F.k ? 'kesz' : i + 1 === F.k ? 'akt' : ''}"></i>`).join('')}</div>` : ''}
        <div class="lep">${F.l.map((x, i) => `<button type="button" class="${F.kesz.has(i) ? 'kesz' : i === akt ? 'akt' : ''}" data-ezfutlep="${i}"><i>${F.kesz.has(i) ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>' : i + 1}</i><span>${esc(x.n)}</span>${x.q ? `<em>${esc(x.q)}</em>` : ''}</button>`).join('')}</div>
        <div class="also"><button type="button" class="m" data-ezfutszun>${F.szun ? '▶ Folytatás' : 'Ⅱ Szünet'}</button>
            <button type="button" class="p" data-ezfuttov>${mindKesz ? (utolsoKor ? '✓ Befejezés' : 'Következő kör →') : 'Kész, tovább →'}</button></div></div>`;
}
function ezFutZar(){ if(!ezFut) return; clearInterval(ezFut.tick); try { ezFut.wl && ezFut.wl.release(); } catch(_){} ezFut = null; document.getElementById('ezFutLap')?.remove(); }
document.addEventListener('click', async e => {
    const n = e.target.closest('[data-ezstnap]'); if(n && n.dataset.ezstnap){ ezStSel = n.dataset.ezstnap; renderEdz(); return; }
    if(e.target.closest('[data-ezstszab]')){ ezStSzabaly = !ezStSzabaly; renderEdz(); return; }
    if(e.target.closest('[data-ezstkapcs]')){ ezStKapcs = !ezStKapcs; renderEdz(); return; }
    if(e.target.matches('[data-ezstkapcsbg]')){ ezStKapcs = false; renderEdz(); return; }   // a sötét háttérre kattintva bezárul
    const tr = e.target.closest('[data-ezsttorol]'); if(tr){ const [d, id] = tr.dataset.ezsttorol.split('|'), regi = ezNapLista(d).slice(), x = regi.find(y => y.id === id); if(!x) return;
        ezNapSet(d, regi.filter(y => y.id !== id)); ezMent(d.slice(0, 4)); renderEdz();
        if(typeof stRToast === 'function') stRToast('Edzés törölve', x.n, () => { ezNapSet(d, regi); ezMent(d.slice(0, 4)); renderEdz(); }); return; }
    const at = e.target.closest('[data-ezstath]'); if(at){ const [d, id] = at.dataset.ezstath.split('|'); ezStAthelyez(d, id); return; }
    const ind = e.target.closest('[data-ezstinditas]'); if(ind){ const [d, id] = ind.dataset.ezstinditas.split('|'); ezStInditas(d, id); return; }
    if(!ezFut || !e.target.closest('#ezFutLap')) return;
    const F = ezFut;
    if(e.target.closest('[data-ezfutzar]')){ if(ezFutMp() < 30 || confirm('Kilépsz az edzésből? Az eddigi idő nem mentődik.')) ezFutZar(); return; }
    if(e.target.closest('[data-ezfutszun]')){ if(F.szun){ F.t0 = Date.now(); F.szun = false; } else { F.elt += Date.now() - F.t0; F.szun = true; } return ezFutRajz(); }
    const lp = e.target.closest('[data-ezfutlep]'); if(lp){ const i = +lp.dataset.ezfutlep; F.kesz.has(i) ? F.kesz.delete(i) : F.kesz.add(i); return ezFutRajz(); }
    if(e.target.closest('[data-ezfuttov]')){
        const akt = F.l.findIndex((_, i) => !F.kesz.has(i));
        if(akt >= 0){ F.kesz.add(akt); return ezFutRajz(); }
        if(F.k < F.kor){ F.k++; F.kesz.clear(); return ezFutRajz(); }
        const ido = ezFutIdo(), perc = Math.max(1, Math.round(ezFutMp() / 60)), { d, id } = F;
        ezFutZar();
        const ed = ezNapLista(d).find(x => x.id === id);
        if(ed && !ed.tp){ ed.tp = perc; }
        await ezJelol(d, id, 'ok');
        if(typeof stoaToast === 'function') stoaToast(`Edzés teljesítve · ${ido}`);
    }
});
function ezMaHtml(){
    if(window.stoaAktiv && window.stoaAktiv()) return ezStMaHtml();
    return ezMaHtmlRegi();
}
function ezMaHtmlRegi(){
    const ma = ezMa(), maL = ezNapLista(ma), dm = ezD(ma);
    const cim = `Ma · ${EZ_NAP[ezNapIdx(ma)].toLowerCase()}, ${EZ_HO_R[dm.getMonth()]} ${dm.getDate()}.`;
    const edzesek = maL.filter(e => e.sport !== 'pih');
    const fo = edzesek.find(e => ezAll(e, ma) === 'terv') || edzesek[0] || null;
    const jelGomb = (e, st, cls, felirat) => `<button type="button" class="${cls}" data-ezjel="${st}" data-ezd="${ma}" data-ezid="${esc(e.id)}">${felirat}</button>`;
    let mai;
    if(fo){
        const er = ezEr(fo, ma), a = er.a;
        const lepesek = [...(fo.naplo && fo.naplo.length ? fo.naplo.map(g => `${g.n} · ${ezKeszSz(g).length ? ezSzettekRovid(g.tip, ezKeszSz(g)) : g.sz.length + ' szett'}`)
            : (fo.gyak || []).map(ezGyakTervSz).filter(Boolean)), ...String(fo.leiras || '').split('\n').map(x => x.trim()).filter(Boolean)];
        const naplo = ezNaplozhato(fo), db = ezSzettDb(fo);
        const rogGomb = cls => naplo ? `<button type="button" class="${cls}" data-ezrog="${ma}|${esc(fo.id)}">${fo.vege ? 'Szettek megnézése' : db ? `Folytatás · ${db} szett kész` : 'Edzés indítása'}</button>` : '';
        const akt = er.src === 'strava' && er.akt && er.akt.length ? er.akt : [];
        akt.forEach(x => setTimeout(() => ezZonaLetolt(ma, x), 0));
        let teny;
        if(akt.length) teny = `<div class="eza-teny van">
                ${akt.map(x => `<span class="eza-ey">Tény · <button type="button" class="ez-akt-link" data-ezakt="${ma}|${esc(x.id)}">${esc(x.n)}</button></span>${ezaMetr(x)}${ezZonaHtml(x)}`).join('')}
                ${a !== 'ok' ? `<span class="eza-megj">A célnak ${Math.round(((ezSvNap(ma) || { par: new Map() }).par.get(fo.id) || { arany: 0 }).arany * 100)}%-a – ${a === 'resz' ? 'részben teljesítve' : 'kevés'}.</span>` : ''}
            </div>`;
        else if(a === 'ok' || a === 'resz') teny = `<div class="eza-teny van"><span class="eza-ey">Tény</span><b class="eza-teny-b">${esc(ezTeny(fo, er))}</b></div>`;
        else teny = `<div class="eza-teny"><span class="eza-ey">Strava-ellenőrzés</span><span class="eza-szab">${ezSzabaly(fo)}</span>
                <span class="eza-megj">${a === 'ki' ? 'Kihagyva.' : ezStravaKapcs() ? `Még nincs egyező aktivitás · szinkron: ${esc(ezSzinkIdo())}` : 'Kösd össze a Stravát, és ő igazolja – addig kézzel jelöld.'}</span></div>`;
        mai = `<article class="card eza-hero">
            <div class="eza-fej">
                <div class="eza-fej-k"><span class="eza-ey">${cim}</span><h2 class="eza-cim">${esc(fo.n)}</h2><span class="eza-cel">${esc(ezCel(fo))}</span></div>
                ${a !== 'terv' ? `<span class="ez-pill ez-st-${a}">${esc(ezAllCim(er))}</span>` : ''}
            </div>
            <div class="eza-tt">
                <div class="eza-terv"><span class="eza-ey">Terv</span>${lepesek.length ? `<ol>${lepesek.map(l => `<li>${esc(l)}</li>`).join('')}</ol>` : `<b class="eza-teny-b">${esc(ezTervSzo(fo))}</b>`}</div>
                ${teny}
            </div>
            <div class="eza-gombok">
                ${a === 'terv' ? (naplo ? rogGomb('ez-gb1') + jelGomb(fo, 'ok', 'ez-gb2', 'Kész, teljesítettem') : jelGomb(fo, 'ok', 'ez-gb1', 'Kész, teljesítettem') + jelGomb(fo, 'resz', 'ez-gb2', 'Részben')) + jelGomb(fo, 'ki', 'ez-gb3', 'Kihagyom')
                    : ((er.src === 'kez' || er.kezi) && !fo.vege ? jelGomb(fo, 'terv', 'ez-gb2', 'Visszavonás') : '') + rogGomb('ez-gb2')}
                <button type="button" class="ez-gb3" data-ezszerk data-ezd="${ma}" data-ezid="${esc(fo.id)}">Módosítás</button>
            </div>
        </article>`;
    } else {
        mai = `<article class="card eza-hero">
            <div class="eza-fej"><div class="eza-fej-k"><span class="eza-ey">${cim}</span>
                <h2 class="eza-cim">${maL.length ? 'Pihenőnap' : 'Ma nincs betervezett edzés'}</h2>
                <span class="eza-cel">${maL.length ? 'A regeneráció is az edzés része.' : 'Válassz egyet az előre definiált edzéseid közül.'}</span></div></div>
            <div class="eza-gombok"><button type="button" class="ez-gb1" data-ezuj="${ma}">Edzés hozzáadása mára</button></div>
        </article>`;
    }
    const tobbi = edzesek.filter(e => e !== fo);
    const tobbiHtml = tobbi.length ? `<div class="card ez-tobbi"><b>Ma még</b>${tobbi.map(e => { const er = ezEr(e, ma); return `
        <div class="ez-tobbi-s">${ezIk(e.sport, '', e.n)}<span class="k"><b>${esc(e.n)}</b><em>${esc(ezCel(e))}</em></span>
            ${er.a === 'terv' ? jelGomb(e, 'ok', 'ez-t-pipa', '✓') : `<span class="ez-pill ez-st-${er.a}">${ezAllCim(er)}</span>`}</div>`; }).join('')}</div>` : '';

    // --- a következő edzés (holnap vagy később, legfeljebb 14 napra előre) ---
    let kov = null;
    for(let i = 1; i <= 14 && !kov; i++){ const s = ezPlusz(ma, i); const e = ezIdoRend(ezNapLista(s)).find(x => x.sport !== 'pih'); if(e) kov = [s, e]; }
    const kovHtml = kov ? (() => { const [s, e] = kov, i = ezNapIdx(s);
        return `<button type="button" class="card eza-kov" data-ezszerk data-ezd="${s}" data-ezid="${esc(e.id)}">${ezIk(e.sport, '', e.n)}
            <span class="k"><span class="eza-ey">${s === ezPlusz(ma, 1) ? 'Holnap · ' + EZ_NAP[i].toLowerCase() : EZ_NAP[i] + ', ' + ezRovidD(s)}</span>
                <b>${e.ido ? `<em class="ezw-ido">${esc(e.ido)}</em>` : ''}${esc(e.n)}</b><i>${esc(ezCel(e))}</i></span>
            <span class="eza-kov-g">Részletek</span></button>`; })() : '';

    // --- a hét: napcsík (kattintásra a nap részletei vagy a teljes lista) ---
    const het = ezHet7(ezHet), st = ezStat(het);
    if(!ezHetNap || !het.includes(ezHetNap)) ezHetNap = het.includes(ma) ? ma : het[0];
    const hetHtml = ezHetBlokk(het, st, ma);

    // --- jobb oszlop ---
    const v = ezKovVerseny();
    const vN = v ? Math.round((ezD(v.d) - ezD(ma)) / 864e5) : 0;
    const versHtml = v ? `<button type="button" class="card eza-vers" data-ezvszerk="${esc(v.id)}">
        <span class="eza-ey">Következő verseny</span>
        <span class="eza-vers-n">${vN === 0 ? '<b>Ma!</b>' : vN === 1 ? '<b>Holnap</b>' : `<b>${vN}</b><span>nap</span>`}</span>
        <span class="eza-vers-k"><b>${esc(v.n)}</b><i>${esc(ezVersCel(v))}</i></span></button>` : '';
    const terv = { perc: 0, km: 0 };
    for(const s of het) for(const e of ezNapLista(s)) if(e.sport !== 'pih'){ terv.perc += e.perc || 0; terv.km += e.km || 0; }
    const sav = (x, y) => `<div class="eza-sav"><i style="width:${y ? Math.min(100, Math.round(x / y * 100)) : 0}%"></i></div>`;
    const halHtml = `<section class="card eza-hal">
        <b class="eza-k-cim">${ezHet === ezHetfo(ma) ? 'Heti haladás' : 'A hét · ' + ezHetCim(ezHet)}</b>
        <div class="eza-sor"><div><span>Edzések</span><b>${st.ok} / ${st.n}</b></div>${sav(st.ok, st.n)}</div>
        <div class="eza-sor"><div><span>Mozgás</span><b>${st.perc ? ezIdoSzo(Math.round(st.perc)) : '0 p'}${terv.perc ? ` <em>/ ${ezIdoSzo(terv.perc)}</em>` : ''}</b></div>${sav(st.perc, terv.perc)}</div>
        <div class="eza-sor"><div><span>Táv</span><b>${st.km ? ezKm(st.km) + ' km' : '0 km'}${terv.km ? ` <em>/ ${ezKm(terv.km)} km</em>` : ''}</b></div>${sav(st.km, terv.km)}</div>
        <div class="eza-hal-g">
            <button type="button" class="btn ez-hetgomb ez-gb-kek" data-ezauto title="Edzéshét (vagy egy hónap) tervezése az előző hét, az időjárás és a naptár alapján">Automatikus terv</button>
            <button type="button" class="btn ez-hetgomb" data-ezhet>Heti terv</button>
        </div>
    </section>`;
    const gc = ezGcNaptar(), gcIdo = (String(ezGcAllapot).match(/\d{1,2}:\d{2}/) || [])[0];
    const kapcsSor = (on, nev, jobb) => `<div class="eza-ks"><i class="eza-pont${on ? ' on' : ''}"></i><span>${nev}</span>${jobb}</div>`;
    const kapcsHtml = ezMasNezet() ? '' : `<section class="card eza-kapcs">
        <b class="eza-ey">Kapcsolatok</b>
        ${ezStravaKapcs() ? kapcsSor(true, `Strava${ezAdat.strava.nev ? ' · ' + esc(ezAdat.strava.nev) : ''}`, `<button type="button" class="eza-ks-g" data-ezsvszink title="Szinkron most">${esc(ezSzinkIdo())}</button>`)
            : kapcsSor(false, 'Strava', `<button type="button" class="eza-ks-g kek" data-ezsvcsat>Összekötés</button>`)}
        ${gc && gc.id ? kapcsSor(true, `Google Naptár · ${esc(gc.nev || '')}`, `<button type="button" class="eza-ks-g" data-ezgcszink title="Szinkron most">${gcIdo ? esc(gcIdo) : 'Szinkron'}</button>`)
            : kapcsSor(false, `Google Naptár${gc && gc.ki ? ' · kikapcsolva' : ''}`, `<button type="button" class="eza-ks-g kek" data-ezgcval>Beállítás</button>`)}
        <details class="eza-kapcs-r"${ezKapcsNyit ? ' open' : ''}><summary data-ezkapcs>Beállítások</summary>
            <div class="eza-kapcs-b">
                <section class="ez-strava-k">${ezStravaKapcs() ? `
                    <b>Strava · ${esc(ezAdat.strava.nev || '')}</b>
                    <span>Utolsó szinkron: ${esc(ezSzinkIdo())}. Megnyitáskor magától frissül (legfeljebb 10 percenként), az elmúlt 5 hétre.</span>
                    ${ezZonaHiba ? `<span>A pulzuszóna-bontás (Z1–Z5) most nem tölthető le: ${esc(ezZonaHiba)}</span>` : ''}
                    <div class="ez-sv-gombok"><button type="button" class="ez-sv-gomb" data-ezsvszink>Szinkron most</button><button type="button" class="ez-link" data-ezsvle>Leválasztás</button></div>` : `
                    <b>Strava</b>
                    <span>Kösd össze, és a Strava igazolja, hogy a tervezett edzés megvalósult – utána a kézi „kész” jelölés csak egyező Strava-aktivitással számít teljesítettnek.</span>
                    <div class="ez-sv-gombok"><button type="button" class="ez-sv-gomb" data-ezsvcsat>Összekötés a Stravával</button></div>`}
                </section>
                ${ezGcKartya()}
            </div>
        </details>
    </section>`;
    return `<div class="ez-ma-lay eza">
        <div class="ez-bal">${mai}${tobbiHtml}${kovHtml}
            ${hetHtml}
        </div>
        <div class="ez-jobb">${versHtml}${halHtml}${kapcsHtml}</div>
    </div>`;
}

// ---- Áttekintés (C terv) ----
// ---- Heti terhelés: edzésidő és táv az elmúlt 8 hétben ----
// Tényleges: minden Strava-aktivitás (tervezett és terven felüli), plusz a
// kézzel jelölt edzések – ugyanúgy, mint a havi edzésidőnél.
function ezHetTerheles(h0){
    const ma = ezMa(), r = { perc: 0, km: 0 };
    for(const s of ezHet7(h0)){
        if(s > ma) continue;
        const sv = ezSvNap(s);
        if(sv) for(const x of [...[...sv.par.values()].flatMap(p => p.akt), ...sv.extra]){ r.perc += x.perc || 0; r.km += x.km || 0; }
        for(const e of ezNapLista(s)){ const er = ezEr(e, s); if(er.src === 'kez' && (er.a === 'ok' || er.a === 'resz')){ r.perc += ezTenyPerc(e, er); r.km += ezTenyKm(e, er); } }
    }
    return r;
}
const EZ_TERH_NO = 0.10;          // ennél nagyobb heti ugrás: figyelmeztetés
function ezTerhelesHtml(){
    const ma = ezMa(), h = ezHetfo(ma), N = 8;
    const hetek = Array.from({ length: N }, (_, i) => { const h0 = ezPlusz(h, -7 * (N - 1 - i)); return { h0, ...ezHetTerheles(h0), most: i === N - 1 }; });
    if(!hetek.some(x => x.perc || x.km)) return '';
    const no = (a, b) => b > 0 ? (a - b) / b : 0;
    // Figyelmeztetés: a múlt hét az azelőttihez, illetve a folyó hét (eddig) a múlthoz képest.
    const [elo2, elo1, most] = hetek.slice(-3);
    const figy = [];
    const mertek = (k, x, y) => y[k] >= (k === 'perc' ? 30 : 3) && no(x[k], y[k]) > EZ_TERH_NO ? Math.round(no(x[k], y[k]) * 100) : 0;
    const f1 = Math.max(mertek('perc', most, elo1), mertek('km', most, elo1));
    const f2 = Math.max(mertek('perc', elo1, elo2), mertek('km', elo1, elo2));
    if(f1) figy.push(`Ezen a héten már ${f1}%-kal több, mint a múlt héten.`);
    else if(f2) figy.push(`A múlt héten ${f2}%-kal nőtt a terhelés az azelőttihez képest.`);
    const ugras = (i, k) => i > 0 && mertek(k, hetek[i], hetek[i - 1]) > 0;
    const grafikon = (k, cim, egys, szin) => {
        const max = Math.max(1, ...hetek.map(x => x[k]));
        const W = 320, H = 120, P = 18, bw = (W - 8) / N - 8;
        const ertek = v => k === 'km' ? ezKm(Math.round(v * 10) / 10) : String(Math.round(v));
        const oszl = hetek.map((x, i) => {
            const bh = Math.max(x[k] ? 3 : 0, Math.round(x[k] / max * (H - P - 14))), xx = 4 + i * ((W - 8) / N) + 4, yy = H - P - bh;
            const fel = ugras(i, k), d = ezD(x.h0);
            const r = Math.min(4, bh / 2);
            return `<g class="ez-th-o${x.most ? ' most' : ''}"><title>${EZ_HO_R[d.getMonth()]} ${d.getDate()}. hete${x.most ? ' (eddig)' : ''}: ${ertek(x[k])} ${egys}${fel ? ' · több mint 10%-os ugrás' : ''}</title>
                <rect x="${xx - 4}" y="0" width="${bw + 8}" height="${H}" fill="transparent"/>
                ${bh ? `<path d="M${xx},${H - P} V${yy + r} Q${xx},${yy} ${xx + r},${yy} H${xx + bw - r} Q${xx + bw},${yy} ${xx + bw},${yy + r} V${H - P} Z" fill="${fel ? '#d97706' : szin}"${x.most ? ' opacity=".55"' : ''}/>` : ''}
                ${(x.most || i === N - 2) && x[k] ? `<text x="${xx + bw / 2}" y="${yy - 5}" text-anchor="middle" class="ez-th-v">${ertek(x[k])}</text>` : ''}
                ${fel ? `<text x="${xx + bw / 2}" y="${yy - (x.most || i === N - 2 ? 18 : 5)}" text-anchor="middle" class="ez-th-f">▲</text>` : ''}
                <text x="${xx + bw / 2}" y="${H - 4}" text-anchor="middle" class="ez-th-x">${x.most ? 'most' : d.getDate() + '.'}</text></g>`;
        }).join('');
        return `<div class="ez-th-g"><div class="ez-th-c"><b>${cim}</b><span>${egys} / hét</span></div>
            <svg viewBox="0 0 ${W} ${H}" class="ez-th-svg" role="img" aria-label="${cim} hetente: ${hetek.map(x => ertek(x[k])).join(', ')} ${egys}">
                <line x1="0" x2="${W}" y1="${H - P}" y2="${H - P}" class="ez-th-alap"/>${oszl}</svg></div>`;
    };
    return `<section class="card ez-kartya ez-terh">
        <div class="ez-k-fej"><b>Heti terhelés</b><em>az elmúlt 8 hét · a folyó hét halványan, eddig</em></div>
        ${figy.length ? `<div class="ez-th-figy" role="status"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 21h20zM12 10v5M12 18v.01"/></svg><span><b>Óvatosan a növeléssel!</b> ${figy.join(' ')} A heti 10%-nál nagyobb emelés növeli a sérülésveszélyt – iktass be könnyebb napot.</span></div>` : ''}
        <div class="ez-th-racs">${grafikon('perc', 'Edzésidő', 'perc', '#2563eb')}${hetek.some(x => x.km) ? grafikon('km', 'Táv', 'km', '#0d9488') : ''}</div>
        <p class="ez-megj kicsi">A borostyán oszlop: több mint 10%-kal nagyobb, mint az előző hét.</p>
    </section>`;
}
// ---- Húzás a havi naptárban: edzés áthelyezése, sablon behúzása ----
function ezSabHuzHtml(){
    const sab = ((ezAdat.torzs || {}).sablonok || []);
    if(!sab.length) return '';
    return `<section class="card ez-kartya ez-sh">
        <div class="ez-k-fej"><b>Sablonok</b><span>húzd egy napra</span></div>
        <div class="ez-sh-lista">${sab.map(x => `<span class="ez-sh-e" draggable="true" data-ezsabhuz="${esc(x.id)}" title="${esc(x.n)} – húzd a naptár egy napjára">${ezIk(x.sport, '', x.n)}<span><b>${esc(x.n)}</b><em>${esc(ezSabMeta(x))}</em></span></span>`).join('')}</div>
    </section>`;
}
const ezGcMegj = () => { const n = ezGcNaptar(); return n && n.id ? ' A Google Naptár pár másodperc múlva frissül.' : ''; };
async function ezAthelyez(honnan, id, hova){
    if(honnan === hova) return;
    await ezEvekBetolt(honnan, hova);
    const l = ezNapLista(honnan), e = l.find(x => x.id === id); if(!e) return;
    // A kihagyottnak jelölt edzés áttéve újra tervezett lesz.
    const uj = e.st === 'ki' ? { ...e, st: 'terv' } : e;
    ezNapSet(honnan, l.filter(x => x !== e));
    ezNapSet(hova, ezIdoRend([...ezNapLista(hova), uj]));
    ezMent(honnan.slice(0, 4));
    if(hova.slice(0, 4) !== honnan.slice(0, 4)) ezMent(hova.slice(0, 4));
    ezUz = { t: `${e.n} áthelyezve: ${ezRovidD(honnan)} → ${EZ_NAP[ezNapIdx(hova)].toLowerCase()}, ${ezRovidD(hova)}${ezGcMegj()}` };
    renderEdz();
}
async function ezSablonNapra(sid, hova){
    const sab = ((ezAdat.torzs || {}).sablonok || []).find(x => x.id === sid); if(!sab) return;
    await ezEvekBetolt(hova);
    ezNapSet(hova, ezIdoRend([...ezNapLista(hova), ezTetelSablonbol(sab)]));
    ezMent(hova.slice(0, 4));
    ezUz = { t: `${sab.n} betervezve: ${EZ_NAP[ezNapIdx(hova)].toLowerCase()}, ${ezRovidD(hova)}${ezGcMegj()}` };
    renderEdz();
}
let ezHuz = null;            // { tip: 'mozg', d, id } | { tip: 'sab', id } – a húzás közben
function ezAttekHtml(){
    const ma = ezMa(), [y, m] = ezHo.split('-').map(Number);
    const hossz = new Date(y, m, 0).getDate();
    const honap = Array.from({ length: hossz }, (_, i) => `${ezHo}-${String(i + 1).padStart(2, '0')}`);
    const sh = ezStat(ezHet7(ezHetfo(ma)));
    const sm = ezStat(honap.filter(s => s <= ma));
    // Tényleges edzésidő: minden Strava-aktivitás (tervezett és terven felüli
    // is), plusz a kézzel jelölt edzések – a Strava által igazolt tervet nem
    // számoljuk kétszer.
    const teny = { perc: 0, km: 0, db: 0 };
    for(const s of honap){
        if(s > ma) continue;
        const sv = ezSvNap(s);
        if(sv) for(const x of [...[...sv.par.values()].flatMap(p => p.akt), ...sv.extra]){ teny.perc += x.perc || 0; teny.km += x.km || 0; teny.db++; }
        for(const e of ezNapLista(s)){
            const er = ezEr(e, s);
            if(er.src === 'kez' && (er.a === 'ok' || er.a === 'resz')){ teny.perc += ezTenyPerc(e, er); teny.km += ezTenyKm(e, er); teny.db++; }
        }
    }
    // Sorozat: egymást követő hetek legalább 70%-os teljesítéssel. A folyó hét
    // csak akkor számít, ha már most megvan – különben az előzővel kezdünk.
    let sor = 0, h = ezHetfo(ma);
    const hetEddig = h0 => ezStat(ezHet7(h0).filter(s => s <= ma));
    const jo = x => x.n > 0 && x.ok / x.n >= 0.7;
    if(!jo(hetEddig(h))) h = ezPlusz(h, -7);
    for(let i = 0; i < 26 && jo(hetEddig(h)); i++){ sor++; h = ezPlusz(h, -7); }
    const pHet = sh.n ? Math.round(sh.ok / sh.n * 100) : 0, KOR = 2 * Math.PI * 28;
    const kpi = `<div class="ez-kpik">
        <div class="card ez-kpi gy">
            <span class="ez-gyuru"><svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="28" class="h"/>${sh.ok ? `<circle cx="36" cy="36" r="28" class="f" stroke-dasharray="${(pHet / 100 * KOR).toFixed(1)} ${KOR.toFixed(1)}" transform="rotate(-90 36 36)"/>` : ''}</svg><b>${pHet}%</b></span>
            <span class="k"><span class="c">Ezen a héten</span><b>${sh.ok} / ${sh.n}</b><span>${sh.resz} részben · ${sh.ki} kihagyva</span></span></div>
        <div class="card ez-kpi"><span class="c">${EZ_HO[m - 1][0].toUpperCase() + EZ_HO[m - 1].slice(1)}</span><b>${sm.n ? Math.round(sm.ok / sm.n * 100) + '%' : '—'}</b><span>${sm.n ? `${sm.ok} / ${sm.n} esedékes edzés teljesítve` : 'nincs még esedékes edzés'}</span></div>
        <div class="card ez-kpi"><span class="c">Edzésidő a hónapban</span><b>${ezIdo(teny.perc)}</b><span>${teny.km ? ezKm(teny.km) + ' km · ' : ''}${teny.db} edzés</span></div>
        <div class="card ez-kpi"><span class="c">Sorozat</span><b>${sor} hét</b><span>egymás után legalább 70%</span></div>
    </div>`;
    // --- havi naptár ---
    const elso = ezNapIdx(honap[0]);
    const cellak = Array.from({ length: elso }, () => '<span class="ez-nap-x"></span>').join('')
        + honap.map(s => {
            const l = ezNapLista(s), all = ezNapAll(s), edz = l.filter(e => e.sport !== 'pih');
            const sv = s <= ma ? ezSvNap(s) : null, ex = sv ? sv.extra : [];
            const cimke = edz.length ? esc(edz[0].n) + (edz.length + ex.length > 1 ? ` +${edz.length + ex.length - 1}` : '')
                : ex.length ? esc(ex[0].n) + (ex.length > 1 ? ` +${ex.length - 1}` : '') : l.length ? 'pihenő' : '';
            const vl = ezVersenyekNapon(s);
            const vcim = vl.length ? ' · Verseny: ' + vl.map(v => v.n).join(', ') : '';
            // A még nem teljesített edzés áthúzható másik napra; rákattintva a szerkesztő nyílik.
            const chip = e => { const a = ezAll(e, s), mozd = a !== 'ok' && a !== 'resz';
                return `<span class="ez-nap-e${mozd ? ' mozd' : ''}" data-ezszerk data-ezd="${s}" data-ezid="${esc(e.id)}"${mozd ? ` draggable="true" data-ezdrag="${s}|${esc(e.id)}" title="${esc(e.n)} – húzd át másik napra"` : ` title="${esc(e.n)}"`}>${esc(e.n)}</span>`; };
            const tobb = edz.length + ex.length - 2;
            const bel = edz.length ? edz.slice(0, 2).map(chip).join('') + (tobb > 0 ? `<span class="ez-nap-t">+${tobb}</span>` : '')
                : `<span>${vl.length && !cimke ? esc(vl[0].n) : cimke}</span>`;
            return `<div class="ez-nap ez-n-${all}${s === ma ? ' ma' : ''}${s === ezStSel ? ' sel' : ''}" role="button" tabindex="0" data-ezugrik="${s}" data-ezdrop="${s}" title="${ezRovidD(s)}${cimke ? ' · ' + cimke : ''}${esc(vcim)}"><b>${+s.slice(8)}${vl.length ? ezVersIk('mini') : ''}</b><span class="ez-nap-l">${bel}</span></div>`;
        }).join('')
        + Array.from({ length: (7 - (elso + hossz) % 7) % 7 }, () => '<span class="ez-nap-x"></span>').join('');
    // --- sportágak a hónapban ---
    const sp = {};
    const spAdd = (k, perc, km) => { const x = sp[k] = sp[k] || { db:0, perc:0, km:0 }; x.db++; x.perc += perc; x.km += km; };
    for(const s of honap){
        for(const e of ezNapLista(s)){
            const er = ezEr(e, s); if(er.a !== 'ok' && er.a !== 'resz') continue;
            spAdd(e.sport, ezTenyPerc(e, er), ezTenyKm(e, er));
        }
        const sv = s <= ma && ezSvNap(s);          // a terven felüli edzés is edzés
        if(sv) sv.extra.forEach(x => spAdd(ezTipSport(x.tip), x.perc || 0, x.km || 0));
    }
    const spL = Object.entries(sp).sort((a, b) => b[1].db - a[1].db || b[1].perc - a[1].perc);
    const maxDb = Math.max(1, ...spL.map(([, x]) => x.db));
    const legutobb = [];
    for(let i = honap.length - 1; i >= 0 && legutobb.length < 6; i--){
        const s = honap[i]; if(s > ma) continue;
        for(const e of ezNapLista(s)){ const er = ezEr(e, s); if(er.a === 'ok' || er.a === 'resz') legutobb.push([s, e, er]); }
        const sv = ezSvNap(s);
        if(sv) sv.extra.forEach(x => legutobb.push([s, null, x]));
    }
    legutobb.length = Math.min(legutobb.length, 6);
    const atH = `${kpi}${ezTerhelesHtml()}<div class="ez-at-lay">
        <section class="card ez-naptar">
            <div class="ez-nt-fej"><b>${y}. ${EZ_HO[m - 1]}</b><span class="ez-nt-lep"><button type="button" data-ezholep="-1" aria-label="Előző hónap">‹</button><button type="button" data-ezholep="1" aria-label="Következő hónap">›</button></span>
                <span class="ez-jelm negyzet"><span><i class="ez-p-ok"></i>teljesítve</span><span><i class="ez-p-resz"></i>részben</span><span><i class="ez-p-ki"></i>kihagyva</span><span><i class="ez-p-extra"></i>terven felüli</span><span><i class="ez-p-pih"></i>pihenő</span><span><i class="ez-p-terv"></i>tervezett</span></span></div>
            <div class="ez-nt-napok">${EZ_NAP_R.map(x => `<span>${x}</span>`).join('')}</div>
            <div class="ez-nt-racs">${cellak}</div>
            <p class="ez-megj">Húzd át az edzést másik napra, vagy húzz be egy sablont a jobb oldalról – a Google Naptár is frissül. Egy napra kattintva a nap edzései ${window.stoaAktiv && window.stoaAktiv() ? 'a jobb oldalon (telefonon fent) jelennek meg' : 'a Ma fülön látszanak'}.</p>
        </section>
        <div class="ez-jobb">${ezSabHuzHtml()}<!--ez-at-sp-->
            <section class="card ez-kartya">
                <div class="ez-k-fej"><b>Sportágak · ${EZ_HO[m - 1]}</b></div>
                ${spL.length ? spL.map(([k, x]) => `<div class="ez-sp">
                    <div class="ez-sp-f"><span>${ezIk(k)}${ezSp(k)[0]}</span><em>${x.db} alkalom${x.perc ? ' · ' + ezIdo(x.perc) : ''}${x.km ? ' · ' + ezKm(x.km) + ' km' : ''}</em></div>
                    <span class="ez-sp-sav"><i class="sz-${ezSp(k)[1]}" style="width:${Math.round(x.db / maxDb * 100)}%"></i></span></div>`).join('')
                    : `<div class="ez-ures kicsi">Ebben a hónapban még nincs teljesített edzés.</div>`}
            </section>
            <section class="card ez-kartya">
                <div class="ez-k-fej"><b>Legutóbbi edzések</b></div>
                ${legutobb.length ? legutobb.map(([s, e, er]) => e ? `<button type="button" class="ez-kov" data-ezszerk data-ezd="${s}" data-ezid="${esc(e.id)}">${ezIk(e.sport, '', e.n)}
                    <span><b>${esc(e.n)}</b><em>${ezRovidD(s)} · ${esc(ezTeny(e, er))}</em></span><span class="ez-pill ez-st-${er.a}">${EZ_ALL[er.a]}</span></button>`
                    : `<button type="button" class="ez-kov" data-ezakt="${s}|${esc(er.id)}">${ezIk(ezTipSport(er.tip), '', er.n)}
                    <span><b>${esc(er.n)}</b><em>${ezRovidD(s)} · Strava · ${esc(ezAktSzoveg(er))}</em></span><span class="ez-pill ez-st-extra">Terven felüli</span></button>`).join('')
                    : `<div class="ez-ures kicsi">Még nincs teljesített edzés ebben a hónapban.</div>`}
            </section>
        </div>
    </div>`;
    // a jobb oszlop (sablonok, sportágak, legutóbbi edzések) a renderEdz jobb oldali paneljébe kerül
    // a Ma fül (összevont nézet) darabonként használja: összesítők, naptár, húzható sablonok, sportágak + legutóbbi edzések
    { const n0 = atH.indexOf('<section class="card ez-naptar">'), j0 = atH.indexOf('<div class="ez-jobb">'), sp0 = atH.indexOf('<!--ez-at-sp-->');
      ezAtResz = { kpi4: kpi, kpi: atH.slice(0, atH.indexOf('<div class="ez-at-lay">')), naptar: atH.slice(n0, j0).replace(/\s*$/, ''), sab: atH.slice(j0 + 21, sp0),
          tobbi: atH.slice(sp0 + 15, atH.lastIndexOf('</div>', atH.lastIndexOf('</div>') - 1)) }; }
    const atI = atH.indexOf('<div class="ez-jobb">');
    ezAtJobb = atH.slice(atI, atH.lastIndexOf('</div>'));
    return atH.slice(0, atI) + '</div>';
}

// ---- Sablonok ----
// Csoportok: a saját sablonok, majd programonként (a kész edzéstervekből hozzáadottak).
const ezSabCsopok = sab => [['', 'Saját sablonok', sab.filter(s => !s.prog || !EZ_PROGRAMOK.some(p => p.id === s.prog))],
    ...EZ_PROGRAMOK.map(p => [p.id, p.n, sab.filter(s => s.prog === p.id)])].filter(([, , l]) => l.length);
// A programok csoportja alapból csukva; ami nyitva van, azt jegyezzük meg.
// A Sablonok oldal három füle és a szűrők; a fül és a csoportosítás megmarad.
let ezSabFul = store.load('sf_ez_sab_ful', 'sab');           // sab | gy | prog
let ezSabCsop = store.load('sf_ez_sab_csop', 'forras');      // forras | sport | nincs
let ezSabSport = '';                                         // sportág-szűrő ('' = mind)
let ezGyKeres = '', ezGyTip = '';      // gyakorlatlista: keresés és mérés-szűrő
const EZ_SP_SZIN = { borostyan:'#d97706', kek:'#2563eb', lila:'#7c3aed', turkiz:'#0891b2', zold:'#16a34a', sotet:'#0f2f5f', szurke:'#94a3b8', piros:'#dc2626', rozsa:'#db2777', sarga:'#ca8a04' };
const ezSpSzin = k => EZ_SP_SZIN[ezSp(k)[1]] || '#94a3b8';
const ezSabMeta = s => s.gyak && s.gyak.length ? `${s.gyak.length} gyakorlat · ${s.gyak.reduce((n, g) => n + (g.sz || 0), 0)} szett` : ezCel(s);
const ezSabProg = s => s.prog ? EZ_PROGRAMOK.find(p => p.id === s.prog) || null : null;
// csempe: színes fejléc a sportág színével (ikon, fő adat, teljes név), alatta a részletek és a gombok
const ezSabKartya = s => { const m = ezSabMeta(s).split(' · '), fo = m.shift(), tobbi = [m.join(' · '), (s.leiras || '').split('\n')[0]].filter(x => x && x !== '—').join(' · ');
    return `<div class="ez-sk" style="--sc:${window.stoaAktiv && window.stoaAktiv() ? ezStSzin(s.sport) : ezSpSzin(s.sport)}">
        <button type="button" class="ez-sk-fej" data-ezsabnyit="${esc(s.id)}">${ezIk(s.sport, '', s.n)}${fo && fo !== '—' ? `<span class="ez-sk-ido">${esc(fo)}</span>` : ''}<b>${esc(s.n)}</b></button>
        <div class="ez-sk-tt"><p>${esc(tobbi || ezSp(s.sport)[0] || '')}</p>
            <div class="ez-sk-lab"><button type="button" class="ez-sk-terv" data-eztervez="${esc(s.id)}">Tervezés</button><button type="button" class="ez-kebab" data-ezsabmenu="${esc(s.id)}" aria-label="${esc(s.n)} – műveletek">⋯</button></div></div></div>`; };
// Mikor csináltad utoljára (a betöltött évekből).
function ezSabUtoljara(sid){
    let u = '';
    for(const [k, d] of Object.entries(ezAdat)) if(/^\d{4}$/.test(k))
        for(const [nap, l] of Object.entries(d.napok || {})) if(nap > u && (l || []).some(e => e.sid === sid && (e.st === 'ok' || e.st === 'resz'))) u = nap;
    return u;
}
// Részletek oldalt: gyakorlatok, szettek, megjegyzések; innen tervezel vagy szerkesztesz.
function ezSabReszlet(sid){
    const s = ezAdat.torzs.sablonok.find(x => x.id === sid); if(!s) return;
    document.querySelectorAll('.ez-fiok-h').forEach(x => x.remove());
    const p = ezSabProg(s), u = ezSabUtoljara(s.id), gy = s.gyak || [];
    const stat = [gy.length ? ['Gyakorlat', gy.length] : null, gy.length ? ['Munkaszett', gy.reduce((n, g) => n + (g.sz || 0), 0)] : null,
        s.perc ? ['Időtartam', s.perc + ' perc'] : null, s.km ? ['Táv', ezKm(s.km) + ' km'] : null, ['Utoljára', u ? ezRovidD(u) : '—']].filter(Boolean);
    const h = document.createElement('div'); h.className = 'ez-fiok-h';
    h.innerHTML = `<aside class="ez-fiok" role="dialog" aria-modal="true" aria-label="${esc(s.n)}">
        <div class="ez-fiok-fej">${ezIk(s.sport, 'nagy', s.n)}<div><span class="ez-fiok-f">${esc(p ? p.n : 'Saját sablon')}</span><b>${esc(s.n)}</b><em>${esc(ezSp(s.sport)[0])} · ${esc(ezCel(s))}</em></div>
            <button type="button" class="modal-x" data-fzar aria-label="Bezárás">&times;</button></div>
        <div class="ez-fiok-gomb"><button type="button" class="btn primary ez-gb-kek" data-fterv>Tervezés</button><button type="button" class="btn" data-fszerk>Szerkesztés</button></div>
        <div class="ez-fiok-stat">${stat.map(([n, v]) => `<div><em>${n}</em><b>${esc(String(v))}</b></div>`).join('')}</div>
        ${gy.length ? `<div class="ez-ga-cim">Gyakorlatok</div><ol class="ez-fiok-gy">${gy.map((g, i) => { const x = ezGyak(g.gid); if(!x) return ''; const inf = ezGyakInfo(x);
            return `<li><button type="button" data-fgy="${esc(x.id)}"><span class="ez-fiok-i">${i + 1}</span><span class="ez-gyr-k">${inf ? `<img src="gyak/${esc(inf.img)}-k.webp" alt="" width="44" height="44">` : ezKatIk(ezGyakKat(x))}</span>
                <span class="ez-fiok-gt"><b>${esc(x.n)}</b>${g.megj ? `<em>${esc(g.megj)}</em>` : ''}</span><span class="ez-fiok-c">${esc(ezGyakCel(g, x.tip))}</span></button></li>`; }).join('')}</ol>` : ''}
        ${s.leiras ? `<div class="ez-ga-cim">Leírás</div><p class="ez-fiok-l">${esc(s.leiras)}</p>` : ''}
        <div class="ez-fiok-lab"><button type="button" class="ez-link" data-fmasol>Másolat készítése</button><button type="button" class="ez-link ez-fiok-torol" data-ftorol>Törlés</button></div>
    </aside>`;
    document.body.appendChild(h);
    requestAnimationFrame(() => h.classList.add('nyitva'));
    const zar = () => { h.remove(); document.removeEventListener('keydown', bill); };
    const bill = e => { if(e.key === 'Escape' && !document.querySelector('.modal-overlay, .ez-menu')) zar(); };
    document.addEventListener('keydown', bill);
    h.addEventListener('click', e => {
        if(e.target === h || e.target.closest('[data-fzar]')){ zar(); return; }
        if(e.target.closest('[data-fterv]')){ zar(); ezUjModal(ezMa(), s.id); return; }
        if(e.target.closest('[data-fszerk]')){ zar(); ezSablonModal(s.id); return; }
        if(e.target.closest('[data-fmasol]')){ zar(); ezSabMasol(s.id); return; }
        if(e.target.closest('[data-ftorol]')){ if(ezSabTorol(s.id)) zar(); return; }
        const g = e.target.closest('[data-fgy]'); if(g) ezGyakAdatlap(g.dataset.fgy, true);
    });
    h.querySelector('[data-fzar]').focus();
}
function ezSabMasol(sid){
    const lista = ezAdat.torzs.sablonok, s = lista.find(x => x.id === sid); if(!s) return;
    const m = { ...JSON.parse(JSON.stringify(s)), id: 's' + ezUjId(), n: (s.n + ' (másolat)').slice(0, 60) }; delete m.prog;
    lista.splice(lista.indexOf(s) + 1, 0, m); ezMent('torzs'); renderEdz();
}
function ezSabTorol(sid){
    const s = ezAdat.torzs.sablonok.find(x => x.id === sid); if(!s) return false;
    if(!confirm(`Törlöd a(z) „${s.n}” sablont? A már betervezett edzések megmaradnak.`)) return false;
    ezAdat.torzs.sablonok = ezAdat.torzs.sablonok.filter(x => x !== s); ezMent('torzs'); renderEdz(); return true;
}
// Info gomb a program sávjában – buborékban a program leírása, heti rendje és az eltávolítás.
function ezProgInfo(p, l){
    if(!p) return '';
    const gyDb = new Set(p.sablonok.flatMap(x => x.gy.map(g => ezNevKulcs(g[0])))).size;
    const het = (p.het || []).length ? `<div class="ez-tip-het" style="grid-template-columns:repeat(${p.het.length},minmax(0,1fr))">${p.het.map((sid, i) => { const s = l.find(x => x.id === sid);
        return `<span${sid ? '' : ' class="pih"'}><em>${p.ciklus ? i + 1 + '.' : EZ_NAP_R[i]}</em>${sid ? esc(s ? s.n.replace(/^CBum · /, '') : '—') : 'pihenő'}</span>`; }).join('')}</div>` : '';
    return `<span class="ez-tipw"><button type="button" class="ez-info" data-ezinfo aria-expanded="false" aria-label="A programról">i</button>
        <span class="ez-tip" role="dialog" aria-label="${esc(p.n)}"><b>${esc(p.n)}</b>
            <em>${p.sablonok.length} edzésnap · ${gyDb} gyakorlat · forrás: ${esc(p.forras)}</em>
            <span>${esc(p.leiras)}</span>${het}
            <button type="button" class="ez-link ez-prog-torol" data-ezprogtorol="${esc(p.id)}">A program sablonjainak eltávolítása</button></span></span>`;
}
// A program napjai a naptárba: hetes programnál a választott hét hétfőjétől, ciklusnál
// a kezdőnaptól, 1–4 ismétlésben. Múltbeli napra nem tervez, és ugyanazt a sablont
// nem teszi kétszer ugyanarra a napra.
function ezProgTervModal(pid){
    const p = EZ_PROGRAMOK.find(x => x.id === pid); if(!p || !(p.het || []).length) return;
    const sab = ezAdat.torzs.sablonok, ma = ezMa(), hetfo = ezHetfo(ma), n = p.het.length;
    const hetek = [0, 1, 2, 3].map(i => ezPlusz(hetfo, 7 * i));
    const hetCim = h => `${ezRovidD(h)} – ${ezRovidD(ezPlusz(h, 6))}`;
    const ov = ezModal(`Program betervezése`, `
        <p class="ez-pt-fej"><b>${esc(p.n)}</b><span>${esc(p.al || '')}</span></p>
        <div class="ez-mezok2">${p.ciklus
            ? ezMezo('Kezdőnap', 'ezptK', ma, ` type="date" min="${ma}"`)
            : `<label class="ez-mezo"><span>Hét</span><select id="ezptK">${hetek.map((h, i) => `<option value="${h}"${i === 1 ? ' selected' : ''}>${['Ez a hét', 'Jövő hét', '2 hét múlva', '3 hét múlva'][i]} · ${hetCim(h)}</option>`).join('')}</select></label>`}
            <label class="ez-mezo"><span>${p.ciklus ? 'Hány ciklus' : 'Hány hét'}</span><select id="ezptN">${[1, 2, 3, 4].map(i => `<option value="${i}">${i} ${p.ciklus ? 'ciklus' : 'hét'} (${i * n} nap)</option>`).join('')}</select></label></div>
        <label class="ez-pt-cs"><input type="checkbox" id="ezptCs"> A napokon már betervezett, még nem teljesített edzéseket cserélje le</label>
        <div id="ezptL" class="ez-pt-l"></div>
        <div class="ez-uz" id="ezptUz"></div>`,
        `<button type="button" class="btn" data-ezx>Mégse</button><span class="ez-hely"></span><button type="button" class="btn primary ez-gb-kek" id="ezptOk">Betervezem</button>`);
    const napok = () => {
        const k = ov.querySelector('#ezptK').value || ma, db = +ov.querySelector('#ezptN').value;
        return Array.from({ length: n * db }, (_, i) => [ezPlusz(k, i), p.het[i % n]]);
    };
    const rajz = async () => {
        const l = napok(); await ezEvekBetolt(...l.map(([d]) => d));
        const cs = ov.querySelector('#ezptCs').checked;
        let db = 0;
        ov.querySelector('#ezptL').innerHTML = l.map(([d, sid]) => {
            const t = sid && sab.find(x => x.id === sid), mult = d < ma, van = ezNapLista(d);
            const marad = cs ? van.filter(e => e.st !== 'terv' || (e.naplo && e.naplo.length)) : van;
            const dupla = t && marad.some(e => e.sid === t.id);
            const megy = t && !mult && !dupla; if(megy) db++;
            const megj = mult ? 'elmúlt nap, kimarad' : !sid ? '' : !t ? 'ez a sablon hiányzik – a Kész programok fülön pótolhatod' : dupla ? 'már be van tervezve'
                : van.length ? (cs && marad.length < van.length ? `helyette: ${van.filter(e => !marad.includes(e)).map(e => e.n).join(', ')}` : `mellette: ${van.map(e => e.n).join(', ')}`) : '';
            return `<div class="ez-pt-sor${megy ? '' : ' ki'}"><span class="ez-t-nap"><b>${EZ_NAP[ezNapIdx(d)]}</b><em>${ezRovidD(d)}</em></span>
                <span class="n">${t ? ezIk(t.sport, '', t.n) : ''}<b>${sid ? esc(t ? t.n.replace(/^CBum · /, '') : 'hiányzó sablon') : 'pihenő'}</b>${megj ? `<em>${esc(megj)}</em>` : ''}</span></div>`;
        }).join('');
        const ok = ov.querySelector('#ezptOk'); ok.disabled = !db; ok.textContent = db ? `Betervezem (${db} edzés)` : 'Nincs mit betervezni';
    };
    ov.addEventListener('change', rajz); ov.addEventListener('input', e => { if(e.target.type === 'date') rajz(); });
    rajz();
    ov.querySelector('#ezptOk').addEventListener('click', async () => {
        const l = napok(), cs = ov.querySelector('#ezptCs').checked;
        await ezEvekBetolt(...l.map(([d]) => d));
        const evek = new Set(); let db = 0, elso = '', utolso = '';
        for(const [d, sid] of l){
            const t = sid && sab.find(x => x.id === sid); if(!t || d < ma) continue;
            let lista = ezNapLista(d);
            if(cs) lista = lista.filter(e => e.st !== 'terv' || (e.naplo && e.naplo.length));
            if(lista.some(e => e.sid === t.id)){ if(cs) ezNapSet(d, lista); continue; }
            ezNapSet(d, [...lista, ezTetelSablonbol(t)]); evek.add(d.slice(0, 4)); db++;
            elso = elso || d; utolso = d;
        }
        if(cs) l.forEach(([d]) => evek.add(d.slice(0, 4)));
        evek.forEach(ezMent);
        ov.remove();
        if(!db) return;
        ezUz = { t: `${db} edzés betervezve: ${ezRovidD(elso)} – ${ezRovidD(utolso)} (${p.n}).` };
        ezHet = ezHetfo(elso); ezTab = 'ma'; renderEdz();
    });
}
const ezTipZar = () => document.querySelectorAll('.ez-tipw.nyitva').forEach(x => { x.classList.remove('nyitva'); x.firstElementChild.setAttribute('aria-expanded', 'false'); });
document.addEventListener('click', e => { if(!e.target.closest('.ez-tipw')) ezTipZar(); });
document.addEventListener('keydown', e => { if(e.key === 'Escape'){ ezTipZar(); if(ezStKapcs && document.querySelector('.ez-kapcs-ov')){ ezStKapcs = false; renderEdz(); } } });

// Kategória-ikonok és színek a gyakorlatlistához.
const EZ_KAT_IK = { mell:'M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11', hat:'M12 3.5a2 2 0 1 0 .01 0M7 8.5l5 1.5 5-1.5M12 10v6M9 21l3-5 3 5M7 8.5 5 13M17 8.5l2 4.5',
    lab:'M14 3.5a2 2 0 1 0 .01 0M9 21l3-6-2-3 3-4 3 4h3M11 12l-4 1', vall:'M12 5a2 2 0 1 0 .01 0M5 3.5l3 5.5h8l3-5.5M9.5 9 9 21M14.5 9l.5 12',
    kar:'M6 20c-2-5 0-10 3-13l2-3 3 1-1 4c3-1 7 1 7 5s-4 6-14 6z', torzs:'M8 4h8l1 16H7zM7.5 10h9M7.2 15h9.6M12 4v16', egesz:'M12 3.5a2 2 0 1 0 .01 0M12 8v7M7 11l5-3 5 3M9 21l3-6 3 6',
    kardio:'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z', egyeb:'M5.5 12h.01M12 12h.01M18.5 12h.01' };
const ezKatIk = k => `<i class="ez-kik k-${k}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${EZ_KAT_IK[k] || EZ_KAT_IK.egyeb}"/></svg></i>`;
const ezGyLatszik = g => (!ezGyTip || g.tip === ezGyTip) && (!ezGyKeres || ezInfoKulcs(g.n).includes(ezInfoKulcs(ezGyKeres)));
// Keresés / szűrés gépelés közben: csak elrejtünk, nem rajzolunk újra (megmarad a fókusz).
function ezGySzur(){
    const p = document.querySelector('.ez-gyp'); if(!p) return;
    const q = ezInfoKulcs(ezGyKeres); let ossz = 0;
    p.querySelectorAll('.ez-gyk').forEach(k => {
        let db = 0;
        k.querySelectorAll('.ez-gyr').forEach(r => { const l = (!ezGyTip || r.dataset.gytip === ezGyTip) && (!q || r.dataset.gyn.includes(q)); r.hidden = !l; if(l) db++; });
        k.hidden = !db && !!(q || ezGyTip); k.querySelector('.db').textContent = db; ossz += db;
    });
    const u = p.querySelector('.ez-gyp-ures'); if(u) u.hidden = !!ossz;
    p.querySelector('.ez-szuro-gomb').classList.toggle('akt', !!ezGyTip);
}
function ezGyakPanelHtml(){
    const lista = ezGyakLista();
    const sor = g => { const inf = ezGyakInfo(g); return `<div class="ez-gyr" data-gyn="${esc(ezInfoKulcs(g.n))}" data-gytip="${esc(g.tip)}"${ezGyLatszik(g) ? '' : ' hidden'}>
        <button type="button" class="ez-gyr-f" data-ezgyinfo="${esc(g.id)}"><span class="ez-gyr-k">${inf ? `<img src="gyak/${esc(inf.img)}-k.webp" alt="" loading="lazy" width="56" height="56">` : ezKatIk(ezGyakKat(g))}</span>
            <span class="ez-gyr-t"><b>${esc(g.n)}</b><em>${EZ_GYAK_TIP[g.tip] || ''}${g.lep ? ` · ${ezKg(g.lep)} kg-onként` : ''}</em></span></button>
        <button type="button" class="ez-kebab" data-ezgymenu="${esc(g.id)}" aria-label="${esc(g.n)} – műveletek">⋮</button></div>`; };
    const szuro = [['', 'Minden mérés'], ...Object.entries(EZ_GYAK_TIP)];
    return `<section class="ez-gyp">
        <div class="ez-panel-fej ez-gyp-fej"><div class="ez-panel-cim"><p>A szettnapló ezekből dolgozik: a sablonba teszed őket, edzés közben súlyt és ismétlést rögzítesz, a Csúcsok fülön pedig látod a legjobbjaidat.</p></div>
            <div class="ez-gyp-esz"><label class="ez-kereso"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
                <input type="search" data-ezgykeres value="${esc(ezGyKeres)}" placeholder="Gyakorlat keresése…" aria-label="Gyakorlat keresése"></label>
                <span class="ez-tipw ez-szurow"><button type="button" class="ez-szuro-gomb${ezGyTip ? ' akt' : ''}" data-ezinfo aria-expanded="false" aria-label="Szűrés mérés szerint"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg></button>
                    <span class="ez-tip ez-szuro-tip" role="dialog" aria-label="Szűrés"><b>Mérés</b>${szuro.map(([k, n]) => `<button type="button" class="ez-szuro-op${ezGyTip === k ? ' on' : ''}" data-ezgytip="${k}">${esc(n)}</button>`).join('')}</span></span>
                <button type="button" class="btn primary ez-gb-kek" data-ezgyuj>+ Új gyakorlat</button></div></div>
        <div class="ez-gyk-racs">${ezGyakCsopok(lista).map(([k, n, l]) => { const db = l.filter(ezGyLatszik).length; return `<section class="ez-gyk"${!db && (ezGyKeres || ezGyTip) ? ' hidden' : ''}>
            <div class="ez-gyk-fej">${ezKatIk(k)}<b>${esc(n)}</b><span class="db">${db}</span><button type="button" class="ez-link" data-ezgyuj="${k}">+ Hozzáadás</button></div>
            <div class="ez-gyk-l">${l.map(sor).join('')}</div></section>`; }).join('')}</div>
        <p class="ez-gyp-ures"${lista.some(ezGyLatszik) ? ' hidden' : ''}>Nincs a keresésnek megfelelő gyakorlat.</p>
    </section>`;
}

// Kis lebegő menü (⋯ / ⋮ gombokhoz): [[felirat, fn, veszélyes?], …]
function ezMenu(gomb, elemek){
    document.querySelectorAll('.ez-menu').forEach(x => x.remove());
    const m = document.createElement('div'); m.className = 'ez-menu'; m.setAttribute('role', 'menu');
    m.innerHTML = elemek.map(([n, , v], i) => `<button type="button" role="menuitem" data-mi="${i}"${v ? ' class="v"' : ''}>${esc(n)}</button>`).join('');
    document.body.appendChild(m);
    const r = gomb.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px';
    m.style.top = (r.bottom + h + 8 > innerHeight ? Math.max(8, r.top - h - 4) : r.bottom + 4) + 'px';
    const zar = () => { m.remove(); document.removeEventListener('mousedown', kiv, true); document.removeEventListener('keydown', bill, true); removeEventListener('scroll', zar, true); };
    const kiv = e => { if(!m.contains(e.target)) zar(); };
    const bill = e => { if(e.key === 'Escape'){ e.stopImmediatePropagation(); zar(); gomb.focus(); } };
    setTimeout(() => { document.addEventListener('mousedown', kiv, true); document.addEventListener('keydown', bill, true); addEventListener('scroll', zar, true); });
    m.addEventListener('click', e => { const b = e.target.closest('[data-mi]'); if(!b) return; zar(); elemek[+b.dataset.mi][1](); });
    m.querySelector('button').focus();
}
function ezSabMenu(gomb, sid){
    const lista = ezAdat.torzs.sablonok, s = lista.find(x => x.id === sid); if(!s) return;
    ezMenu(gomb, [
        ['Tervezés', () => ezUjModal(ezMa(), sid)],
        ['Szerkesztés', () => ezSablonModal(sid)],
        ['Részletek', () => ezSabReszlet(sid)],
        ['Másolat készítése', () => ezSabMasol(sid)],
        ['Törlés', () => ezSabTorol(sid), true],
    ]);
}
function ezGyMenu(gomb, gid){
    const lista = ezAdat.torzs.gyakorlatok, g = lista.find(x => x.id === gid); if(!g) return;
    ezMenu(gomb, [
        ['Adatlap: ábra és leírás', () => ezGyakAdatlap(gid)],
        ['Szerkesztés', () => ezGyakModal(gid)],
        ['Törlés', () => { if(!confirm(`Törlöd a(z) „${g.n}” gyakorlatot? A sablonokból is kikerül; a már rögzített szettjeid megmaradnak.`)) return;
            ezAdat.torzs.gyakorlatok = lista.filter(x => x !== g);
            ezAdat.torzs.sablonok.forEach(s => { if(s.gyak){ s.gyak = s.gyak.filter(x => x.gid !== g.id); if(!s.gyak.length) delete s.gyak; } });
            ezMent('torzs'); renderEdz(); }, true],
    ]);
}

// Stoa (2a): egy szegmens (Sablonok – a saját és az Edzéstár együtt –, Gyakorlatok, Programok), keresés + Új egy sorban,
// sportág-szűrő, egy sablon egy sor; a naptár gomb tervez, a sorra koppintás a részleteket nyitja, hosszú nyomás a műveleteket
let ezStSabMind = false;
function ezStSablonHtml(){
    const sab = ezAdat.torzs.sablonok, tar = EZ_TAR_LISTA.filter(t => !ezTarBenne(t)), gyDb = ezGyakLista().length, ossz = sab.length + tar.length;
    const ful = ezSabFul === 'tar' ? 'sab' : ezSabFul;
    const seg = `<div class="st-sab-seg" role="tablist">${[['sab', 'Sablonok', ossz], ['gy', 'Gyakorlatok', gyDb], ['prog', 'Programok', EZ_PROGRAMOK.length]].map(([k, n, db]) =>
        `<button type="button" role="tab" class="${ful === k ? 'on' : ''}" aria-selected="${ful === k}" data-ezsabful="${k}">${n} <span>${db}</span></button>`).join('')}</div>`;
    if(ful !== 'sab'){ ezSabFul = ful; const regi = ezSablonHtml(); return `<div class="st-sab">${seg}${regi.replace(/^<div class="ez-fulsor">[\s\S]*?<\/div>\s*<span class="ez-hely"><\/span>[\s\S]*?<\/div>/, '')}</div>`; }
    const NAP = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M12 12v6M9 15h6"/></svg>';
    // az „Egyéb” sportág helyett a saját sportok (Foci, Snowboard / sí…) külön chipként: kulcs „egy:Név”
    const spKulcs = x => x.sport === 'egy' ? 'egy:' + ezEgyCimke(x.n) : x.sport;
    const egyek = [...new Set([...sab, ...tar].filter(x => x.sport === 'egy').map(spKulcs))].sort((a, b) => a.localeCompare(b, 'hu'));
    const sportok = [...Object.keys(EZ_SPORT).filter(k => k !== 'egy' && k !== 'pih'), ...egyek, 'pih']
        .map(k => [k, [...sab, ...tar].filter(x => spKulcs(x) === k).length]).filter(([, n]) => n);
    if(ezSabSport && !sportok.some(([k]) => k === ezSabSport)) ezSabSport = '';
    const spNev = k => k.startsWith('egy:') ? k.slice(4) : ezSp(k)[0];
    const chip = (k, n, db) => `<button type="button" class="${ezSabSport === k ? 'on' : ''}" data-ezsabsport="${esc(k)}" aria-pressed="${ezSabSport === k}"><i style="--sc:${k ? ezStSzin(k.startsWith('egy:') ? 'egy' : k) : 'currentColor'}"></i>${esc(n)} <span>${db}</span></button>`;
    const ido = x => x.perc ? `${x.perc} p` : x.km ? `${ezKm(x.km)} km` : '';
    const sor = (x, at, tv, al, rejt) => `<div class="st-sab-sor${rejt ? ' rejt' : ''}" data-ezstsabn="${esc(String(x.n).toLowerCase())}" ${at.replace('data-', 'data-ezsthosszu-')}>
        <button type="button" class="f" ${at}><i class="ik" style="--sc:${ezStSzin(x.sport)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ezIkP(x.sport, x.n)}"/></svg></i><span><b>${esc(x.n)}</b>${al ? `<em>${esc(al)}</em>` : ''}</span>${ido(x) ? `<i class="p">${esc(ido(x))}</i>` : ''}</button>
        ${x.id && sab.includes(x) ? `<button type="button" class="kedv${x.kedv ? ' on' : ''}" data-ezsabkedv="${esc(x.id)}" aria-pressed="${!!x.kedv}" aria-label="${esc(x.n)} – kedvenc" title="${x.kedv ? 'Kivétel a kedvencek közül' : 'Kedvenc – megjelenik a Terv oldalon'}">★</button>` : ''}
        <button type="button" class="nap" ${tv} aria-label="${esc(x.n)} – tervezés">${NAP}</button></div>`;
    const sabAl = x => { const m = ezSabMeta(x).split(' · '); m.shift(); return [m.join(' · '), x.gyak && x.gyak.length ? `${x.gyak.length} gyakorlat` : x.cel || (x.leiras || '').split('\n')[0]].filter(y => y && y !== '—')[0] || ezSp(x.sport)[0]; };
    const szur = l => l.filter(x => !ezSabSport || spKulcs(x) === ezSabSport);
    const sajat = szur(sab.filter(x => !ezSabProg(x))), progok = EZ_PROGRAMOK.map(pr => [pr, szur(sab.filter(x => x.prog === pr.id))]).filter(([, l]) => l.length);
    const szek = (cim, db, l, mind) => l.length ? `<section class="st-sab-szek"><div class="h"><span>${esc(cim)} · ${db}</span>${mind || ''}</div><div class="l">${l.join('')}</div></section>` : '';
    const sajatSor = sajat.map((x, i) => sor(x, `data-ezsabnyit="${esc(x.id)}"`, `data-eztervez="${esc(x.id)}"`, sabAl(x), !ezStSabMind && i >= 5));
    const html = szek('Saját', sajat.length, sajatSor, sajat.length > 5 ? `<button type="button" data-ezstsabmind>${ezStSabMind ? 'Kevesebb' : 'Mind'}</button>` : '')
        + progok.map(([pr, l]) => szek(pr.n, l.length, l.map(x => sor(x, `data-ezsabnyit="${esc(x.id)}"`, `data-eztervez="${esc(x.id)}"`, sabAl(x))))).join('')
        + EZ_TAR.map(g => [g, szur(tar.filter(t => t.cs === g.cs))]).filter(([, l]) => l.length).map(([g, l]) => szek(g.cs, l.length, l.map(t => sor(t, `data-ezsttarnyit="${esc(t.id)}"`, `data-ezsttarterv="${esc(t.id)}"`, t.cel || ezSp(t.sport)[0])))).join('');
    return `<div class="st-sab">${seg}
        <div class="st-sab-ker"><label><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" data-ezstsabker placeholder="Keresés ${ossz} sablonban" autocomplete="off"></label><button type="button" data-ezsabuj>+ Új</button></div>
        <div class="st-sab-chip">${chip('', 'Mind', ossz)}${sportok.map(([k, n]) => chip(k, spNev(k), n)).join('')}</div>
        ${html || '<p class="ez-megj">Ebben a sportágban még nincs sablon.</p>'}<p class="st-sab-ures" hidden>Nincs találat.</p></div>`;
}
document.addEventListener('click', e => {
    if(e.target.closest('[data-ezstsabmind]')){ ezStSabMind = !ezStSabMind; renderEdz(); return; }
    const tn = e.target.closest('[data-ezsttarnyit]'); if(tn){ const t = EZ_TAR_LISTA.find(x => x.id === tn.dataset.ezsttarnyit); if(t){ const u = ezTarSablonba(t); renderEdz(); ezSabReszlet(u.id); } return; }
    const tt = e.target.closest('[data-ezsttarterv]'); if(tt){ const t = EZ_TAR_LISTA.find(x => x.id === tt.dataset.ezsttarterv); if(t){ const u = ezTarSablonba(t); renderEdz(); ezUjModal(ezMa(), u.id); } return; }
});
// keresés a listában újrarajzolás nélkül (a fókusz megmarad)
document.addEventListener('input', e => { if(!e.target.matches('[data-ezstsabker]')) return;
    const q = e.target.value.trim().toLowerCase(), r = e.target.closest('.st-sab'); let van = 0; r.classList.toggle('keres', !!q);
    r.querySelectorAll('.st-sab-sor').forEach(x => { const ok = !q || x.dataset.ezstsabn.includes(q); x.hidden = !ok; if(ok) van++; });
    r.querySelectorAll('.st-sab-szek').forEach(sz => sz.hidden = ![...sz.querySelectorAll('.st-sab-sor')].some(x => !x.hidden));
    r.querySelector('.st-sab-ures').hidden = !!van; });
// hosszú nyomás egy soron: műveletek (a ⋯ menü helyett)
(function(){ let t = 0, sx = 0, sy = 0;
    document.addEventListener('pointerdown', e => { const r = e.target.closest('.st-sab-sor [data-ezsabnyit]'); if(!r) return; sx = e.clientX; sy = e.clientY;
        clearTimeout(t); t = setTimeout(() => { r.dataset.hosszu = '1'; navigator.vibrate && navigator.vibrate(10); ezSabMenu(r, r.dataset.ezsabnyit); }, 520); });
    const le = () => clearTimeout(t);
    document.addEventListener('pointerup', le); document.addEventListener('pointercancel', le);
    document.addEventListener('pointermove', e => { if(Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 10) le(); });
    document.addEventListener('click', e => { const r = e.target.closest('.st-sab-sor [data-hosszu]'); if(r){ delete r.dataset.hosszu; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    document.addEventListener('contextmenu', e => { if(e.target.closest('.st-sab-sor')) e.preventDefault(); });
})();
function ezSablonHtml(){
    if(window.stoaAktiv && window.stoaAktiv() && !ezSablonHtml._belso){ ezSablonHtml._belso = true; try { return ezStSablonHtml(); } finally { ezSablonHtml._belso = false; } }
    const sab = ezAdat.torzs.sablonok, gyDb = ezGyakLista().length;
    const ful = (k, n, db) => `<button type="button" role="tab" class="ez-ful${ezSabFul === k ? ' on' : ''}" aria-selected="${ezSabFul === k}" data-ezsabful="${k}">${n} <span>${db}</span></button>`;
    const fej = `<div class="ez-fulsor"><div class="ez-fulok" role="tablist">${ful('sab', 'Sablonok', sab.length)}${ful('tar', 'Edzéstár', EZ_TAR_LISTA.length)}${ful('gy', 'Gyakorlatok', gyDb)}${ful('prog', 'Kész programok', EZ_PROGRAMOK.length)}</div>
        <span class="ez-hely"></span>${ezSabFul === 'sab' ? '<button type="button" class="btn primary ez-gb-kek" data-ezsabuj>+ Új<span class="ez-mob-rejt"> sablon</span></button>' : ''}</div>`;
    if(ezSabFul === 'gy') return fej + ezGyakPanelHtml();
    if(ezSabFul === 'tar'){
        const sportok = Object.keys(EZ_SPORT).filter(k => EZ_TAR_LISTA.some(x => x.sport === k));
        if(ezSabSport && !sportok.includes(ezSabSport)) ezSabSport = '';
        const chip = (k, n, db) => `<button type="button" class="ez-sp-chip${ezSabSport === k ? ' on' : ''}" data-ezsabsport="${k}" aria-pressed="${ezSabSport === k}"${k ? ` style="--sc:${ezSpSzin(k)}"` : ''}><i></i>${esc(n)}<span>${db}</span></button>`;
        return fej + `<p class="ez-megj ez-ful-megj">Kész edzések csoportokba rendezve. Amit felveszel vagy betervezel, a sablonjaid közé kerül, és ott a saját igényedre szabhatod.</p>
            <div class="ez-szuresor"><div class="ez-sp-chipek">${chip('', 'Mind', EZ_TAR_LISTA.length)}${sportok.map(k => chip(k, ezSp(k)[0], EZ_TAR_LISTA.filter(x => x.sport === k).length)).join('')}</div></div>
            ${EZ_TAR.filter(g => !ezSabSport || g.sport === ezSabSport).map(g => `<section class="ez-kcs"><div class="ez-kcs-fej"><b>${esc(g.cs)}</b><span class="ez-db">${g.l.length}</span></div>
                <div class="ez-kk-racs">${EZ_TAR_LISTA.filter(x => x.cs === g.cs).map(x => `<div class="ez-kk" style="--sc:${ezSpSzin(x.sport)}">
                    <div class="ez-kk-f">${ezIk(x.sport, '', x.n)}<span class="ez-kk-t"><b>${esc(x.n)}</b><em>${esc(ezCel(x))}</em></span></div>
                    ${ezTarBenne(x) ? '<span class="ez-tar-van">✓ Sablonjaid között</span>' : `<button type="button" class="ez-tar-fel" data-eztarfel="${esc(x.id)}">+ Sablonjaim közé</button>`}</div>`).join('')}</div></section>`).join('')}`;
    }
    if(ezSabFul === 'prog') return fej + `<p class="ez-megj ez-ful-megj">Egy gombbal a sablonjaid közé kerülnek, a hiányzó gyakorlatokkal együtt. Utána úgy szerkeszted őket, mint a sajátjaidat.</p>
        <div class="ez-prog-lista">${EZ_PROGRAMOK.map(p => {
            const van = sab.filter(s => s.prog === p.id).length, gyN = new Set(p.sablonok.flatMap(x => x.gy.map(g => ezNevKulcs(g[0])))).size, mind = van >= p.sablonok.length;
            return `<div class="ez-prog">
                <div class="k"><b>${esc(p.n)}</b><em>${p.sablonok.length} edzésnap · ${gyN} gyakorlat · forrás: ${esc(p.forras)}</em><span>${esc(p.leiras)}</span>
                    ${van ? `<span class="ez-prog-van">✓ ${mind ? 'A sablonjaid között' : `${van} / ${p.sablonok.length} nap a sablonjaid között`}</span>` : ''}</div>
                <div class="ez-prog-g">${mind ? '' : `<button type="button" class="btn primary ez-gb-kek" data-ezprog="${esc(p.id)}">${van ? 'Hiányzók hozzáadása' : 'Hozzáadom'}</button>`}
                    ${van ? `<button type="button" class="btn primary ez-gb-kek" data-ezprogterv="${esc(p.id)}">Betervezem</button><button type="button" class="btn" data-ezprogmutat="${esc(p.id)}">Megnézem</button><button type="button" class="ez-link ez-prog-torol" data-ezprogtorol="${esc(p.id)}">Eltávolítás</button>` : ''}</div></div>`;
        }).join('')}</div>`;
    // Sablonok fül: sportág-szűrő, csoportosítás, tömör kártyák
    const sportok = Object.keys(EZ_SPORT).map(k => [k, sab.filter(s => s.sport === k).length]).filter(([, n]) => n);
    if(ezSabSport && !sportok.some(([k]) => k === ezSabSport)) ezSabSport = '';
    const lathato = sab.filter(s => !ezSabSport || s.sport === ezSabSport);
    const chip = (k, n, db) => `<button type="button" class="ez-sp-chip${ezSabSport === k ? ' on' : ''}" data-ezsabsport="${k}" aria-pressed="${ezSabSport === k}"${k ? ` style="--sc:${ezSpSzin(k)}"` : ''}><i></i>${esc(n)}<span>${db}</span></button>`;
    const csoportok = ezSabCsop === 'sport' ? Object.keys(EZ_SPORT).map(k => ['', ezSp(k)[0], '', lathato.filter(s => s.sport === k)])
        : ezSabCsop === 'nincs' ? [['', '', '', lathato]]
        : [['', 'Saját sablonok', '', lathato.filter(s => !ezSabProg(s))], ...EZ_PROGRAMOK.map(p => [p.id, p.n, p.al || '', lathato.filter(s => s.prog === p.id)])];
    return fej + `<div class="ez-szuresor"><div class="ez-sp-chipek">${chip('', 'Mind', sab.length)}${sportok.map(([k, n]) => chip(k, ezSp(k)[0], n)).join('')}</div>
            <label class="ez-csop-val">Csoportosítás: <select data-ezsabcsop>${[['forras', 'Forrás'], ['sport', 'Sportág'], ['nincs', 'Nincs']].map(([k, n]) => `<option value="${k}"${ezSabCsop === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
        ${csoportok.filter(([, , , l]) => l.length).map(([pid, n, al, l]) => `<section class="ez-kcs">
            ${n ? `<div class="ez-kcs-fej"><b>${esc(n)}</b><span class="ez-db">${l.length}</span>${al ? `<em>${esc(al)}</em>` : ''}${pid ? ezProgInfo(EZ_PROGRAMOK.find(p => p.id === pid), l) + `<button type="button" class="ez-kk-terv ez-kcs-terv" data-ezprogterv="${esc(pid)}">Betervezem</button>` : ''}</div>` : ''}
            <div class="ez-sk-racs">${l.map(ezSabKartya).join('')}</div></section>`).join('') || '<p class="ez-megj">Ebben a sportágban még nincs sablonod.</p>'}`;
}

// ---- Versenyek ----
// A versenyek a törzsben (edzes/{uid}_torzs → versenyek) élnek, a sablonok
// mellett – egy ember évente néhány tucatot ír fel, ez bőven elfér.
const EZ_VERS_ALL = { terv:'Tervezem', nev:'Nevezve', kesz:'Teljesítve', ki:'Kihagyva', eredm:'Eredmény?' };
const ezVersIk = cls => `<i class="ez-ik ez-vers-ik${cls ? ' ' + cls : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg></i>`;
const ezVersenyek = () => ((ezAdat.torzs || {}).versenyek || []).slice().sort((a, b) => String(a.d).localeCompare(String(b.d)));
const ezVersenyekNapon = s => ((ezAdat.torzs || {}).versenyek || []).filter(v => v.d === s);
// Elmúlt, de nincs lezárva (se teljesítve, se kihagyva): kérjük az eredményt.
const ezVersAll = v => (v.st === 'kesz' || v.st === 'ki') ? v.st : v.d < ezMa() ? 'eredm' : (v.st === 'nev' ? 'nev' : 'terv');
const ezVersCel = v => [v.tav, v.hely, v.cel ? 'cél: ' + v.cel : ''].filter(Boolean).join(' · ') || ezSp(v.sport)[0];
const ezKovVerseny = () => ezVersenyek().find(v => v.d >= ezMa() && v.st !== 'ki') || null;
function ezVisszaszamol(d){
    const n = Math.round((ezD(d) - ezD(ezMa())) / 864e5);
    if(n === 0) return 'ma!';
    if(n === 1) return 'holnap';
    if(n < 14) return `${n} nap múlva`;
    return `${Math.floor(n / 7)} hét múlva (${n} nap)`;
}
const ezLinkOk = u => /^https?:\/\/\S+$/i.test(String(u || ''));
// „Jelentkeztem” pipa: közelgő, még le nem zárt versenynél a Tervezem ↔ Nevezve állapotot váltja.
const ezVersJelOk = v => v.d >= ezMa() && (v.st === 'terv' || v.st === 'nev' || !v.st);
const ezVersJel = (v, cls) => `<label class="ez-jel${v.st === 'nev' ? ' on' : ''}${cls ? ' ' + cls : ''}"><input type="checkbox" data-ezvjel="${esc(v.id)}"${v.st === 'nev' ? ' checked' : ''}><span>Jelentkeztem</span></label>`;
function ezVersJelValt(id, be){
    const l = ezAdat.torzs.versenyek || [], v = l.find(x => x.id === id); if(!v) return;
    ezAdat.torzs.versenyek = l.map(x => x === v ? { ...v, st: be ? 'nev' : 'terv' } : x);
    ezMent('torzs'); renderEdz();
}
// Kiírt versenyek (2026 ősz – 2027) – kézzel gyűjtött lista; a „vh” jelölésű dátum még nem végleges.
const EZ_KIIRT = [
    { n:'SPAR Budapest Maraton Fesztivál', d:'2026-10-11', sport:'fut', tav:'42,2 / 30 / 10 / 5 km', hely:'Budapest', link:'https://www.runinbudapest.com' },
    { n:'HYROX Budapest', d:'2026-10-17', sport:'hyr', tav:'8 × 1 km + 8 állomás', hely:'Budapest, Hungexpo', link:'https://hungary.hyrox.com/event/hyrox-budapest-season-26-27-81xh5a' },
    { n:'Veresi Futónap', d:'2026-10-18', sport:'fut', tav:'', hely:'Veresegyház' },
    { n:'Barátság Maraton', d:'2026-10-18', sport:'fut', tav:'', hely:'Miskolc' },
    { n:'Halloween Run', d:'2026-11-07', sport:'fut', tav:'félmaratonig', hely:'Budapest, Kőbánya' },
    { n:'Mikulásfutás', d:'2026-12-06', sport:'fut', tav:'', hely:'Budapest, Ferencváros' },
    { n:'Futapest Mikulás terepfutás', d:'2026-12-06', sport:'fut', tav:'15 / 3,5 km', hely:'Csömör', link:'https://gotrail.run/hu/esemeny/futapest-mikulas-terepfutas-csomor' },
    { n:'Szilveszteri futógála', d:'2026-12-27', sport:'fut', tav:'10 / 5 km', hely:'Balatonlelle', link:'https://running.life/hu/esemeny/szilveszteri-futogala' },
    { n:'HYROX Bécs', d:'2027-02-19', sport:'hyr', tav:'8 × 1 km + 8 állomás', hely:'Bécs', vh:'febr. 19–21. (még nem végleges)', link:'https://rundida.com/hyrox/event/vienna/' },
    { n:'Balaton Szupermaraton', d:'2027-03-04', sport:'fut', tav:'4 nap, 195 km (napi szakaszok)', hely:'Balaton', vh:'március eleje (még nem végleges)', link:'https://visithungary.com/event/16th-balaton-supermarathon' },
    { n:'Telekom Vivicittá Félmaraton', d:'2027-04-11', sport:'fut', tav:'21,1 / 10 / 7 km', hely:'Budapest, Margitsziget', link:'https://www.telekomvivicitta.hu' },
    { n:'UCI Tour de Mátra (Cofidis)', d:'2027-05-29', sport:'bri', tav:'150 / 83 km + 16 km időfutam', hely:'Gyöngyös, Mátra', vh:'május vége (még nem végleges)', link:'https://www.finishers.com/hu/e/uci-tour-de-matra-cofidis' },
    { n:'Lidl Balaton-átúszás', d:'2027-07-17', sport:'usz', tav:'5,2 km', hely:'Révfülöp → Balatonboglár', link:'https://www.vg.hu/turizmus/2026/04/balaton-atuszas-lid-verseny' },
    { n:'Wizz Air Budapest Félmaraton', d:'2027-09-05', sport:'fut', tav:'21,1 km', hely:'Budapest', link:'https://www.finishers.com/en/event/wizz-air-semi-marathon-de-budapest' },
];
const EZ_KIIRT_SPORT = ['fut', 'usz', 'bri', 'hyr', 'tri', 'dua'];
const EZ_KIIRT_NINCS = {
    tri: 'A Magyar Triatlon Szövetség 2027-es versenynaptára 2026 novemberében jelenik meg.',
    dua: 'Az idei duatlonszezon lezajlott; a 2027-es naptár a triatlonnal együtt, 2026 novemberében jelenik meg.',
};
let ezKiirtSport = store.load('sf_ez_kiirt_sp', '');
const ezKiirtFelveve = k => ((ezAdat.torzs || {}).versenyek || []).some(v => v.n === k.n && v.d.slice(0, 4) === k.d.slice(0, 4));
function ezKiirtHtml(){
    const ma = ezMa(), l = EZ_KIIRT.filter(k => k.d >= ma && (!ezKiirtSport || k.sport === ezKiirtSport));
    const sor = k => { const d = ezD(k.d), fel = ezKiirtFelveve(k); return `<div class="card ez-vers-sor ez-kiirt">
        <span class="ez-vers-d"><b>${d.getDate()}</b><em>${EZ_HO_R[d.getMonth()]}</em><i>${d.getFullYear()}</i></span>
        ${ezIk(k.sport, '', k.n)}
        <span class="k"><b>${esc(k.n)}</b><em>${esc([k.tav, k.hely].filter(Boolean).join(' · ') || ezSp(k.sport)[0])}</em>${k.vh ? `<span class="vh">Várható: ${esc(k.vh)}</span>` : ''}</span>
        <span class="j">${ezLinkOk(k.link) ? `<a class="ez-kiirt-l" href="${esc(k.link)}" target="_blank" rel="noopener">Kiírás ↗</a>` : ''}
            ${fel ? '<span class="ez-pill ez-vs-kesz">✓ Felvéve</span>' : `<button type="button" class="ez-kiirt-fel" data-ezkiirt="${EZ_KIIRT.indexOf(k)}">+ Felveszem</button>`}</span>
    </div>`; };
    const nincs = ezKiirtSport && EZ_KIIRT_NINCS[ezKiirtSport];
    return `<div class="ez-vers-cim">Kiírt versenyek · 2026–2027</div>
        <div class="ez-sp-chipek ez-val-sp ez-kiirt-sp">${['', ...EZ_KIIRT_SPORT].map(k => `<button type="button" class="ez-sp-chip${ezKiirtSport === k ? ' on' : ''}" data-ezkiirtsp="${k}"${k ? ` style="--sc:${ezSpSzin(k)}"` : ''}><i></i>${k ? esc(ezSp(k)[0]) : 'Mind'}</button>`).join('')}</div>
        ${l.length ? `<div class="ez-vers-lista">${l.map(sor).join('')}</div>`
            : `<div class="card ez-ures">${esc(nincs || 'Ebben a sportágban most nincs kiírt verseny a listában.')}${nincs ? ' <a href="https://triatlon.hu/hazai-versenyek/" target="_blank" rel="noopener">triatlon.hu ↗</a>' : ''}</div>`}`;
}
function ezKiirtFelvesz(i){
    const k = EZ_KIIRT[i]; if(!k || ezKiirtFelveve(k)) return;
    const uj = ezTiszta({ id: 'v' + ezUjId(), n: k.n, d: k.d, sport: k.sport, tav: k.tav || '', hely: k.hely || '', cel: '', st: 'terv', eredmeny: '',
        link: k.link || '', megj: k.vh ? 'A dátum még nem végleges: ' + k.vh : '' });
    ezAdat.torzs.versenyek = [...(ezAdat.torzs.versenyek || []), uj];
    ezMent('torzs'); renderEdz();
}
function ezVersenyHtml(){
    const ma = ezMa(), l = ezVersenyek();
    const jovo = l.filter(v => v.d >= ma), mult = l.filter(v => v.d < ma).reverse();
    const kov = ezKovVerseny();
    const sor = v => { const a = ezVersAll(v), d = ezD(v.d); return `<div class="card ez-vers-sor" role="button" tabindex="0" data-ezvszerk="${esc(v.id)}">
        <span class="ez-vers-d"><b>${d.getDate()}</b><em>${EZ_HO_R[d.getMonth()]}</em><i>${d.getFullYear()}</i></span>
        ${ezIk(v.sport, '', v.n)}
        <span class="k"><b>${esc(v.n)}</b><em>${esc(ezVersCel(v))}</em>${v.eredmeny ? `<span>Eredmény: <b>${esc(v.eredmeny)}</b></span>` : ''}</span>
        <span class="j">${v.d >= ma && a !== 'ki' ? `<em>${esc(ezVisszaszamol(v.d))}</em>` : ''}${ezVersJelOk(v) ? ezVersJel(v) : `<span class="ez-pill ez-vs-${a}">${EZ_VERS_ALL[a]}</span>`}</span>
    </div>`; };
    const hero = kov ? (() => { const a = ezVersAll(kov), n = Math.round((ezD(kov.d) - ezD(ma)) / 864e5); return `<div class="ez-vers-hero">
        ${ezVersIk('nagy')}
        <div class="k"><span class="c">Következő verseny · ${EZ_NAP[ezNapIdx(kov.d)].toLowerCase()}, ${ezRovidD(kov.d)} ${kov.d.slice(0, 4)}</span>
            <b class="n">${esc(kov.n)}</b><span class="s">${esc(ezVersCel(kov))}</span>
            <div class="ez-mai-gombok">${ezVersJelOk(kov) ? ezVersJel(kov, 'hero') : `<span class="ez-pill ez-vs-${a}">${EZ_VERS_ALL[a]}</span>`}
                ${ezLinkOk(kov.link) ? `<a class="ez-gb2" href="${esc(kov.link)}" target="_blank" rel="noopener">Verseny oldala ↗</a>` : ''}
                <button type="button" class="ez-gb2" data-ezfelk="${esc(kov.id)}">Felkészülési terv</button>
                <button type="button" class="ez-gb3" data-ezvszerk="${esc(kov.id)}">Módosítás</button></div></div>
        <div class="ez-vers-szaml"><b>${n}</b><span>${n === 1 ? 'nap' : 'nap'} van hátra</span>${n >= 14 ? `<em>${Math.floor(n / 7)} hét</em>` : ''}</div>
    </div>`; })() : '';
    return `<div class="ez-sab-fej"><span>Azok a versenyek, amelyeken el szeretnél indulni. A Ma fülön és a naptárban is látszanak.</span>
            <button type="button" class="btn primary ez-gb-kek" data-ezvuj>+ Új verseny</button></div>
        ${hero}
        <div class="ez-vers-cim">Közelgő versenyek${jovo.length ? ` · ${jovo.length}` : ''}</div>
        ${jovo.length ? `<div class="ez-vers-lista">${jovo.map(sor).join('')}</div>`
            : `<div class="card ez-ures">Még nincs felírva közelgő verseny. Az <b>+ Új verseny</b> gombbal veheted fel.</div>`}
        ${ezKiirtHtml()}
        ${mult.length ? `<div class="ez-vers-cim">Lezajlott versenyek · ${mult.length}</div><div class="ez-vers-lista">${mult.map(sor).join('')}</div>` : ''}`;
}
function ezVersenyModal(id){
    const lista = ezAdat.torzs.versenyek, v = lista.find(x => x.id === id) || null;
    let st = v && ['terv','nev','kesz','ki'].includes(v.st) ? v.st : 'terv';
    const ov = ezModal(v ? 'Verseny szerkesztése' : 'Új verseny', `
        ${ezMezo('Verseny neve', 'ezvN', v ? v.n : '', ' maxlength="80" placeholder="pl. Budapest Félmaraton"')}
        <div class="ez-mezok2"><label class="ez-mezo"><span>Dátum</span><input type="date" id="ezvD" value="${esc(v ? v.d : '')}"></label>
            <label class="ez-mezo"><span>Sportág</span><select id="ezvS">${Object.entries(EZ_SPORT).filter(([k]) => k !== 'pih').map(([k, x]) => `<option value="${k}"${(v ? v.sport : 'fut') === k ? ' selected' : ''}>${x[0]}</option>`).join('')}</select></label></div>
        <div class="ez-mezok3">${ezMezo('Táv', 'ezvT', v ? v.tav || '' : '', ' maxlength="40" placeholder="pl. 21,1 km"')}${ezMezo('Helyszín', 'ezvH', v ? v.hely || '' : '', ' maxlength="60"')}${ezMezo('Célidő / cél', 'ezvC', v ? v.cel || '' : '', ' maxlength="40" placeholder="pl. 1:45:00"')}</div>
        <div class="ez-mezo-c">Állapot</div>
        <div class="pz-seg2 ez-st-seg">${Object.entries({ terv:'Tervezem', nev:'Nevezve', kesz:'Teljesítve', ki:'Kihagyva' }).map(([k, n]) =>
            `<button type="button" data-ezvst="${k}"${st === k ? ' class="on"' : ''}>${n}</button>`).join('')}</div>
        <div id="ezvEr"${st === 'kesz' ? '' : ' hidden'}>${ezMezo('Eredmény (idő, helyezés)', 'ezvE', v ? v.eredmeny || '' : '', ' maxlength="60" placeholder="pl. 1:43:12"')}</div>
        ${ezMezo('Link (nevezés, versenykiírás)', 'ezvL', v ? v.link || '' : '', ' type="url" maxlength="300" placeholder="https://…"')}
        <label class="ez-mezo"><span>Megjegyzés</span><textarea id="ezvM" rows="2" maxlength="400">${esc(v ? v.megj || '' : '')}</textarea></label>
        <div class="ez-uz" id="ezvUz"></div>`,
        `${v ? '<button type="button" class="btn ez-torol" id="ezvDel">Törlés</button>' : ''}${v && v.d > ezMa() ? '<button type="button" class="btn" id="ezvFelk">Felkészülési terv</button>' : ''}<span class="ez-hely"></span>
         <button type="button" class="btn" data-ezx>Mégse</button><button type="button" class="btn primary ez-gb-kek" id="ezvMent">Mentés</button>`);
    ov.addEventListener('click', e => {
        const sb = e.target.closest('[data-ezvst]');
        if(sb){ st = sb.dataset.ezvst; ov.querySelectorAll('[data-ezvst]').forEach(x => x.classList.toggle('on', x === sb)); ov.querySelector('#ezvEr').hidden = st !== 'kesz'; return; }
        if(e.target.closest('#ezvFelk')){ ov.remove(); ezFelkModal(v); return; }
        if(e.target.closest('#ezvDel')){
            if(!confirm(`Törlöd a(z) „${v.n}” versenyt?`)) return;
            ezAdat.torzs.versenyek = lista.filter(x => x !== v); ezMent('torzs'); ov.remove(); renderEdz(); return;
        }
        if(!e.target.closest('#ezvMent')) return;
        const val = id => ov.querySelector('#' + id).value.trim();
        const uz = ov.querySelector('#ezvUz');
        if(!val('ezvN')){ uz.textContent = 'Add meg a verseny nevét.'; return; }
        if(!/^\d{4}-\d{2}-\d{2}$/.test(val('ezvD'))){ uz.textContent = 'Add meg a dátumot.'; return; }
        if(val('ezvL') && !ezLinkOk(val('ezvL'))){ uz.textContent = 'A link http:// vagy https:// kezdetű legyen.'; return; }
        const uj = ezTiszta({ id: v ? v.id : 'v' + ezUjId(), n: val('ezvN'), d: val('ezvD'), sport: ov.querySelector('#ezvS').value,
            tav: val('ezvT'), hely: val('ezvH'), cel: val('ezvC'), st, eredmeny: st === 'kesz' ? val('ezvE') : '', link: val('ezvL'), megj: val('ezvM') });
        ezAdat.torzs.versenyek = v ? lista.map(x => x === v ? uj : x) : [...lista, uj];
        ezMent('torzs'); ov.remove(); renderEdz();
    });
}

// ---- Versenyfelkészülés: a verseny dátumából visszafelé generált heti terv ----
// Szerepek: hosszú (a hét utolsó edzésnapja), minőségi (az első, ha legalább 3
// nap van), a többi könnyű. A hosszú edzés hétről hétre nő a csúcsig (3 héttel
// a verseny előtt), minden 4. hét könnyebb (×0,8), az utolsó két hét csökkentés
// (×0,75, ×0,6), a verseny hetén csak rövid, könnyű edzések. A könnyű és a
// minőségi edzések a sablonjuk 80–110%-a, ugyanezzel a lefutással.
const EZ_FELK_SZEREP = { konnyu: 'Könnyű', minoseg: 'Minőségi', hosszu: 'Hosszú' };
const ezKerek = (v, km) => km ? Math.max(1, Math.round(v * 2) / 2) : Math.max(10, Math.round(v / 5) * 5);
function ezFelkAlap(v){
    const sab = ezAdat.torzs.sablonok.filter(x => x.sport === v.sport);
    const hossz = x => (x.km || 0) * 6 + (x.perc || 0);
    const rend = sab.slice().sort((a, b) => hossz(a) - hossz(b));
    const talal = re => sab.find(x => re.test(x.n));
    const raceKm = parseFloat(String(v.tav || '').replace(',', '.')) || 0;
    const hosszu = talal(/hossz/i) || rend[rend.length - 1] || null;
    let csucs = hosszu && hosszu.km ? (raceKm >= 10 ? Math.min(32, raceKm * 0.9) : raceKm ? Math.max(8, raceKm * 2) : hosszu.km * 1.4) : hosszu ? Math.max(hosszu.perc || 60, 100) : 0;
    return { sab, napok: [1, 3, 6], konnyu: (talal(/könny|alap|technik/i) || rend[0] || {}).id || '', minoseg: (talal(/interv|tempó|tempo|minőség/i) || rend[Math.floor(rend.length / 2)] || {}).id || '',
        hosszu: (hosszu || {}).id || '', csucs: hosszu ? ezKerek(csucs, !!hosszu.km) : 0 };
}
function ezFelkTerv(v, o){
    const ma = ezMa(), versenyHet = ezHetfo(v.d);
    let h = ezHetfo(ma); if(h < ma) h = ezPlusz(h, 7);
    const hetek = []; for(let x = h; x <= versenyHet; x = ezPlusz(x, 7)) hetek.push(x);
    const N = hetek.length; if(N < 3) return { hetek: [], hiba: 'A versenyig legalább 3 hét kell a felkészülési tervhez.' };
    const sab = id => ezAdat.torzs.sablonok.find(x => x.id === id) || null;
    const napok = o.napok.slice().sort((a, b) => a - b);
    if(!napok.length) return { hetek: [], hiba: 'Válassz legalább egy edzésnapot.' };
    const szerep = i => i === napok.length - 1 && napok.length > 1 ? 'hosszu' : i === 0 && napok.length >= 3 ? 'minoseg' : 'konnyu';
    const hS = sab(o.hosszu), hKm = !!(hS && hS.km), hAlap = hS ? (hS.km || hS.perc || 0) : 0;
    const csucs = Math.max(hAlap, o.csucs || hAlap), kezd = Math.max(Math.min(hAlap, csucs), csucs * 0.55);
    const csucsHet = Math.max(0, N - 4);           // a verseny előtti 3. hét a csúcs
    const ki = [];
    hetek.forEach((h0, w) => {
        const vegeTol = N - 1 - w;                  // 0 = verseny hete
        let tip = 'epit', prog = csucsHet ? Math.min(1, w / csucsHet) : 1, szorzo = 1;
        if(vegeTol === 0) tip = 'verseny';
        else if(vegeTol <= 2){ tip = 'csokk'; szorzo = vegeTol === 2 ? 0.75 : 0.6; prog = 1; }
        else if(w > 0 && (w + 1) % 4 === 0){ tip = 'pihen'; szorzo = 0.8; }
        const het = { h0, tip, tetelek: [] };
        napok.forEach((nap, i) => {
            const s = ezPlusz(h0, nap);
            if(s <= ma || s >= v.d) return;
            let sz = szerep(i);
            if(tip === 'verseny'){ if(sz === 'hosszu') return; sz = 'konnyu'; }
            const t = sab(o[sz]); if(!t) return;
            const km = sz === 'hosszu' ? hKm : !!t.km;
            let ertek;
            if(sz === 'hosszu') ertek = (kezd + (csucs - kezd) * prog) * szorzo;
            else ertek = (t.km || t.perc || 0) * (0.8 + 0.3 * prog) * (tip === 'verseny' ? 0.6 : szorzo);
            if(!ertek) return;
            het.tetelek.push({ s, t, sz, km, ertek: ezKerek(ertek, km) });
        });
        ki.push(het);
    });
    return { hetek: ki };
}
function ezFelkModal(v){
    const o = ezFelkAlap(v);
    if(!o.sab.length){ alert(`Ehhez a sportághoz (${ezSp(v.sport)[0]}) még nincs edzés-sablonod – előbb vegyél fel néhányat a Sablonok fülön.`); return; }
    const regi = () => { let n = 0; for(const [k, d] of Object.entries(ezAdat)) if(/^\d{4}$/.test(k)) for(const [s, l] of Object.entries(d.napok || {})) if(s >= ezMa()) n += l.filter(e => e.felk === v.id).length; return n; };
    const sabOpt = cel => o.sab.filter(x => x.sport !== 'pih').map(x => `<option value="${esc(x.id)}"${o[cel] === x.id ? ' selected' : ''}>${esc(x.n)} · ${esc(ezCel(x))}</option>`).join('');
    const TIP = { epit: '', pihen: 'könnyebb hét', csokk: 'csökkentés', verseny: 'verseny hete' };
    const ov = ezModal('Felkészülési terv · ' + esc(v.n), `
        <p class="ez-megj" style="margin:0 0 12px;">A verseny dátumától (${esc(ezRovidD(v.d))}) visszafelé: a hosszú edzés hétről hétre nő a csúcsig, minden 4. hét könnyebb, az utolsó két héten csökken a terhelés. A már betervezett napokhoz nem nyúl.</p>
        <div class="ez-mezo-c">Edzésnapok</div>
        <div class="pv-chipek napok ez-felk-napok">${EZ_NAP_R.map((n, i) => `<button type="button" data-ezfnap="${i}"${o.napok.includes(i) ? ' class="on"' : ''}>${n}</button>`).join('')}</div>
        <div class="ez-mezok3" style="margin-top:12px;">
            <label class="ez-mezo"><span>Könnyű edzés</span><select data-ezfsab="konnyu">${sabOpt('konnyu')}</select></label>
            <label class="ez-mezo"><span>Minőségi edzés <i>3+ napnál</i></span><select data-ezfsab="minoseg">${sabOpt('minoseg')}</select></label>
            <label class="ez-mezo"><span>Hosszú edzés</span><select data-ezfsab="hosszu">${sabOpt('hosszu')}</select></label>
        </div>
        <label class="ez-mezo" style="max-width:240px;"><span>A hosszú edzés csúcsa (<span id="ezfEgys"></span>)</span><input id="ezfCsucs" inputmode="decimal" value="${esc(String(o.csucs).replace('.', ','))}"></label>
        <div class="ez-mezo-c">Előnézet</div>
        <div id="ezfElo" class="ez-felk-elo"></div>
        <div class="ez-uz" id="ezfUz"></div>`,
        `${regi() ? `<button type="button" class="btn ez-torol" id="ezfTorol">Meglévő terv törlése (${regi()})</button>` : ''}<span class="ez-hely"></span>
         <button type="button" class="btn" data-ezx>Mégse</button><button type="button" class="btn primary ez-gb-kek" id="ezfMent">Terv létrehozása</button>`);
    let terv = null;
    const egys = () => { const h = ezAdat.torzs.sablonok.find(x => x.id === o.hosszu); return h && h.km ? 'km' : 'perc'; };
    const rajz = () => {
        ov.querySelector('#ezfEgys').textContent = egys();
        terv = ezFelkTerv(v, o);
        const elo = ov.querySelector('#ezfElo'), db = terv.hetek.reduce((a, h) => a + h.tetelek.length, 0);
        if(terv.hiba){ elo.innerHTML = `<div class="ez-ures kicsi">${esc(terv.hiba)}</div>`; ov.querySelector('#ezfMent').disabled = true; return; }
        elo.innerHTML = terv.hetek.map((h, i) => {
            const km = h.tetelek.filter(x => x.km).reduce((a, x) => a + x.ertek, 0), perc = h.tetelek.filter(x => !x.km).reduce((a, x) => a + x.ertek, 0);
            return `<div class="ez-felk-het ${h.tip}"><div class="f"><b>${i + 1}. hét</b><span>${esc(ezRovidD(h.h0))}${TIP[h.tip] ? ' · ' + TIP[h.tip] : ''}</span><em>${[km ? ezKm(km) + ' km' : '', perc ? perc + ' perc' : ''].filter(Boolean).join(' + ') || '—'}</em></div>
                <div class="l">${h.tetelek.map(x => `<span class="sz-${x.sz}">${EZ_NAP_R[ezNapIdx(x.s)]} · ${esc(x.t.n)} <b>${x.km ? ezKm(x.ertek) + ' km' : x.ertek + ' perc'}</b></span>`).join('') || '<span>—</span>'}</div></div>`;
        }).join('');
        const b = ov.querySelector('#ezfMent'); b.disabled = !db; b.textContent = `Terv létrehozása (${db} edzés)`;
    };
    rajz();
    ov.addEventListener('click', async e => {
        const n = e.target.closest('[data-ezfnap]');
        if(n){ const i = +n.dataset.ezfnap; o.napok = o.napok.includes(i) ? o.napok.filter(x => x !== i) : [...o.napok, i]; n.classList.toggle('on'); rajz(); return; }
        const tor = async () => {
            const evek = Object.keys(ezAdat).filter(k => /^\d{4}$/.test(k));
            for(const y of evek){ let valt = false; for(const [s, l] of Object.entries(ezAdat[y].napok || {})) if(s >= ezMa() && l.some(x => x.felk === v.id)){ ezNapSet(s, l.filter(x => x.felk !== v.id)); valt = true; } if(valt) ezMent(y); }
        };
        if(e.target.closest('#ezfTorol')){
            if(!confirm('Törlöd a verseny felkészülési tervének még hátralévő edzéseit?')) return;
            await tor(); ov.remove(); renderEdz(); return;
        }
        if(!e.target.closest('#ezfMent') || !terv || terv.hiba) return;
        const napok = terv.hetek.flatMap(h => h.tetelek.map(x => x.s));
        await ezEvekBetolt(...napok, ezMa());
        await tor();                                   // újragenerálás: a régi terv helyére
        let db = 0, kihagy = 0;
        const evek = new Set();
        for(const h of terv.hetek) for(const x of h.tetelek){
            const l = ezNapLista(x.s);
            if(l.some(e2 => e2.sport !== 'pih')){ kihagy++; continue; }
            const tetel = { ...ezTetelSablonbol(x.t, { perc: x.km ? undefined : x.ertek, km: x.km ? x.ertek : undefined, cel: x.t.cel }), felk: v.id };
            ezNapSet(x.s, [...l.filter(e2 => e2.sport !== 'pih'), tetel]); evek.add(x.s.slice(0, 4)); db++;
        }
        evek.forEach(y => ezMent(y));
        ov.remove(); renderEdz();
        alert(`${db} edzés került a tervbe${kihagy ? `; ${kihagy} napon már volt edzés, azokat nem bántottam` : ''}.`);
    });
    ov.addEventListener('change', e => {
        const sb = e.target.closest('[data-ezfsab]'); if(sb){ o[sb.dataset.ezfsab] = sb.value; if(sb.dataset.ezfsab === 'hosszu'){ const h = ezAdat.torzs.sablonok.find(x => x.id === sb.value); o.csucs = h ? (h.km ? Math.max(h.km, o.csucs) : Math.max(h.perc || 0, 90)) : o.csucs; ov.querySelector('#ezfCsucs').value = String(o.csucs).replace('.', ','); } rajz(); return; }
        if(e.target.id === 'ezfCsucs'){ o.csucs = parseFloat(e.target.value.replace(',', '.')) || 0; rajz(); }
    });
}

// ---- Strava-aktivitás adatlapja: minden, amit a Strava listája elárul ----
const EZ_TEMPO_TIP = ['Run', 'TrailRun', 'VirtualRun', 'Walk', 'Hike'];
const ezAktKeres = (s, id) => (((ezAdat['sv' + s.slice(0, 4)] || {}).napok || {})[s] || []).find(x => x.id === id) || null;
const ezOraPerc = sec => { sec = Math.round(sec); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), mp = String(sec % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${mp}` : `${m}:${mp}`; };
// ---- Tempó, pulzus, pulzuszónák (stravaZonak) ----
// A zónák egyetlen, világostól sötétig menő skálán: a zóna sorrendje a
// lényeg, nem öt különböző "fajta". A felirat mindig kiírja a zónát is.
const EZ_ZONA_SZIN = ['#fecaca', '#f87171', '#ef4444', '#b91c1c', '#7f1d1d'];
function ezTempo(a){
    const m = a.m || Math.round((a.km || 0) * 1000), sec = a.sec || (a.perc || 0) * 60;
    if(!m || !sec) return '';
    return EZ_TEMPO_TIP.includes(a.tip) ? ezOraPerc(sec / (m / 1000)) + ' /km' : a.tip === 'Swim' ? ezOraPerc(sec / (m / 100)) + ' /100 m' : ezKm(m / sec * 3.6) + ' km/h';
}
function ezMetrHtml(a){
    const futo = EZ_TEMPO_TIP.includes(a.tip), km = Array.isArray(a.kmSec) ? a.kmSec.filter(x => x > 0) : [];
    const c = [[futo || a.tip === 'Swim' ? 'Átlagtempó' : 'Átlagsebesség', ezTempo(a)], ['Átlagpulzus', a.pulz ? a.pulz + '' : ''], ['Max pulzus', a.mpulz ? a.mpulz + '' : ''],
        ...(futo && km.length >= 2 ? [['Leggyorsabb km', ezOraPerc(Math.min(...km))]] : [])].filter(x => x[1]);
    return c.length ? `<div class="ez-metr">${c.map(([n, v]) => `<span><em>${n}</em><b>${esc(v)}</b></span>`).join('')}</div>` : '';
}
function ezZonaHtml(a){
    if(!Array.isArray(a.zon)) return '';
    const ossz = a.zon.reduce((x, y) => x + y, 0); if(!ossz) return '';
    const hat = a.zhat || [], pct = a.zon.map(x => Math.round(x / ossz * 100));
    const hatSzo = i => hat[i] ? (hat[i][1] < 0 ? `${hat[i][0]}+` : `${hat[i][0]}–${hat[i][1]}`) + ' ütés/perc' : '';
    return `<div class="ez-zona"><div class="ez-zona-sav" role="img" aria-label="Pulzuszónák: ${pct.map((p, i) => `Z${i + 1} ${p}%`).join(', ')}">${a.zon.map((x, i) => x ? `<i style="flex:${x};background:${EZ_ZONA_SZIN[i]}" title="Z${i + 1} · ${hatSzo(i)} · ${ezOraPerc(x)} (${pct[i]}%)"></i>` : '').join('')}</div>
        <div class="ez-zona-jel">${a.zon.map((x, i) => `<span title="${hatSzo(i)}"><i style="background:${EZ_ZONA_SZIN[i]}"></i>Z${i + 1} <b>${pct[i]}%</b></span>`).join('')}</div></div>`;
}
function ezKmHtml(a){
    const km = Array.isArray(a.kmSec) ? a.kmSec : [];
    if(!EZ_TEMPO_TIP.includes(a.tip) || km.length < 2) return '';
    const mx = Math.max(...km), mn = Math.min(...km);
    return `<div class="ez-mezo-c ez-akt-al">Kilométerenként</div><div class="ez-kmek">${km.map((x, i) => `<div><span>${i + 1}.</span><i style="width:${Math.round(40 + 60 * (mx - x) / Math.max(1, mx - mn))}%"></i><b${x === mn ? ' class="leg"' : ''}>${ezOraPerc(x)}</b></div>`).join('')}</div>`;
}
const ezZonaFut = new Set();
let ezZonaHiba = '';
// Egyszer kérjük le aktivitásonként; az eredmény (akár üres is) az sv-évbe mentődik.
async function ezZonaLetolt(s, a){
    if(!a || a.zon !== undefined || ezZonaFut.has(a.id) || ezZonaHiba || !ezStravaKapcs() || typeof window.sfStravaHivas !== 'function') return;
    if(!a.pulz && !EZ_TEMPO_TIP.includes(a.tip)) return;
    ezZonaFut.add(a.id);
    try {
        const r = await window.sfStravaHivas('stravaZonak', { id: a.id });
        Object.assign(a, { zon: r.zon || null, zhat: r.zhat || null, kmSec: r.kmSec || null });
        ezMent('sv' + s.slice(0, 4));
        if(ezTab === 'ma') renderEdz();
    } catch(e){ ezZonaHiba = ezHibaSzoveg(e); if(ezTab === 'ma') renderEdz(); }
}

function ezAktModal(s, id){
    const x = ezAktKeres(s, id); if(!x) return;
    const futo = EZ_TEMPO_TIP.includes(x.tip), usz = x.tip === 'Swim', m = x.m || Math.round((x.km || 0) * 1000), sec = x.sec || (x.perc || 0) * 60;
    const adatok = [];
    const add = (cim, ertek) => { if(ertek) adatok.push([cim, ertek]); };
    add('Kezdés', `${EZ_NAP[ezNapIdx(s)]}, ${ezRovidD(s)}${x.ido ? ' ' + x.ido : ''}`);
    add('Táv', m ? (m >= 1000 ? ezKm(m / 1000) + ' km' : m + ' m') : '');
    add('Mozgásidő', sec ? ezOraPerc(sec) : '');
    add('Teljes idő', x.esec && x.esec !== x.sec ? ezOraPerc(x.esec) : '');
    if(m && sec) add(futo || usz ? 'Átlagtempó' : 'Átlagsebesség',
        futo ? ezOraPerc(sec / (m / 1000)) + ' /km' : usz ? ezOraPerc(sec / (m / 100)) + ' /100 m' : ezKm(m / sec * 3.6) + ' km/h');
    add(futo ? 'Leggyorsabb tempó' : 'Max sebesség', x.mseb ? (futo ? ezOraPerc(1000 / x.mseb) + ' /km' : ezKm(x.mseb * 3.6) + ' km/h') : '');
    add('Szintemelkedés', x.emel ? x.emel + ' m' : '');
    add('Legmagasabb pont', x.magas ? x.magas + ' m' : '');
    add('Átlagpulzus', x.pulz ? x.pulz + ' ütés/perc' : '');
    add('Max pulzus', x.mpulz ? x.mpulz + ' ütés/perc' : '');
    add('Kadencia', x.kad ? Math.round(futo ? x.kad * 2 : x.kad) + (futo ? ' lépés/perc' : ' ford./perc') : '');
    add('Átlagteljesítmény', x.watt ? x.watt + ' W' + (x.wattMert ? '' : ' (becsült)') : '');
    add('Max teljesítmény', x.mwatt ? x.mwatt + ' W' : '');
    add('Energia', x.kj ? x.kj + ' kJ' : '');
    add('Kalória', x.kcal ? x.kcal + ' kcal' : '');
    add('Eszköz', x.eszk || '');
    add('Relative Effort', x.szenv ? String(x.szenv) : '');
    add('Hőmérséklet', x.homers ? x.homers + ' °C' : '');
    add('Egyéni csúcs (PR)', x.pr ? String(x.pr) : '');
    add('Eredmények', x.eredm ? String(x.eredm) : '');
    add('Kudos', x.kudos ? String(x.kudos) : '');
    add('Hozzászólás', x.komm ? String(x.komm) : '');
    add('Fotó', x.foto ? String(x.foto) : '');
    const EDZES = { 1:'Verseny', 2:'Hosszú futás', 3:'Edzés', 11:'Verseny', 12:'Edzés' };
    const cimkek = [x.edzes && EDZES[x.edzes], x.belteri && 'Beltéri / edzőgépen', x.ingazas && 'Ingázás', x.kezi && 'Kézzel rögzített', x.privat && 'Privát'].filter(Boolean);
    // Melyik tervezett edzést igazolta?
    const sv = ezSvNap(s);
    let igazol = null;
    if(sv) for(const e of ezNapLista(s)){ const p = sv.par.get(e.id); if(p && p.akt.some(a => a.id === x.id)){ igazol = [e, p]; break; } }
    const be = x.be ? EZ_BE.filter(([k]) => x.be[k]).map(([k, c]) => [c, ezOraPerc(x.be[k])]) : [];
    const tolt = !x.rsz && ezStravaKapcs() && typeof window.sfStravaHivas === 'function' && !ezAktToltes.has(x.id);
    const ov = ezModal(esc(x.n), `
        <div class="ez-akt-fej">${ezIk(ezTipSport(x.tip), 'nagy')}<div><b>${esc(ezTipNev(x.tip))}</b>
            <div class="ez-akt-cimkek">${cimkek.map(c => `<span class="ez-pill ez-st-terv">${esc(c)}</span>`).join('')}
                ${igazol ? `<span class="ez-pill ez-st-ok">Igazolta: ${esc(igazol[0].n)} · ${Math.round(igazol[1].arany * 100)}%</span>` : `<span class="ez-pill ez-st-extra">Terven felüli</span>`}</div></div></div>
        <div class="ez-akt-racs">${adatok.map(([c, v]) => `<div><span>${esc(c)}</span><b>${esc(v)}</b></div>`).join('')}</div>
        ${Array.isArray(x.zon) && x.zon.some(Boolean) ? `<div class="ez-mezo-c ez-akt-al">Pulzuszónák</div>${ezZonaHtml(x)}` : ''}
        ${ezKmHtml(x)}
        ${be.length ? `<div class="ez-mezo-c ez-akt-al">Legjobb részidők ezen az edzésen</div><div class="ez-akt-racs">${be.map(([c, v]) => `<div><span>${esc(c)}</span><b>${esc(v)}</b></div>`).join('')}</div>` : ''}
        ${x.desc ? `<p class="ez-akt-desc">${esc(x.desc)}</p>` : ''}
        ${x.sec ? '' : '<p class="ez-megj">A részletes adatok (tempó, pulzus, szintemelkedés…) a következő szinkronnál töltődnek le.</p>'}
        ${tolt ? '<p class="ez-megj">A legjobb részidők, a kalória és a leírás betöltése a Stravából…</p>' : ''}`,
        `<a class="ez-sv-gomb" href="https://www.strava.com/activities/${encodeURIComponent(x.id)}" target="_blank" rel="noopener">Megnézem a Stravában ↗</a>
         <span class="ez-hely"></span><button type="button" class="btn" data-ezx>Bezárás</button>`);
    // Zónák és km-idők: ha még nincs meg, lekérjük, és újranyitjuk az adatlapot.
    if(x.zon === undefined && !tolt){
        ezZonaLetolt(s, x).then(() => { if(document.body.contains(ov) && x.zon !== undefined && (x.zon || x.kmSec)){ ov.remove(); ezAktModal(s, id); } });
    }
    // A részletek (legjobb idők, kalória, leírás) külön Strava-kérés – az első megnyitáskor lekérjük.
    if(tolt){
        ezAktToltes.add(x.id);
        ezReszletLetolt([[s, x]]).then(() => { if(document.body.contains(ov)){ ov.remove(); ezAktModal(s, id); } })
            .catch(e => { const p = [...ov.querySelectorAll('.ez-megj')].pop(); if(p) p.textContent = 'A részletek most nem tölthetők le: ' + ezHibaSzoveg(e); });
    }
}

// ---- ablakok ----
function ezModal(cim, body, foot, onZar){
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal ez-modal" style="max-width:640px;">
        <div class="modal-head"><h3>${cim}</h3><button type="button" class="modal-x" data-ezx aria-label="Bezárás">&times;</button></div>
        <div class="modal-body">${body}</div><div class="modal-foot">${foot}</div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('[data-ezx]')){ ov.remove(); if(onZar) onZar(); } });
    return ov;
}
const ezMezo = (cim, id, ertek, extra) => `<label class="ez-mezo"><span>${cim}</span><input id="${id}" value="${esc(ertek ?? '')}" autocomplete="off"${extra || ''}></label>`;
// Választó: két forrás (saját sablonok, Edzéstár), sportág-szűrő, csoportokba rendezve.
let ezValFul = store.load('sf_ez_valful', ''), ezValSport = '';
function ezValasztoHtml(aktId){
    const sab = ezAdat.torzs.sablonok;
    const ful = ezValFul === 'tar' || (!ezValFul && !sab.length) ? 'tar' : 'sajat';
    const forras = ful === 'tar' ? EZ_TAR_LISTA : sab;
    const sportok = Object.keys(EZ_SPORT).filter(k => forras.some(x => x.sport === k));
    if(ezValSport && !sportok.includes(ezValSport)) ezValSport = '';
    const l = forras.filter(x => !ezValSport || x.sport === ezValSport);
    const csop = ful === 'tar' ? EZ_TAR.map(g => [g.cs, l.filter(x => x.cs === g.cs)]) : Object.keys(EZ_SPORT).map(k => [ezSp(k)[0], l.filter(x => x.sport === k)]);
    const gomb = x => `<button type="button" class="ez-vs${aktId === x.id ? ' on' : ''}" data-ezvs="${esc(x.id)}" data-ezvsforras="${ful}">${ezIk(x.sport, '', x.n)}<span><b>${esc(x.n)}</b><em>${esc(ezCel(x))}</em></span>${ful === 'tar' && ezTarBenne(x) ? '<i class="ez-vs-van" title="A sablonjaid között">✓</i>' : ''}</button>`;
    return `<div class="ez-val-fej"><div class="ez-val-ful" role="tablist">${[['sajat', 'Saját sablonok', sab.length], ['tar', 'Edzéstár', EZ_TAR_LISTA.length]].map(([k, n, db]) =>
            `<button type="button" role="tab" data-ezvalful="${k}" class="${ful === k ? 'on' : ''}" aria-selected="${ful === k}">${n} <span>${db}</span></button>`).join('')}</div>
        <div class="ez-sp-chipek ez-val-sp">${['', ...sportok].map(k => `<button type="button" class="ez-sp-chip${ezValSport === k ? ' on' : ''}" data-ezvalsport="${k}"${k ? ` style="--sc:${ezSpSzin(k)}"` : ''}><i></i>${k ? esc(ezSp(k)[0]) : 'Mind'}</button>`).join('')}</div></div>
        <div class="ez-val-lista">${csop.filter(([, x]) => x.length).map(([n, x]) => `<div class="ez-val-cs"><b>${esc(n)}</b><span>${x.length}</span></div><div class="ez-valaszto">${x.map(gomb).join('')}</div>`).join('')
            || '<p class="ez-megj">Ebben a sportágban nincs edzés.</p>'}</div>`;
}
const ezValaszto = (sab, aktId) => `<div id="ezValHely">${ezValasztoHtml(aktId)}</div>`;

function ezUjModal(datum, sid){
    const sab = ezAdat.torzs.sablonok;
    let val = sab.find(x => x.id === sid) || null;
    const ov = ezModal('Edzés hozzáadása', `
        <div class="ez-mezok3"><label class="ez-mezo"><span>Nap</span><input type="date" id="ezuD" value="${esc(datum)}"></label>
            <label class="ez-mezo"><span>Időpont</span><input type="time" id="ezuT" value="${esc((val && val.ido) || '')}"></label>
            <label class="ez-mezo"><span>Ismétlés</span><select id="ezuI"><option value="1">Csak ezen a napon</option>${[2,4,6,8,12].map(n => `<option value="${n}">Hetente, ${n} héten át</option>`).join('')}</select></label></div>
        <div class="ez-mezo-c">Előre definiált edzések</div>
        ${ezValaszto(sab, val && val.id)}
        <div class="ez-mezok3">${ezMezo('Időtartam (perc)', 'ezuP', '', ' inputmode="numeric"')}${ezMezo('Táv (km)', 'ezuK', '', ' inputmode="decimal"')}${ezMezo('Cél / intenzitás', 'ezuC', '', ' maxlength="80"')}</div>
        <div class="ez-uz" id="ezuUz"></div>`,
        `<button type="button" class="btn" data-ezx>Mégse</button><button type="button" class="btn primary ez-gb-kek" id="ezuMent">Hozzáadás</button>`);
    const tolt = () => {
        ov.querySelector('#ezuP').value = val && val.perc ? val.perc : '';
        ov.querySelector('#ezuK').value = val && val.km ? ezKm(val.km) : '';
        ov.querySelector('#ezuC').value = val && val.cel ? val.cel : '';
        if(val && val.ido) ov.querySelector('#ezuT').value = val.ido;
    };
    tolt();
    const valRajz = () => { const h = ov.querySelector('#ezValHely'); if(h) h.innerHTML = ezValasztoHtml(val && val.id); };
    ov.addEventListener('click', async e => {
        const vf = e.target.closest('[data-ezvalful]'); if(vf){ ezValFul = vf.dataset.ezvalful; store.save('sf_ez_valful', ezValFul); valRajz(); return; }
        const vsp = e.target.closest('[data-ezvalsport]'); if(vsp){ ezValSport = vsp.dataset.ezvalsport; valRajz(); return; }
        const b = e.target.closest('[data-ezvs]');
        if(b){ val = (b.dataset.ezvsforras === 'tar' ? EZ_TAR_LISTA : ezAdat.torzs.sablonok).find(x => x.id === b.dataset.ezvs) || null; ov.querySelectorAll('[data-ezvs]').forEach(x => x.classList.toggle('on', x === b)); tolt(); return; }
        if(!e.target.closest('#ezuMent')) return;
        const uz = ov.querySelector('#ezuUz');
        const d0 = ov.querySelector('#ezuD').value;
        if(!val){ uz.textContent = 'Válassz egy edzést a listából.'; return; }
        if(!/^\d{4}-\d{2}-\d{2}$/.test(d0)){ uz.textContent = 'Adj meg egy napot.'; return; }
        // az Edzéstárból választott edzés a sablonjaid közé kerül
        if(EZ_TAR_LISTA.includes(val)) val = ezTarSablonba(val);
        const fel = { perc: ezSzam(ov.querySelector('#ezuP').value), km: ezSzam(ov.querySelector('#ezuK').value), cel: ov.querySelector('#ezuC').value.trim(), ido: ezIdoOk(ov.querySelector('#ezuT').value) };
        const napok = Array.from({ length: +ov.querySelector('#ezuI').value || 1 }, (_, i) => ezPlusz(d0, 7 * i));
        await ezEvekBetolt(...napok);
        for(const s of napok) ezNapSet(s, [...ezNapLista(s), ezTetelSablonbol(val, fel)]);
        new Set(napok.map(s => s.slice(0, 4))).forEach(ezMent);
        ov.remove(); renderEdz();
    });
}

async function ezTetelModal(s, id){
    await ezEvekBetolt(s);
    const e = ezNapLista(s).find(x => x.id === id); if(!e) return;
    let st = ['ok','resz','ki'].includes(e.st) ? e.st : 'terv';
    // Fülekre bontott ablak: felül állandó fejléc + állapot, alatta Terv · Eredmény · Szettek – mindig csak egy rész látszik
    const pih = e.sport === 'pih', ST_N = { terv: 'Tervezett', ok: 'Teljesítve', resz: 'Részben', ki: 'Kihagyva' };
    const alcim = () => [`${EZ_NAP[ezNapIdx(s)]}, ${ezRovidD(s)}`, e.ido, e.perc ? ezIdoR(e.perc) : ''].filter(Boolean).join(' · ');
    const fej = `<span class="ezt-fej">${ezStIk(e.sport, 'kicsi', e.n)}<span><b>${esc(e.n)}</b><em>${esc(alcim())}</em></span></span>`;
    const er = ezEr(e, s), stravaHtml = er.src === 'strava' && er.akt.length ? `<div class="ez-mezo-c">${ezSvJel(er.akt)} Strava-aktivitás${er.akt.length > 1 ? 'ok' : ''}${e.st === 'ki' ? ' (a „kihagyva” jelölés felülírja)' : ''}</div>
            <div class="ez-akt-lista">${er.akt.map(x => `<button type="button" class="ez-kov" data-ezakt="${s}|${esc(x.id)}">${ezIk(ezTipSport(x.tip), '', x.n)}<span><b>${esc(x.n)}</b><em>${esc(ezAktSzoveg(x))}${x.ido ? ' · ' + esc(x.ido) : ''}</em></span><em class="ez-akt-tov">Részletek ›</em></button>`).join('')}</div>` : '';
    const fulek = pih ? [['terv', 'Terv']] : [['terv', 'Terv'], ['ered', 'Eredmény'], ['szet', 'Szettek']];
    let ful = !pih && st !== 'terv' ? 'ered' : 'terv';
    const ov = ezModal(fej, `
        ${pih ? '' : `<div class="ezt-all"><span class="ezt-pill" data-eztpill="${st}"><i></i>${ST_N[st]}</span></div>`}
        ${fulek.length > 1 ? `<div class="ezt-fulek" role="tablist">${fulek.map(([k, n]) => `<button type="button" role="tab" data-eztful="${k}" class="${k === ful ? 'on' : ''}">${n}</button>`).join('')}</div>` : ''}
        <div class="ezt-resz" data-eztresz="terv"${ful === 'terv' ? '' : ' hidden'}>
            <div class="ez-mezok3">${ezMezo('Név', 'eztN', e.n, ' maxlength="60"')}<label class="ez-mezo"><span>Nap</span><input type="date" id="eztD" value="${esc(s)}"></label>
                <label class="ez-mezo"><span>Időpont</span><input type="time" id="eztI" value="${esc(e.ido || '')}"></label></div>
            <div class="ez-mezok3">${ezMezo('Időtartam (perc)', 'eztP', e.perc || '', ' inputmode="numeric"')}${ezMezo('Táv (km)', 'eztK', e.km ? ezKm(e.km) : '', ' inputmode="decimal"')}${ezMezo('Cél / intenzitás', 'eztC', e.cel || '', ' maxlength="80"')}</div>
            ${ezMezo('Megjegyzés', 'eztM', e.megj || '', ' maxlength="140"')}
            ${e.leiras ? `<div class="ez-mezo-c">Lépések</div><ol class="ez-lepesek sotet">${String(e.leiras).split('\n').filter(Boolean).map(l => `<li>${esc(l)}</li>`).join('')}</ol>` : ''}</div>
        ${pih ? '' : `<div class="ezt-resz" data-eztresz="ered"${ful === 'ered' ? '' : ' hidden'}>
            <div class="pz-seg2 ez-st-seg">${Object.entries(ST_N).map(([k, n]) => `<button type="button" data-ezst="${k}"${st === k ? ' class="on"' : ''}>${n}</button>`).join('')}</div>
            <div class="ez-mezok2" id="eztTeny"${st === 'ok' || st === 'resz' ? '' : ' hidden'}>${ezMezo('Tényleges idő (perc)', 'eztTP', e.tp || '', ' inputmode="numeric"')}${ezMezo('Tényleges táv (km)', 'eztTK', e.tk ? ezKm(e.tk) : '', ' inputmode="decimal"')}</div>
            ${stravaHtml || (st === 'terv' ? '<p class="ez-megj">Ha megcsináltad, jelöld „Teljesítve”-nek – a Strava-aktivitás magától is párosul.</p>' : '')}</div>
        <div class="ezt-resz" data-eztresz="szet" hidden>
            ${e.naplo && e.naplo.length ? `<div class="ez-naplo-ossz">${e.naplo.map(g => `<div><b>${esc(g.n)}</b><span>${esc(ezKeszSz(g).length ? ezSzettekRovid(g.tip, ezKeszSz(g)) : 'még nincs kész szett')}</span></div>`).join('')}</div>`
                : e.gyak && e.gyak.length ? `<p class="ez-megj ez-naplo-terv">Terv: ${esc(e.gyak.map(ezGyakTervSz).filter(Boolean).join(' · '))}</p>` : '<p class="ez-megj">Ehhez az edzéshez még nincs szettnapló.</p>'}
            <button type="button" class="btn ez-rog-gomb" id="eztRog">${e.naplo && e.naplo.length ? 'Szettek szerkesztése' : 'Szettek rögzítése'}</button></div>`}`,
        `<button type="button" class="btn ez-torol" id="eztDel">Törlés</button><span class="ez-hely"></span>
         <button type="button" class="btn" data-ezx>Mégse</button><button type="button" class="btn primary ez-gb-kek" id="eztMent">Mentés</button>`);
    ov.querySelector('.modal').classList.add('ezt-modal');
    ov.addEventListener('click', ev => { const f = ev.target.closest('[data-eztful]'); if(!f) return;
        ful = f.dataset.eztful; ov.querySelectorAll('[data-eztful]').forEach(x => x.classList.toggle('on', x === f));
        ov.querySelectorAll('[data-eztresz]').forEach(x => { x.hidden = x.dataset.eztresz !== ful; }); });
    ov.addEventListener('click', async ev => {
        const ak = ev.target.closest('[data-ezakt]');
        if(ak){ const [d, i] = ak.dataset.ezakt.split('|'); ezAktModal(d, i); return; }
        if(ev.target.closest('#eztRog')){ ov.remove(); ezRogzito(s, id); return; }
        const sb = ev.target.closest('[data-ezst]');
        if(sb){
            st = sb.dataset.ezst;
            ov.querySelectorAll('[data-ezst]').forEach(x => x.classList.toggle('on', x === sb));
            const t = ov.querySelector('#eztTeny'); if(t) t.hidden = !(st === 'ok' || st === 'resz');
            const pl = ov.querySelector('[data-eztpill]'); if(pl){ pl.dataset.eztpill = st; pl.lastChild.textContent = { terv: 'Tervezett', ok: 'Teljesítve', resz: 'Részben', ki: 'Kihagyva' }[st]; }
            return;
        }
        if(ev.target.closest('#eztDel')){
            if(!confirm(`Törlöd a(z) „${e.n}” edzést erről a napról?`)) return;
            ezNapSet(s, ezNapLista(s).filter(x => x.id !== id)); ezMent(s.slice(0, 4));
            ov.remove(); renderEdz(); return;
        }
        if(!ev.target.closest('#eztMent')) return;
        const uj = ov.querySelector('#eztD').value;
        if(!/^\d{4}-\d{2}-\d{2}$/.test(uj)) return;
        const kesz = st === 'ok' || st === 'resz';
        const v = id => { const x = ov.querySelector('#' + id); return x ? x.value : ''; };
        const t = ezTiszta({ ...e, n: v('eztN').trim() || e.n, perc: ezSzam(v('eztP')) || undefined, km: ezSzam(v('eztK')) || undefined,
            cel: v('eztC').trim() || undefined, st, tp: kesz ? ezSzam(v('eztTP')) : undefined, tk: kesz ? ezSzam(v('eztTK')) : undefined,
            megj: v('eztM').trim() || undefined, ido: ezIdoOk(v('eztI')) || undefined });
        await ezEvekBetolt(uj);
        if(uj === s) ezNapSet(s, ezNapLista(s).map(x => x.id === id ? t : x));
        else { ezNapSet(s, ezNapLista(s).filter(x => x.id !== id)); ezNapSet(uj, [...ezNapLista(uj), t]); ezMent(uj.slice(0, 4)); }
        ezMent(s.slice(0, 4));
        ov.remove(); renderEdz();
    });
}

function ezSablonModal(sid){
    const lista = ezAdat.torzs.sablonok, s = lista.find(x => x.id === sid) || null;
    const ov = ezModal(s ? 'Sablon szerkesztése' : 'Új sablon', `
        <div class="ez-mezok2">${ezMezo('Név', 'ezsN', s ? s.n : '', ' maxlength="60" placeholder="pl. Könnyű futás"')}
            <label class="ez-mezo"><span>Sportág</span><select id="ezsS">${Object.entries(EZ_SPORT).map(([k, x]) => `<option value="${k}"${(s ? s.sport : 'fut') === k ? ' selected' : ''}>${x[0]}</option>`).join('')}</select></label></div>
        <div class="ez-mezok3">${ezMezo('Időtartam (perc)', 'ezsP', s && s.perc ? s.perc : '', ' inputmode="numeric"')}${ezMezo('Táv (km)', 'ezsK', s && s.km ? ezKm(s.km) : '', ' inputmode="decimal"')}${ezMezo('Cél / intenzitás', 'ezsC', s ? s.cel || '' : '', ' maxlength="80"')}</div>
        <label class="ez-mezo ez-mezo-fel"><span>Szokásos időpont <i>nem kötelező – betervezéskor ez lesz az edzés ideje</i></span><input type="time" id="ezsT" value="${esc(s ? s.ido || '' : '')}"></label>
        <div class="ez-mezo-c">Gyakorlatok a szettnaplóhoz (nem kötelező)</div>
        <div id="ezsGy"></div>
        <label class="ez-mezo"><span>Lépések (soronként egy, nem kötelező)</span><textarea id="ezsL" rows="3" maxlength="600">${esc(s ? s.leiras || '' : '')}</textarea></label>
</div>`,
        `${s ? '<button type="button" class="btn ez-torol" id="ezsDel">Törlés</button>' : ''}<span class="ez-hely"></span>
         <button type="button" class="btn" data-ezx>Mégse</button><button type="button" class="btn primary ez-gb-kek" id="ezsMent">Mentés</button>`);
    let gy = ((s && s.gyak) || []).map(x => ({ ...x }));
    const gyRajz = () => {
        const lib = ezGyakLista();
        const mezo = (i, f, v, egys, mod) => `<label><input data-sgi="${i}" data-sgf="${f}" value="${esc(v ? (f === 'kg' ? ezKg(v) : v) : '')}" inputmode="${mod || 'numeric'}" aria-label="${egys}"><span>${egys}</span></label>`;
        const ismV = g => g.ism ? (g.ism2 ? `${g.ism}-${g.ism2}` : g.ism) : '';
        ov.querySelector('#ezsGy').innerHTML = `<div class="ez-sg">${gy.map((g, i) => { const t = (ezGyak(g.gid) || {}).tip || 'sulyism'; return `<div class="ez-sg-sor">
            <select data-sgi="${i}" data-sgf="gid" aria-label="Gyakorlat">${ezGyakOpciok(lib, g.gid)}</select>
            ${mezo(i, 'sz', g.sz, 'szett')}${t === 'ido' ? mezo(i, 'mp', g.mp, 'mp') : t === 'tavido' ? mezo(i, 'm', g.m, 'm') : mezo(i, 'ism', ismV(g), 'ism.', 'text')}
            ${t === 'sulyism' ? mezo(i, 'kg', g.kg, 'kg', 'decimal') : '<span></span>'}
            <button type="button" class="ez-sg-x" data-sgdel="${i}" aria-label="Gyakorlat kivétele">×</button>
            <input class="ez-sg-megj" data-sgi="${i}" data-sgf="megj" value="${esc(g.megj || '')}" maxlength="90" placeholder="Megjegyzés (pl. bukásig, szuperszett…)" aria-label="Megjegyzés"></div>`; }).join('')}
            ${lib.length ? '<button type="button" class="ez-t-plusz" data-sguj>+ gyakorlat</button>' : '<span class="ez-megj">Előbb vegyél fel gyakorlatot a Sablonok fül alján.</span>'}</div>`;
    };
    gyRajz();
    ov.addEventListener('input', e => {
        const i = e.target.dataset.sgi, f = e.target.dataset.sgf; if(i === undefined || f === 'gid') return;
        if(f === 'megj'){ gy[i].megj = e.target.value.trim(); return; }
        if(f === 'ism'){ [gy[i].ism, gy[i].ism2] = ezIsmBe(e.target.value); return; }
        gy[i][f] = f === 'kg' ? ezSzam(e.target.value) : Math.round(ezSzam(e.target.value));
    });
    ov.addEventListener('change', e => { if(e.target.dataset.sgf === 'gid'){ gy[e.target.dataset.sgi].gid = e.target.value; gyRajz(); } });
    ov.addEventListener('click', e => {
        if(e.target.closest('[data-sguj]')){ const g0 = ezGyakLista().find(x => !gy.some(g => g.gid === x.id)) || ezGyakLista()[0]; gy.push({ gid: g0.id, sz: 3, ...(g0.tip === 'ido' ? { mp: 30 } : g0.tip === 'tavido' ? { m: 500 } : { ism: 10 }) }); gyRajz(); return; }
        const gd = e.target.closest('[data-sgdel]');
        if(gd){ gy.splice(+gd.dataset.sgdel, 1); gyRajz(); return; }
        if(e.target.closest('#ezsDel')){
            if(!confirm(`Törlöd a(z) „${s.n}” sablont? A már betervezett edzések megmaradnak.`)) return;
            ezAdat.torzs.sablonok = lista.filter(x => x !== s); ezMent('torzs'); ov.remove(); renderEdz(); return;
        }
        if(!e.target.closest('#ezsMent')) return;
        const n = ov.querySelector('#ezsN').value.trim();
        if(!n){ ov.querySelector('#ezsUz').textContent = 'Adj nevet a sablonnak.'; return; }
        const uj = ezTiszta({ id: s ? s.id : 's' + ezUjId(), prog: s ? s.prog : '', n, sport: ov.querySelector('#ezsS').value,
            perc: ezSzam(ov.querySelector('#ezsP').value), km: ezSzam(ov.querySelector('#ezsK').value),
            cel: ov.querySelector('#ezsC').value.trim(), leiras: ov.querySelector('#ezsL').value.trim(), ido: ezIdoOk(ov.querySelector('#ezsT').value) || undefined,
            gyak: gy.filter(g => ezGyak(g.gid)).map(g => { const t = ezGyak(g.gid).tip; return ezTiszta({ gid: g.gid, sz: g.sz || 1,
                ism: t === 'sulyism' || t === 'ism' ? g.ism : 0, ism2: t === 'sulyism' || t === 'ism' ? g.ism2 : 0, kg: t === 'sulyism' ? g.kg : 0,
                mp: t === 'ido' ? g.mp : 0, m: t === 'tavido' ? g.m : 0, megj: g.megj }); }) });
        if(!uj.gyak.length) delete uj.gyak;
        ezAdat.torzs.sablonok = s ? lista.map(x => x === s ? uj : x) : [...lista, uj];
        ezMent('torzs'); ov.remove(); renderEdz();
    });
}

// Heti terv: napokra sablont teszel, vagy átmásolod az előző hét tervét.
async function ezHetModal(){
    const het = ezHet7(ezHet), elozo = ezHet7(ezPlusz(ezHet, -7));
    await ezEvekBetolt(...het, ...elozo);
    const sab = ezAdat.torzs.sablonok;
    const opciok = `<option value="">+ edzés…</option>${ezSabCsopok(sab).map(([, n, l]) => `<optgroup label="${esc(n)}">${l.map(s =>
        `<option value="${esc(s.id)}">${esc(s.n)}</option>`).join('')}</optgroup>`).join('')}${EZ_TAR.map(g => `<optgroup label="Edzéstár · ${esc(g.cs)}">${g.l.map(([n]) =>
        `<option value="tar:${esc(ezTarSlug(n))}">${esc(n)}</option>`).join('')}</optgroup>`).join('')}`;
    const ov = ezModal(`Heti terv · ${ezHetCim(ezHet)}`, '<div id="ezHm"></div>',
        `<button type="button" class="btn" id="ezHmMasol">Előző hét másolása</button><button type="button" class="btn" id="ezHmAuto">Automatikus…</button><span class="ez-hely"></span><button type="button" class="btn primary ez-gb-kek" data-ezx>Kész</button>`,
        renderEdz);
    const rajz = () => {
        ov.querySelector('#ezHm').innerHTML = het.map((s, i) => `<div class="ez-hm-sor"><span class="ez-t-nap"><b>${EZ_NAP[i]}</b><em>${ezRovidD(s)}</em></span>
            <div class="ez-hm-l">${ezIdoRend(ezNapLista(s)).map(e => `<span class="ez-hm-c">${ezIk(e.sport, '', e.n)}${e.ido ? `<em class="ezw-ido">${esc(e.ido)}</em>` : ''}${esc(e.n)}<button type="button" data-ezhmdel="${s}|${esc(e.id)}" aria-label="${esc(e.n)} törlése">×</button></span>`).join('')}
                <select data-ezhmadd="${s}" aria-label="Edzés hozzáadása: ${EZ_NAP[i]}">${opciok}</select></div></div>`).join('');
    };
    const mentHet = () => new Set([...het, ...elozo].map(s => s.slice(0, 4))).forEach(ezMent);
    rajz();
    ov.addEventListener('change', e => {
        const s = e.target.dataset.ezhmadd; if(!s || !e.target.value) return;
        const v = e.target.value, t = v.startsWith('tar:') ? EZ_TAR_LISTA.find(y => y.id === v.slice(4)) : null;
        const x = t ? ezTarSablonba(t) : ezAdat.torzs.sablonok.find(y => y.id === v); if(!x) return;
        ezNapSet(s, [...ezNapLista(s), ezTetelSablonbol(x)]); mentHet(); rajz();
    });
    ov.addEventListener('click', e => {
        const d = e.target.closest('[data-ezhmdel]');
        if(d){ const [s, id] = d.dataset.ezhmdel.split('|'); ezNapSet(s, ezNapLista(s).filter(x => x.id !== id)); mentHet(); rajz(); return; }
        if(e.target.closest('#ezHmAuto')){ ov.remove(); ezAutoModal(); return; }
        if(e.target.closest('#ezHmMasol')){
            if(!elozo.some(s => ezNapLista(s).length)){ alert('Az előző héten nincs tervezett edzés.'); return; }
            if(het.some(s => ezNapLista(s).length) && !confirm('Ezen a héten már van tervezett edzés. Hozzáadjam mellé az előző hét edzéseit?')) return;
            het.forEach((s, i) => ezNapSet(s, [...ezNapLista(s), ...ezNapLista(elozo[i]).map(x => ezTiszta({ ...x, id: ezUjId(), st: 'terv', tp: undefined, tk: undefined, megj: undefined, naplo: undefined, kezd: undefined, vege: undefined }))]));
            mentHet(); rajz();
        }
    });
}

// ===== Automatikus edzésterv =====
// Beállítás a törzsben: torzs.auto = { db, sab: [sablon-id…], ido: 'HH:MM', idoj, naptar },
// torzs.hely = { lat, lon, nev } (alapból Budapest).
// 1) Terhelés: az előző hét teljesítése dönt – legalább 85% → +8%, 60–84% → marad,
//    60% alatt → −15%. A perc/km az előző két hét azonos edzéséből indul (ha volt),
//    különben a sablonból. Négy hétre: utána hetente +5%, a 4. hét könnyített (−20%).
// 2) Napok: ahol még nincs edzés, nem múlt el, és a naptárban van elég hosszú szabad
//    sáv 6:00 és 21:30 között (a kívánt időponthoz legközelebb, 15 perc ráhagyással);
//    a kiválasztott napok lehetőleg nem egymás utániak.
// 3) Elosztás: a szabadtéri edzés (futás, bringa…) a jó idős napra, a teremedzés az
//    esősre; a hosszú edzés hétvégére; két kemény edzés nem kerül egymás utáni napra.
const EZ_AUTO_KINT = new Set(['fut', 'bri', 'tri', 'dua', 'egy']);
const EZ_AUTO_SKALAZ = new Set(['fut', 'bri', 'usz', 'tri', 'dua', 'egy', 'hyr']);
const ezAutoKemeny = e => /interv|tempó|küszöb|vo2|sweet|hiit|tabata|piramis|domb|fartlek|verseny|5 × 5|sprint/i.test(`${e.n} ${e.cel || ''}`);
const ezAutoHosszu = e => (e.km || 0) >= 12 || (e.perc || 0) >= 90 || /hosszú/i.test(e.n || '');
const ezPercIdo = p => `${String(Math.floor(p / 60)).padStart(2, '0')}:${String(p % 60).padStart(2, '0')}`;
const ezIdoPercbe = v => { const m = String(v || '').match(/^(\d{1,2}):(\d{2})$/); return m ? +m[1] * 60 + +m[2] : 18 * 60; };
const EZ_HELY_ALAP = { lat: 47.4979, lon: 19.0402, nev: 'Budapest' };
const ezHely = () => (ezAdat.torzs && ezAdat.torzs.hely) || EZ_HELY_ALAP;
let ezIdojTar = { kulcs: '', ido: 0, adat: null };
// Napi előrejelzés 16 napra (Open-Meteo – ingyenes, kulcs nélkül): nap → { kod, max, min, eso (%), mm, szel }
async function ezIdojaras(){
    const h = ezHely(), kulcs = `${h.lat},${h.lon}`;
    if(ezIdojTar.kulcs === kulcs && Date.now() - ezIdojTar.ido < 3600000) return ezIdojTar.adat;
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${h.lat}&longitude=${h.lon}`
        + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max&timezone=Europe%2FBudapest&forecast_days=16');
    if(!r.ok) throw new Error('Az időjárás nem tölthető be (' + r.status + ').');
    const d = (await r.json()).daily || {}, ki = {};
    (d.time || []).forEach((s, i) => ki[s] = { kod: d.weather_code[i] ?? 0, max: d.temperature_2m_max[i], min: d.temperature_2m_min[i],
        eso: d.precipitation_probability_max[i] ?? 0, mm: d.precipitation_sum[i] ?? 0, szel: d.wind_speed_10m_max[i] ?? 0 });
    ezIdojTar = { kulcs, ido: Date.now(), adat: ki };
    return ki;
}
const ezIdojRossz = w => !!w && (w.eso >= 60 || w.mm >= 3 || w.kod >= 95 || (w.kod >= 71 && w.kod <= 77) || w.max <= -2 || w.max >= 33 || w.szel >= 45);
const ezIdojJo = w => !!w && w.eso < 30 && w.mm < 1 && w.kod <= 3 && w.max >= 5 && w.max <= 28;
const EZ_IDOJ_IK = {
    nap: 'M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
    felho: 'M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9z',
    eso: 'M17.5 15H9a6 6 0 1 1 5.7-8h2.8a4 4 0 0 1 0 8zM8 19l-1 2M12 19l-1 2M16 19l-1 2',
    ho: 'M17.5 15H9a6 6 0 1 1 5.7-8h2.8a4 4 0 0 1 0 8zM8 19h.01M12 21h.01M16 19h.01',
    vihar: 'M17.5 15H9a6 6 0 1 1 5.7-8h2.8a4 4 0 0 1 0 8zM13 15l-2 4h3l-2 4',
};
function ezIdojLeiras(w){
    const k = w.kod;
    return k === 0 ? ['nap', 'Derült'] : k <= 2 ? ['nap', 'Gyengén felhős'] : k === 3 ? ['felho', 'Borult'] : k <= 48 ? ['felho', 'Köd']
        : k <= 57 ? ['eso', 'Szitálás'] : k <= 67 ? ['eso', 'Eső'] : k <= 77 ? ['ho', 'Havazás'] : k <= 82 ? ['eso', 'Zápor'] : k <= 86 ? ['ho', 'Hózápor'] : ['vihar', 'Zivatar'];
}
function ezIdojHtml(w){
    if(!w) return '<span class="ez-au-idoj nincs">—</span>';
    const [ik, n] = ezIdojLeiras(w), cls = ezIdojRossz(w) ? ' rossz' : ezIdojJo(w) ? ' jo' : '';
    return `<span class="ez-au-idoj${cls}" title="${esc(n)} · ${Math.round(w.min)}–${Math.round(w.max)} °C · csapadék ${w.eso}%"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${EZ_IDOJ_IK[ik]}"/></svg>${Math.round(w.max)}°${w.eso >= 20 ? `<em>${w.eso}%</em>` : ''}</span>`;
}
// A legközelebbi szabad sáv a kívánt időponthoz (perc a nap elejétől), vagy null.
function ezSzabadSav(fogl, hossz, kivant, legkorabban){
    const f = fogl.filter(x => !x.egesz).map(x => [x.tol - 15, x.ig + 15]);
    let jo = null;
    for(let t = Math.max(6 * 60, legkorabban || 0); t + hossz <= 21 * 60 + 30; t += 15){
        if(f.some(([a, b]) => t < b && t + hossz > a)) continue;
        if(jo === null || Math.abs(t - kivant) < Math.abs(jo - kivant)) jo = t;
    }
    return jo;
}
// Az előző (lezárt) hét teljesítése.
function ezAutoForma(het){
    const ma = ezMa();
    let napok = ezHet7(ezPlusz(het, -7)).filter(s => s < ma);
    if(napok.length < 4) napok = ezHet7(ezPlusz(het, -14)).filter(s => s < ma);
    const st = ezStat(napok);
    if(!st.n) return { sz: 1, szoveg: 'Az előző héten nem volt tervezett edzés – a sablonok szerint indul.' };
    const arany = (st.ok + st.resz * 0.5) / st.n, sz = arany >= 0.85 ? 1.08 : arany >= 0.6 ? 1 : 0.85;
    return { sz, szoveg: `Az előző hét: ${st.ok + st.resz} / ${st.n} edzés (${Math.round(arany * 100)}%) – ${sz > 1 ? 'a terhelés 8%-kal nő' : sz < 1 ? 'könnyített hét (−15%)' : 'a terhelés marad'}.` };
}
function ezAutoKombok(n, k){
    const ki = [];
    for(let m = 0; m < (1 << n); m++){ let c = 0; for(let i = 0; i < n; i++) if(m & (1 << i)) c++; if(c === k) ki.push([...Array(n).keys()].filter(i => m & (1 << i))); }
    return ki;
}
function ezAutoPermek(l){
    if(l.length <= 1) return [l.slice()];
    return l.flatMap((x, i) => ezAutoPermek([...l.slice(0, i), ...l.slice(i + 1)]).map(p => [x, ...p]));
}
// o = { hetek, db, sab: [sablon], ido, idoj: {nap→w}|null, fogl: [{d,tol,ig,egesz,cim}]|null, rand }
function ezAutoGeneral(o){
    const ma = ezMa(), most = new Date(), mostPerc = most.getHours() * 60 + most.getMinutes();
    const kivant = ezIdoPercbe(o.ido), rnd = () => o.rand ? Math.random() * o.rand : 0;
    const uj = {};                                     // nap → a már generált edzés (a későbbi hetek ehhez igazodnak)
    const lista = s => [...ezNapLista(s), ...(uj[s] ? [uj[s]] : [])].filter(e => e.sport !== 'pih');
    const foglNap = s => (o.fogl || []).filter(x => x.d === s);
    const forma = ezAutoForma(o.hetek[0]);
    let szorzo = forma.sz;
    return o.hetek.map((het, hi) => {
        if(hi) szorzo = hi % 4 === 3 ? 0.8 : 1.05;
        const napok = ezHet7(het);
        const van = napok.reduce((n, s) => n + lista(s).length, 0);
        const kell = Math.max(0, o.db - van);
        // jelölt napok: üres, nem múlt el, és van szabad sáv egy átlagos (60 perces) edzésnek
        const jel = napok.map((s, i) => {
            if(s < ma || ezNapLista(s).length) return null;
            const f = foglNap(s), egesz = f.find(x => x.egesz);
            const t = ezSzabadSav(f, 75, kivant, s === ma ? mostPerc + 30 : 0);
            return t === null ? null : { s, i, t, egesz, w: o.idoj ? o.idoj[s] : null };
        }).filter(Boolean);
        const k = Math.min(kell, jel.length);
        // edzések: a legrégebben / legritkábban használt sablonok előre
        const hasznalat = new Map(o.sab.map(x => [x.id, 0]));
        for(let d = ezPlusz(het, -14); d < het; d = ezPlusz(d, 1)) lista(d).forEach(e => { if(hasznalat.has(e.sid)) hasznalat.set(e.sid, hasznalat.get(e.sid) + 1); });
        const sor = o.sab.slice().sort((a, b) => hasznalat.get(a.id) - hasznalat.get(b.id) || o.sab.indexOf(a) - o.sab.indexOf(b));
        const valaszt = sor.length ? Array.from({ length: k }, (_, i) => sor[i % sor.length]) : [];
        // A napokat és az elosztást EGYÜTT választjuk: minden napkombináció (legfeljebb 35)
        // minden sorrendjét (legfeljebb 5040 összesen) pontozzuk.
        const edzesNap = s => lista(s).length > 0, kemenyNap = s => lista(s).some(ezAutoKemeny);
        const permek = ezAutoPermek(valaszt);
        let legjobb = [], elos = [], lp = -1e9;
        for(const c of ezAutoKombok(jel.length, valaszt.length)){
            const nap = c.map(x => jel[x]), v = new Set(nap.map(n => n.s));
            let alap = 0;
            for(const n of nap){
                if(v.has(ezPlusz(n.s, 1)) || edzesNap(ezPlusz(n.s, 1))) alap -= 3;      // egymás utáni edzésnapok
                if(edzesNap(ezPlusz(n.s, -1))) alap -= 3;
                if(n.egesz) alap -= 2;                                                 // egész napos esemény
            }
            for(const p of permek){
                let pont = alap + rnd() * 3;
                p.forEach((sb, i) => {
                    const n = nap[i], w = n.w, elozo = p[nap.findIndex(x => x.s === ezPlusz(n.s, -1))];
                    if(EZ_AUTO_KINT.has(sb.sport)){ if(ezIdojRossz(w)) pont -= 6; else if(ezIdojJo(w)) pont += 1; }
                    else { if(ezIdojRossz(w)) pont += 1; else if(ezIdojJo(w)) pont -= 0.5; }
                    if(ezAutoHosszu(sb) && n.i >= 5) pont += 2;
                    if(ezAutoKemeny(sb) && ((elozo && ezAutoKemeny(elozo)) || kemenyNap(ezPlusz(n.s, -1)) || kemenyNap(ezPlusz(n.s, 1)))) pont -= 3;
                    if(elozo && elozo.sport === sb.sport && sb.sport === 'ero') pont -= 1;
                });
                if(pont > lp){ lp = pont; legjobb = nap; elos = p; }
            }
        }
        const sorok = napok.map(s => ({ s, w: o.idoj ? o.idoj[s] : null, fogl: foglNap(s), van: ezNapLista(s), mult: s < ma }));
        legjobb.forEach((n, i) => {
            const sb = elos[i]; if(!sb) return;
            // terhelés: az előző két hét azonos edzéséből (vagy a sablonból) × szorzó
            let alap = null;
            for(let d = ezPlusz(het, -1); d >= ezPlusz(het, -14) && !alap; d = ezPlusz(d, -1)) alap = lista(d).find(e => e.sid === sb.id) || null;
            const skal = EZ_AUTO_SKALAZ.has(sb.sport) && szorzo !== 1;
            const hatar = (v, t) => t ? Math.min(t * 1.5, Math.max(t * 0.6, v)) : v;
            const perc = (alap || sb).perc ? (skal ? Math.max(10, Math.round(hatar((alap || sb).perc * szorzo, sb.perc) / 5) * 5) : (alap || sb).perc) : undefined;
            const km = (alap || sb).km ? (skal ? Math.round(hatar((alap || sb).km * szorzo, sb.km) * 2) / 2 : (alap || sb).km) : undefined;
            const f = foglNap(n.s);
            const t = ezSzabadSav(f, (perc || 60) + 15, kivant, n.s === ma ? mostPerc + 30 : 0);
            const ido = o.fogl ? ezPercIdo(t ?? n.t) : o.ido;
            const tetel = ezTetelSablonbol(sb, { perc, km, cel: sb.cel, ido });
            const ok = [];
            if(o.fogl) ok.push(f.length ? `szabad ${ido}-kor` : 'üres nap a naptárban');
            if(n.w){ if(EZ_AUTO_KINT.has(sb.sport) && ezIdojJo(n.w)) ok.push('jó idő a szabadtérihez'); else if(!EZ_AUTO_KINT.has(sb.sport) && ezIdojRossz(n.w)) ok.push('rossz idő – teremedzés'); else if(EZ_AUTO_KINT.has(sb.sport) && ezIdojRossz(n.w)) ok.push('figyelem: rossz idő'); }
            if(ezAutoHosszu(sb) && n.i >= 5) ok.push('hosszú edzés hétvégén');
            if(skal) ok.push(szorzo > 1 ? `+${Math.round((szorzo - 1) * 100)}%` : `−${Math.round((1 - szorzo) * 100)}%`);
            if(n.egesz) ok.push(`egész napos: ${n.egesz.cim || 'esemény'}`);
            uj[n.s] = tetel;
            Object.assign(sorok.find(x => x.s === n.s), { uj: tetel, ok });
        });
        const szoveg = hi === 0 ? forma.szoveg : szorzo < 1 ? 'Könnyített hét (−20%) – a regenerálódásért.' : 'Fokozatos emelés (+5%).';
        return { het, sorok, szoveg, hiany: kell - legjobb.length, van };
    });
}
async function ezAutoModal(){
    await ezBetolt('torzs');
    const ma = ezMa(), t = ezAdat.torzs, a = t.auto || {};
    const elozo2 = []; for(let d = ezPlusz(ezHet, -14); d < ezHet; d = ezPlusz(d, 1)) elozo2.push(d);
    await ezEvekBetolt(...elozo2, ezHet, ezPlusz(ezHet, 34));
    const sabok = t.sablonok.filter(x => x.sport !== 'pih');
    const korabbi = elozo2.flatMap(s => ezNapLista(s)).filter(e => e.sport !== 'pih');
    const ism = new Set(korabbi.map(e => e.sid).filter(id => sabok.some(x => x.id === id)));
    const all = {
        idoszak: a.idoszak || 'ez',
        db: a.db || Math.min(7, Math.max(...[0, 7].map(i => elozo2.slice(i, i + 7).flatMap(s => ezNapLista(s)).filter(e => e.sport !== 'pih').length)) || 3),
        sab: new Set((a.sab || [...ism]).filter(id => sabok.some(x => x.id === id))),
        ido: a.ido || (korabbi.map(e => e.ido).filter(Boolean).sort().find((x, i, l) => l.filter(y => y === x).length > l.length / 3)) || '18:00',
        idoj: a.idoj !== false, naptar: a.naptar !== false, rand: 0,
    };
    if(!all.sab.size) sabok.slice(0, 3).forEach(x => all.sab.add(x.id));
    let idoj = null, idojHiba = '', fogl = null, foglHiba = '', helySzerk = false, eredmeny = [];
    const ov = ezModal('Automatikus edzésterv', '<div id="ezAu"></div>',
        `<button type="button" class="btn" id="ezAuUjra" title="Másik elrendezés ugyanezekkel a beállításokkal">Újra</button><span class="ez-hely"></span><button type="button" class="btn" data-ezx>Mégse</button><button type="button" class="btn primary ez-gb-kek" id="ezAuMent">Felvétel a tervbe</button>`);
    ov.querySelector('.modal').style.maxWidth = '760px';
    const hetek = () => all.idoszak === 'ho' ? [0, 1, 2, 3].map(i => ezPlusz(ezHet, 7 * i)) : [all.idoszak === 'kov' ? ezPlusz(ezHet, 7) : ezHet];
    const toltIdoj = async () => { idojHiba = ''; try { idoj = await ezIdojaras(); } catch(e){ idoj = null; idojHiba = e.message || 'Az időjárás nem tölthető be.'; } };
    const toltNaptar = async () => {
        foglHiba = '';
        if(typeof window.sfCalFoglalt !== 'function'){ fogl = null; foglHiba = 'A naptár nem érhető el.'; return; }
        try { fogl = await window.sfCalFoglalt(ezHet, ezPlusz(ezHet, 35), (ezGcNaptar() || {}).id); }
        catch(e){ fogl = null; foglHiba = e && e.kod === 'token' ? 'Nincs Google Naptár kapcsolat – nyisd meg egyszer a Naptárat.' : 'A naptár nem tölthető be.'; }
    };
    const rajz = () => {
        const sab = sabok.filter(x => all.sab.has(x.id));
        eredmeny = sab.length ? ezAutoGeneral({ hetek: hetek(), db: all.db, sab, ido: all.ido, idoj: all.idoj ? idoj : null, fogl: all.naptar ? fogl : null, rand: all.rand }) : [];
        const csop = Object.keys(EZ_SPORT).map(k => [k, sabok.filter(x => x.sport === k)]).filter(([, l]) => l.length);
        const h = ezHely();
        const hetCim = h0 => ezHetCim(h0);
        const ujDb = eredmeny.reduce((n, w) => n + w.sorok.filter(x => x.uj).length, 0);
        ov.querySelector('#ezAuMent').disabled = !ujDb;
        ov.querySelector('#ezAuMent').textContent = ujDb ? `Felvétel a tervbe (${ujDb})` : 'Felvétel a tervbe';
        ov.querySelector('#ezAu').innerHTML = `
            <div class="ez-au-beall">
                <div class="ez-au-sor"><span class="ez-au-c">Időszak</span><div class="pz-seg2">${[['ez', 'Ez a hét', ezHetCim(ezHet)], ['kov', 'Következő hét', ezHetCim(ezPlusz(ezHet, 7))], ['ho', '4 hét', 'egy hónapra']].map(([k, n, al]) =>
                    `<button type="button" data-ezauidosz="${k}"${all.idoszak === k ? ' class="on"' : ''} title="${esc(al)}">${n}</button>`).join('')}</div></div>
                <div class="ez-au-sor"><span class="ez-au-c">Edzés / hét</span><div class="ez-au-lep"><button type="button" data-ezaudb="-1" aria-label="Kevesebb">−</button><b>${all.db}</b><button type="button" data-ezaudb="1" aria-label="Több">+</button></div>
                    <span class="ez-au-c" style="margin-left:14px">Időpont</span><input type="time" id="ezAuIdo" value="${esc(all.ido)}" step="900"></div>
                <div class="ez-au-sor fel"><span class="ez-au-c">Edzések</span><div class="ez-au-sabok">${csop.map(([k, l]) => `<div class="ez-au-csop">${ezIk(k)}${l.map(x =>
                    `<button type="button" data-ezausab="${esc(x.id)}"${all.sab.has(x.id) ? ' class="on"' : ''}>${esc(x.n)}</button>`).join('')}</div>`).join('')}</div></div>
                <div class="ez-au-sor"><label class="ez-au-ch"><input type="checkbox" id="ezAuIdoj"${all.idoj ? ' checked' : ''}> Időjárás</label>
                    <span class="ez-au-info">${idojHiba ? esc(idojHiba) : `${esc(h.nev)} · 16 napos előrejelzés`} <button type="button" class="link" id="ezAuHely">módosítás</button></span></div>
                ${helySzerk ? `<div class="ez-au-sor"><span class="ez-au-c"></span><input type="text" id="ezAuVaros" placeholder="Város, pl. Győr" autocomplete="off"><button type="button" class="btn" id="ezAuVarosKer">Keresés</button><button type="button" class="btn" id="ezAuGeo">Saját helyzetem</button></div>` : ''}
                <div class="ez-au-sor"><label class="ez-au-ch"><input type="checkbox" id="ezAuNapt"${all.naptar ? ' checked' : ''}> Google Naptár</label>
                    <span class="ez-au-info">${foglHiba ? esc(foglHiba) : fogl ? 'a foglalt idősávokat és az egész napos eseményeket kerüli' : 'betöltés…'}</span></div>
            </div>
            ${!sab.length ? '<div class="ez-ures">Jelölj ki legalább egy edzést.</div>' : eredmeny.map(w => `
            <div class="ez-au-het">
                <div class="ez-au-hfej"><b>${hetCim(w.het)}</b><span>${esc(w.szoveg)}</span></div>
                ${w.sorok.map((r, i) => `<div class="ez-au-nap${r.uj ? ' uj' : ''}${r.mult ? ' mult' : ''}">
                    <span class="ez-t-nap${r.s === ma ? ' ma' : ''}"><b>${EZ_NAP[i]}</b><em>${ezRovidD(r.s)}</em></span>
                    ${all.idoj ? ezIdojHtml(r.w) : ''}
                    <span class="ez-au-tart">${r.uj ? `${ezIk(r.uj.sport)}<span><b>${esc(r.uj.n)}</b><em>${esc(r.uj.ido || '')}${r.uj.ido ? ' · ' : ''}${esc(ezCel(r.uj))}</em>${r.ok && r.ok.length ? `<i>${esc(r.ok.join(' · '))}</i>` : ''}</span>`
                        : r.van.length ? `<span class="ez-au-van">már tervezve: ${esc(r.van.map(e => e.n).join(', '))}</span>`
                        : r.mult ? '<span class="ez-au-van">elmúlt</span>'
                        : `<span class="ez-au-van">pihenő${all.naptar && r.fogl.length ? ` · ${r.fogl.some(x => x.egesz) ? 'egész napos esemény' : r.fogl.length + ' esemény'}` : ''}</span>`}</span>
                </div>`).join('')}
                ${w.hiany > 0 ? `<p class="ez-megj kicsi">${w.hiany} edzésnek nem jutott szabad nap ezen a héten.</p>` : ''}
            </div>`).join('')}`;
    };
    rajz();
    const kesz = [];
    if(all.idoj) kesz.push(toltIdoj());
    if(all.naptar) kesz.push(toltNaptar());
    Promise.all(kesz).then(() => { if(document.body.contains(ov)) rajz(); });
    ov.addEventListener('click', async e => {
        const b = e.target.closest('button'); if(!b) return;
        if(b.dataset.ezauidosz){ all.idoszak = b.dataset.ezauidosz; rajz(); return; }
        if(b.dataset.ezaudb){ all.db = Math.min(7, Math.max(1, all.db + +b.dataset.ezaudb)); rajz(); return; }
        if(b.dataset.ezausab){ const id = b.dataset.ezausab; if(all.sab.has(id)) all.sab.delete(id); else all.sab.add(id); rajz(); return; }
        if(b.id === 'ezAuUjra'){ all.rand = 2; rajz(); return; }
        if(b.id === 'ezAuHely'){ helySzerk = !helySzerk; rajz(); if(helySzerk) ov.querySelector('#ezAuVaros')?.focus(); return; }
        if(b.id === 'ezAuVarosKer'){
            const q = ov.querySelector('#ezAuVaros').value.trim(); if(!q) return;
            try {
                const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=hu&name=' + encodeURIComponent(q));
                const x = ((await r.json()).results || [])[0];
                if(!x){ alert('Nem található ilyen település.'); return; }
                t.hely = { lat: Math.round(x.latitude * 1e4) / 1e4, lon: Math.round(x.longitude * 1e4) / 1e4, nev: x.name };
            } catch(_){ alert('A település keresése nem sikerült.'); return; }
            ezMent('torzs'); helySzerk = false; await toltIdoj(); rajz(); return;
        }
        if(b.id === 'ezAuGeo'){
            if(!navigator.geolocation){ alert('A böngésző nem adja meg a helyzetet.'); return; }
            navigator.geolocation.getCurrentPosition(async p => {
                t.hely = { lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100, nev: 'Saját helyzet' };
                ezMent('torzs'); helySzerk = false; await toltIdoj(); rajz();
            }, () => alert('A helyzet nem kérhető le – engedélyezd a böngészőben, vagy írd be a várost.'), { timeout: 10000, maximumAge: 3600000 });
            return;
        }
        if(b.id === 'ezAuMent'){
            const evek = new Set();
            for(const w of eredmeny) for(const r of w.sorok) if(r.uj){ ezNapSet(r.s, [...ezNapLista(r.s), r.uj]); evek.add(r.s.slice(0, 4)); }
            t.auto = { idoszak: all.idoszak, db: all.db, sab: [...all.sab], ido: all.ido, idoj: all.idoj, naptar: all.naptar };
            ezMent('torzs'); evek.forEach(ezMent);
            ov.remove(); renderEdz();
        }
    });
    ov.addEventListener('change', async e => {
        if(e.target.id === 'ezAuIdo'){ all.ido = ezIdoOk(e.target.value) || all.ido; rajz(); }
        if(e.target.id === 'ezAuIdoj'){ all.idoj = e.target.checked; if(all.idoj && !idoj) await toltIdoj(); rajz(); }
        if(e.target.id === 'ezAuNapt'){ all.naptar = e.target.checked; if(all.naptar && !fogl) await toltNaptar(); rajz(); }
    });
    ov.addEventListener('keydown', e => { if(e.key === 'Enter' && e.target.id === 'ezAuVaros'){ e.preventDefault(); ov.querySelector('#ezAuVarosKer').click(); } });
}

async function ezJelol(s, id, st){
    await ezEvekBetolt(s);
    ezNapSet(s, ezNapLista(s).map(e => e.id !== id ? e : ezTiszta({ ...e, st, ...(st === 'ok' || st === 'resz' ? {} : { tp: undefined, tk: undefined }) })));
    ezMent(s.slice(0, 4)); renderEdz();
}

// ---- Gyakorlatok és szettnapló ----
// Egy edzés naplója: e.naplo = [{ gid, n, tip, cel?, sz: [{ kg, ism, mp, m, k }] }]
// (k: a szett kész), e.kezd / e.vege: az edzés kezdete és vége (ms). A név és
// a mérés a naplóba is bekerül, hogy egy később törölt gyakorlat is olvasható maradjon.
const ezGyakLista = () => (ezAdat.torzs || {}).gyakorlatok || [];
const ezGyak = gid => ezGyakLista().find(x => x.id === gid) || null;
const ezKeszSz = g => (g.sz || []).filter(x => x.k);
const ezSzettDb = e => (e.naplo || []).reduce((n, g) => n + ezKeszSz(g).length, 0);
const ezNaplozhato = e => e.sport === 'ero' || !!(e.gyak && e.gyak.length) || !!(e.naplo && e.naplo.length);
const ezKg = x => String(Math.round((x || 0) * 100) / 100).replace('.', ',');
// Becsült egyismétléses maximum (Epley): súly × (1 + ismétlés / 30).
const ezEpley = (kg, ism) => !kg || !ism ? 0 : ism === 1 ? kg : Math.round(kg * (1 + ism / 30) * 10) / 10;
const ezMpBe = v => { v = String(v || '').trim(); const m = v.match(/^(\d+):(\d{1,2})$/); return m ? +m[1] * 60 + +m[2] : Math.round(ezSzam(v)); };
const EZ_GYAK_ALAP = { sulyism: { kg: 20, ism: 10 }, ism: { ism: 10 }, ido: { mp: 30 }, tavido: { m: 500, mp: 120 } };
function ezSzettSz(tip, x){
    if(!x) return '—';
    if(tip === 'sulyism') return `${ezKg(x.kg)} × ${x.ism || 0}`;
    if(tip === 'ism') return `${x.ism || 0} ism.`;
    if(tip === 'ido') return ezOraPerc(x.mp || 0);
    return `${x.m || 0} m · ${ezOraPerc(x.mp || 0)}`;
}
// Több szett röviden: "40 kg × 10, 10, 10" – ha a súly mindvégig ugyanaz.
function ezSzettekRovid(tip, l){
    if(!l.length) return '—';
    if(tip === 'sulyism' && l.every(x => (x.kg || 0) === (l[0].kg || 0))) return `${ezKg(l[0].kg)} kg × ${l.map(x => x.ism || 0).join(', ')}`;
    if(tip === 'ism') return l.map(x => x.ism || 0).join(', ') + ' ism.';
    return l.map(x => ezSzettSz(tip, x)).join(', ');
}
// A terv (sablon) egy gyakorlata szövegesen: "3 × 10 · 40 kg", "3 × 45 mp".
function ezGyakCel(g, tip){
    const sz = g.sz || 1;
    if(tip === 'ido') return `${sz} × ${g.mp || 0} mp`;
    if(tip === 'tavido') return `${sz} × ${g.m || 0} m`;
    const ism = g.ism ? (g.ism2 ? `${g.ism}–${g.ism2}` : g.ism) : '';
    return `${ism ? `${sz} × ${ism}` : `${sz} szett`}${tip === 'sulyism' && g.kg ? ' · ' + ezKg(g.kg) + ' kg' : ''}`;
}
const ezGyakTervSz = g => { const gy = ezGyak(g.gid); return gy ? `${gy.n} · ${ezGyakCel(g, gy.tip)}${g.megj ? ` (${g.megj})` : ''}` : ''; };
// Az összes betöltött naplótétel [nap, edzés, gyakorlat] – időrendben, csak ahol van kész szett.
function ezNaploMind(){
    const l = [];
    for(const [k, d] of Object.entries(ezAdat)) if(/^\d{4}$/.test(k))
        for(const [s, lista] of Object.entries(d.napok || {})) for(const e of lista || [])
            for(const g of e.naplo || []) if(ezKeszSz(g).length) l.push([s, e, g]);
    return l.sort((a, b) => a[0].localeCompare(b[0]) || (a[1].kezd || 0) - (b[1].kezd || 0));
}
// A legutóbbi alkalom ugyanezzel a gyakorlattal (a mostani edzésen kívül).
function ezGyakElozo(gid, s, eid){
    const l = ezNaploMind().filter(([d, e, g]) => g.gid === gid && e.id !== eid && d <= s);
    return l.length ? l[l.length - 1] : null;
}
// Az eddigi legjobb: becsült 1RM, legtöbb ismétlés, leghosszabb idő, legjobb idő (táv).
// A mostani edzés szettjei közül azok számítanak, amelyek nem a "kivett" szettek.
function ezGyakCsucs(gid, eid, most, kiveve){
    const r = { rm: 0, ism: 0, mp: 0, tmp: 0 };
    const add = x => {
        r.rm = Math.max(r.rm, ezEpley(x.kg, x.ism)); r.ism = Math.max(r.ism, x.ism || 0); r.mp = Math.max(r.mp, x.mp || 0);
        if(x.mp && (!r.tmp || x.mp < r.tmp)) r.tmp = x.mp;
    };
    for(const [, e, g] of ezNaploMind()) if(g.gid === gid && e.id !== eid) ezKeszSz(g).forEach(add);
    if(most) ezKeszSz(most).filter(x => x !== kiveve).forEach(add);
    return r;
}
// Egy gyakorlat a naplóba: a szettek a legutóbbi alkalom értékeivel (ha volt),
// különben a sablon céljával előtöltve – így gyakran csak a ✓-t kell nyomni.
function ezNaploTetel(gid, s, eid, t){
    const gy = ezGyak(gid); if(!gy) return null;
    t = t || {};
    const el = ezGyakElozo(gid, s, eid), elSz = el ? ezKeszSz(el[2]) : [];
    const alap = EZ_GYAK_ALAP[gy.tip] || {};
    const sz = Array.from({ length: t.sz || elSz.length || 3 }, (_, i) => {
        const m = elSz[i] || elSz[elSz.length - 1] || {};
        const v = f => m[f] ?? t[f] ?? alap[f];
        return ezTiszta({ kg: gy.tip === 'sulyism' ? v('kg') : 0, ism: gy.tip === 'sulyism' || gy.tip === 'ism' ? v('ism') : 0,
                          mp: gy.tip === 'ido' || gy.tip === 'tavido' ? v('mp') : 0, m: gy.tip === 'tavido' ? v('m') : 0 });
    });
    const cel = ezTiszta({ sz: t.sz, ism: t.ism, ism2: t.ism2, mp: t.mp, m: t.m, kg: t.kg, megj: t.megj });
    return ezTiszta({ gid, n: gy.n, tip: gy.tip, sz, cel: Object.keys(cel).length ? cel : undefined });
}
function ezNaploUj(e, s){
    const terv = e.gyak && e.gyak.length ? e.gyak : ((ezAdat.torzs.sablonok.find(x => x.id === e.sid) || {}).gyak || []);
    return terv.map(t => ezNaploTetel(t.gid, s, e.id, t)).filter(Boolean);
}

// ---- Rögzítés edzés közben: kártyalista, az aktív szett nagy −/+ gombokkal ----
const EZ_PIHENO = 90;
function ezRogMezok(g){
    const lep = (ezGyak(g.gid) || {}).lep || 2.5;
    return { sulyism: [['kg', 'Súly', 'kg', lep], ['ism', 'Ismétlés', '', 1]], ism: [['ism', 'Ismétlés', '', 1]],
             ido: [['mp', 'Idő', 'p:mp', 5]], tavido: [['m', 'Táv', 'm', 50], ['mp', 'Idő', 'p:mp', 1]] }[g.tip] || [];
}
async function ezRogzito(s, id){
    await ezBetolt('torzs');
    await ezEvekBetolt(s, ezPlusz(s, -366));
    const e = ezNapLista(s).find(x => x.id === id); if(!e) return;
    const R = { s, e, akt: null, pih: 0, jav: new Set(), uj: !(e.naplo && e.naplo.length), tmr: 0, mentT: 0 };
    if(R.uj) e.naplo = ezNaploUj(e, s);
    if(!e.kezd && !e.vege) e.kezd = Date.now();
    R.akt = ezRogKov(R, 0);
    const ov = R.ov = document.createElement('div');
    ov.className = 'ez-rog'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Edzés rögzítése');
    document.body.appendChild(ov);
    document.body.classList.add('ez-rog-nyitva');
    ezRogRajz(R);
    R.tmr = setInterval(() => ezRogOra(R), 1000);
    ov.addEventListener('click', ev => ezRogKatt(R, ev));
    ov.addEventListener('input', ev => {
        const f = ev.target.dataset.rf; if(!f || !R.akt) return;
        const g = e.naplo[R.akt.g], x = g.sz[R.akt.s];
        x[f] = f === 'mp' ? ezMpBe(ev.target.value) : f === 'kg' ? ezSzam(ev.target.value) : Math.round(ezSzam(ev.target.value));
        const sor = ov.querySelector(`[data-rsv="${R.akt.g}|${R.akt.s}"]`); if(sor) sor.textContent = ezSzettSz(g.tip, x);
        // beírás közben nem rajzolunk újra (elveszne a fókusz) – csak a csúcs-jelzést frissítjük
        const pn = ov.querySelector('.ez-rp');
        if(pn){ const r = pn.querySelector('.ez-rp-csucs'); if(r) r.remove(); pn.querySelector('.ez-rp-g').insertAdjacentHTML('beforebegin', ezRogCsucs(R, g, x)); }
        ezRogMent(R);
    });
    ov.addEventListener('change', ev => {
        if(ev.target.dataset.rujgy === undefined || !ev.target.value) return;
        const t = ezNaploTetel(ev.target.value, s, e.id, null); if(!t) return;
        e.naplo.push(t); R.akt = { g: e.naplo.length - 1, s: 0 }; ezRogMent(R); ezRogRajz(R, true);
    });
    R.esc = ev => { if(ev.key === 'Escape' && !document.querySelector('.modal-overlay')) ezRogZar(R); };
    document.addEventListener('keydown', R.esc);
}
// A következő még nem kész szett – a megadott gyakorlattól kezdve, körbe.
function ezRogKov(R, g0){
    const l = R.e.naplo;
    for(let i = 0; i < l.length; i++){ const gi = (g0 + i) % l.length, si = l[gi].sz.findIndex(x => !x.k); if(si >= 0) return { g: gi, s: si }; }
    return null;
}
function ezRogMent(R, most){
    clearTimeout(R.mentT);
    if(most) ezMent(R.s.slice(0, 4)); else R.mentT = setTimeout(() => ezMent(R.s.slice(0, 4)), 700);
}
const ezRogEltelt = e => e.vege && e.kezd ? e.vege - e.kezd : e.kezd ? Date.now() - e.kezd : (e.tp || 0) * 60000;
function ezRogOra(R){
    const o = R.ov.querySelector('[data-rido]'); if(o) o.textContent = ezOraPerc(ezRogEltelt(R.e) / 1000);
    const p = R.ov.querySelector('.ez-rog-pih'); if(!p) return;
    const h = Math.round((R.pih - Date.now()) / 1000);
    if(h <= 0){ R.pih = 0; p.remove(); try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch(e){} return; }
    p.querySelector('b').textContent = ezOraPerc(h);
    p.querySelector('i').style.width = Math.min(100, h / (R.pihOssz || EZ_PIHENO) * 100) + '%';
}
function ezRogRajz(R, gorget){
    const e = R.e, ov = R.ov, fel = ov.scrollTop;

    const osszes = e.naplo.reduce((n, g) => n + g.sz.length, 0), kesz = ezSzettDb(e);
    const h = R.pih ? Math.max(0, Math.round((R.pih - Date.now()) / 1000)) : 0;
    const kartyak = e.naplo.map((g, gi) => {
        const el = ezGyakElozo(g.gid, R.s, e.id), elSz = el ? ezKeszSz(el[2]) : [];
        const aktG = R.akt && R.akt.g === gi;
        const cel = g.cel ? 'cél ' + ezGyakCel(g.cel, g.tip) + (g.cel.megj ? ` (${g.cel.megj})` : '') + ' · ' : '';
        // +lépésköz javaslat: múltkor minden szett megvolt a célismétléssel
        let jav = '';
        if(g.tip === 'sulyism' && elSz.length && !ezKeszSz(g).length && !R.jav.has(gi)){
            const celIsm = (g.cel && (g.cel.ism2 || g.cel.ism)) || Math.max(...elSz.map(x => x.ism || 0));
            const maxKg = Math.max(...elSz.map(x => x.kg || 0)), lep = (ezGyak(g.gid) || {}).lep || 2.5;
            if(maxKg && elSz.length >= ((g.cel && g.cel.sz) || 1) && elSz.every(x => (x.ism || 0) >= celIsm) && g.sz.every(x => (x.kg || 0) <= maxKg))
                jav = `<div class="ez-rk-jav"><span>Múltkor minden szett megvolt – próbáld <b>${ezKg(maxKg + lep)} kg</b>-mal.</span><button type="button" data-rjav="${gi}|${maxKg + lep}">Alkalmaz</button></div>`;
        }
        const sorok = g.sz.map((x, si) => {
            const akt = aktG && R.akt.s === si;
            return `<button type="button" class="ez-rs${x.k ? ' kesz' : ''}${akt ? ' akt' : ''}" data-rsz="${gi}|${si}" aria-label="${si + 1}. szett${x.k ? ', kész' : ''}">
                <span class="n">${si + 1}</span><span class="e">${elSz[si] ? esc(ezSzettSz(g.tip, elSz[si])) : '—'}</span>
                <span class="v" data-rsv="${gi}|${si}">${esc(ezSzettSz(g.tip, x))}</span><span class="p">${x.k ? '✓' : ''}</span></button>`
                + (akt ? ezRogPanel(R, g, x) : '');
        }).join('');
        const fejl = g.tip === 'sulyism' ? 'kg × ism' : g.tip === 'ism' ? 'ismétlés' : g.tip === 'ido' ? 'idő' : 'táv · idő';
        return `<section class="ez-rk${aktG ? ' akt' : ''}">
            <div class="ez-rk-fej"><div><button type="button" class="ez-rk-nev" data-rginfo="${esc(g.gid)}" aria-label="${esc(g.n)} – hogyan kell végezni"><b>${esc(g.n)}</b><i aria-hidden="true">i</i></button><em>${esc(cel)}${el ? 'múltkor ' + esc(ezSzettekRovid(g.tip, elSz)) : 'első alkalom'}</em></div>
                <button type="button" class="ez-rk-x" data-rgdel="${gi}" aria-label="${esc(g.n)} törlése">×</button></div>
            ${jav}
            <div class="ez-rs-fej"><span>Szett</span><span>Előző</span><span>${fejl}</span><span></span></div>
            ${sorok}
            <div class="ez-rk-lab"><button type="button" data-rszuj="${gi}">+ szett</button>${g.sz.length ? `<button type="button" data-rszdel="${gi}">− szett</button>` : ''}</div>
        </section>`;
    }).join('');
    const hasznalt = new Set(e.naplo.map(g => g.gid));
    const lezart = !!e.vege;
    ov.innerHTML = `<div class="ez-rog-in">
        <div class="ez-rog-top">
            <div class="ez-rog-fej">
                <button type="button" class="ez-rog-x" data-rzar aria-label="Vissza (a rögzítés megmarad)">‹</button>
                <div class="k"><b>${esc(e.n)}</b><span><span data-rido>${ezOraPerc(ezRogEltelt(e) / 1000)}</span> · ${kesz} / ${osszes} szett</span></div>
                <button type="button" class="ez-rog-vege" data-rvege>${lezart ? 'Kész' : 'Befejezés'}</button>
            </div>
            <div class="ez-rog-sav"><i style="width:${osszes ? Math.round(kesz / osszes * 100) : 0}%"></i></div>
            ${h ? `<div class="ez-rog-pih"><span>Pihenő</span><b>${ezOraPerc(h)}</b><span class="sav"><i style="width:${Math.min(100, h / (R.pihOssz || EZ_PIHENO) * 100)}%"></i></span>
                <button type="button" data-rpihp>+30 mp</button><button type="button" data-rpihx>Kihagy</button></div>` : ''}
        </div>
        <div class="ez-rog-lista">${kartyak || `<div class="ez-rk ez-ures">Ehhez az edzéshez még nincs gyakorlat. Adj hozzá lent, vagy a Sablonok fülön tedd a sablonba.</div>`}</div>
        <div class="ez-rog-lab">
            <label class="ez-rog-uj"><span>+ Gyakorlat hozzáadása</span><select data-rujgy aria-label="Gyakorlat hozzáadása"><option value="">Válassz…</option>
                ${ezGyakOpciok(ezGyakLista(), '', x => hasznalt.has(x.id) ? '(már benne)' : '')}</select></label>
            <button type="button" class="ez-rog-vege nagy" data-rvege>${lezart ? 'Mentés és bezárás' : 'Edzés befejezése'}</button>
        </div>
    </div>`;
    if(gorget){ const a = ov.querySelector('.ez-rs.akt'); if(a) a.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    else ov.scrollTop = fel;
}
function ezRogPanel(R, g, x){
    const mezok = ezRogMezok(g).map(([f, cim, egys, lep]) => `<div class="ez-rp-m"><span class="c">${cim}${egys ? ` (${egys})` : ''}</span>
        <div class="r"><button type="button" data-rpm="${f}|-1" aria-label="${cim}: kevesebb">−</button>
            <input data-rf="${f}" value="${f === 'mp' ? ezOraPerc(x.mp || 0) : f === 'kg' ? ezKg(x.kg) : x[f] || 0}" inputmode="${f === 'mp' ? 'text' : f === 'kg' ? 'decimal' : 'numeric'}" autocomplete="off" aria-label="${cim}">
            <button type="button" data-rpm="${f}|1" aria-label="${cim}: több">+</button></div>
        ${f === 'kg' ? `<em>lépésköz ${ezKg(lep)} kg</em>` : ''}</div>`).join('');
    return `<div class="ez-rp">${mezok}${ezRogCsucs(R, g, x)}
        <div class="ez-rp-g"><button type="button" class="ez-rp-kesz" data-rkesz>${x.k ? 'Módosítás kész ✓' : 'Szett kész ✓'}</button>
            ${x.k ? '<button type="button" class="ez-rp-vissza" data-rvissza>Mégsem kész</button>' : ''}</div></div>`;
}
// "Új csúcs lehet!" – ha ez a szett jobb, mint bármelyik eddigi (ma a többi szettet is beleértve)
function ezRogCsucs(R, g, x){
    const cs = ezGyakCsucs(g.gid, R.e.id, g, x);
    let csucs = '';
    if(g.tip === 'sulyism' && cs.rm && ezEpley(x.kg, x.ism) > cs.rm) csucs = `${ezKg(x.kg)} kg × ${x.ism} → becsült 1RM ${ezKg(ezEpley(x.kg, x.ism))} kg (eddig ${ezKg(cs.rm)} kg)`;
    if(g.tip === 'ism' && cs.ism && (x.ism || 0) > cs.ism) csucs = `${x.ism} ismétlés (eddig ${cs.ism})`;
    if(g.tip === 'ido' && cs.mp && (x.mp || 0) > cs.mp) csucs = `${ezOraPerc(x.mp)} (eddig ${ezOraPerc(cs.mp)})`;
    if(g.tip === 'tavido' && cs.tmp && x.mp && x.mp < cs.tmp) csucs = `${ezOraPerc(x.mp)} (eddig ${ezOraPerc(cs.tmp)})`;
    return csucs ? `<div class="ez-rp-csucs">${ezVersIk()}<span><b>Új csúcs lehet!</b> ${esc(csucs)}</span></div>` : '';
}
function ezRogKatt(R, ev){
    const e = R.e, t = ev.target, c = sel => t.closest(sel);
    let b;
    if(c('[data-rzar]')){ ezRogZar(R); return; }
    if((b = c('[data-rginfo]'))){ ezGyakAdatlap(b.dataset.rginfo, true); return; }
    if(c('[data-rvege]')){ ezRogVege(R); return; }
    if((b = c('[data-rsz]'))){
        const [g, s] = b.dataset.rsz.split('|').map(Number);
        R.akt = R.akt && R.akt.g === g && R.akt.s === s && e.naplo[g].sz[s].k ? null : { g, s };
        ezRogRajz(R); return;
    }
    if((b = c('[data-rpm]'))){
        if(!R.akt) return;
        const [f, ir] = b.dataset.rpm.split('|'), g = e.naplo[R.akt.g], x = g.sz[R.akt.s];
        const lep = (ezRogMezok(g).find(m => m[0] === f) || [])[3] || 1;
        x[f] = Math.max(0, Math.round(((x[f] || 0) + lep * +ir) * 100) / 100);
        if(!x[f]) delete x[f];
        ezRogMent(R); ezRogRajz(R); return;
    }
    if(c('[data-rkesz]')){
        if(!R.akt) return;
        const x = e.naplo[R.akt.g].sz[R.akt.s], mar = x.k;
        x.k = 1;
        if(!mar){ R.pih = Date.now() + EZ_PIHENO * 1000; R.pihOssz = EZ_PIHENO; }
        R.akt = ezRogKov(R, R.akt.g);
        ezRogMent(R, true); ezRogRajz(R, true); return;
    }
    if(c('[data-rvissza]')){
        if(!R.akt) return;
        delete e.naplo[R.akt.g].sz[R.akt.s].k; ezRogMent(R, true); ezRogRajz(R); return;
    }
    if(c('[data-rpihp]')){ R.pih += 30000; R.pihOssz = (R.pihOssz || EZ_PIHENO) + 30; ezRogOra(R); return; }
    if(c('[data-rpihx]')){ R.pih = 0; ezRogRajz(R); return; }
    if((b = c('[data-rjav]'))){
        const [gi, kg] = b.dataset.rjav.split('|').map(Number);
        e.naplo[gi].sz.forEach(x => { if(!x.k) x.kg = kg; });
        R.jav.add(gi); ezRogMent(R); ezRogRajz(R); return;
    }
    if((b = c('[data-rszuj]'))){
        const gi = +b.dataset.rszuj, g = e.naplo[gi], ut = g.sz[g.sz.length - 1];
        const alap = EZ_GYAK_ALAP[g.tip] || {};
        g.sz.push(ut ? ezTiszta({ kg: ut.kg, ism: ut.ism, mp: ut.mp, m: ut.m }) : { ...alap });
        R.akt = { g: gi, s: g.sz.length - 1 }; ezRogMent(R); ezRogRajz(R, true); return;
    }
    if((b = c('[data-rszdel]'))){
        const gi = +b.dataset.rszdel, g = e.naplo[gi], ut = g.sz[g.sz.length - 1];
        if(!ut || (ut.k && !confirm('Az utolsó szett már kész. Törlöd?'))) return;
        g.sz.pop();
        if(R.akt && R.akt.g === gi && R.akt.s >= g.sz.length) R.akt = ezRogKov(R, gi);
        ezRogMent(R); ezRogRajz(R); return;
    }
    if((b = c('[data-rgdel]'))){
        const gi = +b.dataset.rgdel, g = e.naplo[gi];
        if(ezKeszSz(g).length && !confirm(`Törlöd a(z) „${g.n}” gyakorlatot a kész szettjeivel együtt?`)) return;
        e.naplo.splice(gi, 1); R.jav = new Set();
        R.akt = ezRogKov(R, Math.min(gi, Math.max(0, e.naplo.length - 1)));
        ezRogMent(R); ezRogRajz(R);
    }
}
function ezRogBezar(R){
    clearInterval(R.tmr); clearTimeout(R.mentT);
    document.removeEventListener('keydown', R.esc);
    R.ov.remove(); document.body.classList.remove('ez-rog-nyitva');
}
// Vissza: a rögzítés megmarad, később folytatható. Ha még egy szett sem lett kész
// egy most indított edzésen, nincs mit megőrizni.
function ezRogZar(R){
    const e = R.e;
    if(R.uj && !ezSzettDb(e)){ delete e.naplo; delete e.kezd; }
    ezMent(R.s.slice(0, 4)); ezRogBezar(R); renderEdz();
}
function ezRogVege(R){
    const e = R.e, kesz = ezSzettDb(e), osszes = e.naplo.reduce((n, g) => n + g.sz.length, 0);
    if(!kesz){
        if(!confirm('Még egy szettet sem rögzítettél. Kilépsz rögzítés nélkül?')) return;
        ezRogZar(R); return;
    }
    if(!e.vege && osszes > kesz && !confirm(`Még ${osszes - kesz} szett nincs kész. Befejezed így? A be nem fejezett szettek nem kerülnek a naplóba.`)) return;
    // a csúcsokat a be nem fejezett szettek nélkül, az eddigiekhez mérjük
    let ujCs = 0, vol = 0;
    e.naplo = e.naplo.map(g => ({ ...g, sz: ezKeszSz(g) })).filter(g => g.sz.length);
    for(const g of e.naplo){
        const cs = ezGyakCsucs(g.gid, e.id);
        const legj = g.sz.reduce((a, x) => ({ rm: Math.max(a.rm, ezEpley(x.kg, x.ism)), ism: Math.max(a.ism, x.ism || 0), mp: Math.max(a.mp, x.mp || 0), tmp: x.mp && (!a.tmp || x.mp < a.tmp) ? x.mp : a.tmp }), { rm: 0, ism: 0, mp: 0, tmp: 0 });
        if((g.tip === 'sulyism' && cs.rm && legj.rm > cs.rm) || (g.tip === 'ism' && cs.ism && legj.ism > cs.ism)
            || (g.tip === 'ido' && cs.mp && legj.mp > cs.mp) || (g.tip === 'tavido' && cs.tmp && legj.tmp && legj.tmp < cs.tmp)) ujCs++;
        if(g.tip === 'sulyism') vol += g.sz.reduce((n, x) => n + (x.kg || 0) * (x.ism || 0), 0);
    }
    const elso = !e.vege;
    if(elso){
        e.vege = Date.now();
        if(e.st !== 'ok' && e.st !== 'resz'){ e.st = 'ok'; if(e.kezd) e.tp = Math.max(1, Math.min(300, Math.round((e.vege - e.kezd) / 60000))); }
    }
    ezMent(R.s.slice(0, 4)); ezRogBezar(R);
    if(elso) ezUz = { t: `Edzés mentve: ${kesz} szett${e.tp ? ' · ' + ezIdo(e.tp) : ''}${vol ? ` · ${Math.round(vol).toLocaleString('hu-HU')} kg megmozgatva` : ''}${ujCs ? ` · ${ujCs} új csúcs! A Csúcsok fülön látod.` : ''}` };
    renderEdz();
}

// Gyakorlat felvétele / szerkesztése (a Sablonok fülről).
function ezGyakModal(gid, kat0){
    const lista = ezAdat.torzs.gyakorlatok, g = lista.find(x => x.id === gid) || null;
    const tip0 = g ? g.tip : 'sulyism';
    let katKezi = !!(g || kat0);          // ha a kategóriát kézzel választották, a név már nem írja felül
    const ov = ezModal(g ? 'Gyakorlat szerkesztése' : 'Új gyakorlat', `
        <div class="ez-mezok2">${ezMezo('Név', 'ezgN', g ? g.n : '', ' maxlength="50" placeholder="pl. Evezés, csigás tárogatás"')}
            <label class="ez-mezo"><span>Mérés</span><select id="ezgT">${Object.entries(EZ_GYAK_TIP).map(([k, n]) => `<option value="${k}"${tip0 === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
        <div class="ez-mezok2"><label class="ez-mezo"><span>Kategória (izomcsoport)</span><select id="ezgK">${EZ_GYAK_KAT.map(([k, n]) => `<option value="${k}"${(g ? ezGyakKat(g) : kat0 || 'egyeb') === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
            <div id="ezgLepW"${tip0 === 'sulyism' ? '' : ' hidden'}>${ezMezo('Súly lépésköze (kg)', 'ezgL', g && g.lep ? ezKg(g.lep) : '2,5', ' inputmode="decimal"')}</div></div>
        <p class="ez-megj">A mérés dönti el, mit rögzítesz edzés közben: súlyt és ismétlést, csak ismétlést (saját testsúly), időt (pl. plank), vagy távot és időt (pl. evezőgép).</p>
        <label class="ez-mezo"><span>Ábra és leírás</span><select id="ezgI"><option value="">Név alapján (automatikus)</option></select></label>
        <label class="ez-mezo"><span>Saját jegyzet (nem kötelező)</span><textarea id="ezgJ" rows="2" maxlength="400" placeholder="pl. ülés 4-es fokozat, szűk fogás">${esc(g ? g.jegyz || '' : '')}</textarea></label>
        <div class="ez-uz" id="ezgUz"></div>`,
        `${g ? '<button type="button" class="btn ez-torol" id="ezgDel">Törlés</button>' : ''}<span class="ez-hely"></span>
         <button type="button" class="btn" data-ezx>Mégse</button><button type="button" class="btn primary ez-gb-kek" id="ezgMent">Mentés</button>`);
    ov.querySelector('#ezgT').addEventListener('change', ev => { ov.querySelector('#ezgLepW').hidden = ev.target.value !== 'sulyism'; });
    // leírás-választó: a betöltés után töltjük fel, kategóriánként; az automatikus opció mutatja, mit talált
    const infoSel = ov.querySelector('#ezgI');
    const infoAuto = () => { const x = ezGyakInfo({ n: ov.querySelector('#ezgN').value });
        infoSel.options[0].textContent = 'Név alapján (automatikus)' + (x ? ': ' + x.k : ': nincs találat'); };
    ezGyakInfoBetolt().then(l => {
        const kat = i => (EZ_PROG_GYAK[i.k] || [])[1] || (EZ_ALAP_GYAK.find(x => x.n === i.k) || {}).kat || ezGyakKatTipp(i.k);
        const cs = EZ_GYAK_KAT.map(([k, n]) => [n, l.filter(i => kat(i) === k)]).filter(([, x]) => x.length);
        infoSel.insertAdjacentHTML('beforeend', cs.map(([n, x]) => `<optgroup label="${esc(n)}">${x.sort((a, b) => a.k.localeCompare(b.k, 'hu'))
            .map(i => `<option value="${esc(i.k)}">${esc(i.k)}</option>`).join('')}</optgroup>`).join('') + '<option value="-">Nincs ábra</option>');
        infoSel.value = g && g.info ? g.info : ''; infoAuto();
    });
    ov.querySelector('#ezgN').addEventListener('input', infoAuto);
    ov.querySelector('#ezgK').addEventListener('change', () => { katKezi = true; });
    // új gyakorlatnál a névből kitaláljuk a kategóriát, amíg kézzel nem választanak
    ov.querySelector('#ezgN').addEventListener('input', ev => { if(!katKezi) ov.querySelector('#ezgK').value = ezGyakKatTipp(ev.target.value); });
    ov.addEventListener('click', ev => {
        if(ev.target.closest('#ezgDel')){
            if(!confirm(`Törlöd a(z) „${g.n}” gyakorlatot? A sablonokból is kikerül; a már rögzített szettjeid megmaradnak.`)) return;
            ezAdat.torzs.gyakorlatok = lista.filter(x => x !== g);
            ezAdat.torzs.sablonok.forEach(s => { if(s.gyak){ s.gyak = s.gyak.filter(x => x.gid !== g.id); if(!s.gyak.length) delete s.gyak; } });
            ezMent('torzs'); ov.remove(); renderEdz(); return;
        }
        if(!ev.target.closest('#ezgMent')) return;
        const n = ov.querySelector('#ezgN').value.trim(), tip = ov.querySelector('#ezgT').value, lep = ezSzam(ov.querySelector('#ezgL').value);
        if(!n){ ov.querySelector('#ezgUz').textContent = 'Adj nevet a gyakorlatnak.'; return; }
        const uj = ezTiszta({ id: g ? g.id : 'g' + ezUjId(), n, tip, kat: ov.querySelector('#ezgK').value, lep: tip === 'sulyism' && lep && lep !== 2.5 ? lep : undefined,
            info: infoSel.value || (g && infoSel.options.length < 2 ? g.info : ''), jegyz: ov.querySelector('#ezgJ').value.trim() });
        ezAdat.torzs.gyakorlatok = g ? lista.map(x => x === g ? uj : x) : [...lista, uj];
        ezMent('torzs'); ov.remove(); renderEdz();
    });
}

// ---- Gyakorlat adatlap: ábra (kiinduló / véghelyzet) és leírás ----
// Az adat a gyak/adat.js-ben (window.EZ_GYAK_INFO), első megnyitáskor töltjük be.
let ezInfoIgeret = null;
function ezGyakInfoBetolt(){
    if(window.EZ_GYAK_INFO) return Promise.resolve(window.EZ_GYAK_INFO);
    if(!ezInfoIgeret) ezInfoIgeret = new Promise(ok => {
        const sc = document.createElement('script'); sc.src = 'gyak/adat.js?v=1';
        sc.onload = () => ok(window.EZ_GYAK_INFO || []);
        sc.onerror = () => { ezInfoIgeret = null; ok([]); };
        document.head.appendChild(sc);
    });
    return ezInfoIgeret;
}
const ezInfoKulcs = n => String(n || '').trim().toLowerCase().replace(/\s+/g, ' ');
// A gyakorlathoz tartozó leírás: kézzel választott (g.info), vagy név / más név szerint.
function ezGyakInfo(g){
    const l = window.EZ_GYAK_INFO || []; if(!g) return null;
    if(g.info === '-') return null;
    if(g.info){ const x = l.find(i => i.k === g.info); if(x) return x; }
    const k = ezInfoKulcs(g.n);
    return l.find(i => ezInfoKulcs(i.k) === k) || l.find(i => (i.al || []).some(a => ezInfoKulcs(a) === k)) || null;
}
// Saját előzmények ebből a gyakorlatból (a betöltött évekből).
function ezGyakSajat(gy){
    const l = ezNaploMind().filter(([, , g]) => g.gid === gy.id);
    if(!l.length) return '';
    const [d, , uj] = l[l.length - 1], kesz = l.flatMap(([, , g]) => ezKeszSz(g));
    let csucs = '';
    if(gy.tip === 'sulyism'){ const m = kesz.reduce((a, x) => (x.kg || 0) > (a.kg || 0) || ((x.kg || 0) === (a.kg || 0) && (x.ism || 0) > (a.ism || 0)) ? x : a, {}); if(m.kg) csucs = `${ezKg(m.kg)} kg × ${m.ism || 0}`; }
    else if(gy.tip === 'ism'){ const m = Math.max(...kesz.map(x => x.ism || 0)); if(m) csucs = `${m} ismétlés`; }
    else if(gy.tip === 'ido'){ const m = Math.max(...kesz.map(x => x.mp || 0)); if(m) csucs = ezOraPerc(m); }
    return `<div class="ez-ga-sajat"><div><em>Eddig</em><b>${l.length} alkalom</b></div>
        ${csucs ? `<div><em>Legjobb szett</em><b>${esc(csucs)}</b></div>` : ''}
        <div><em>Utoljára · ${esc(ezRovidD(d))}</em><b>${esc(ezSzettekRovid(gy.tip, ezKeszSz(uj)))}</b></div></div>`;
}
async function ezGyakAdatlap(gid, felul){
    const gy = ezGyak(gid); if(!gy) return;
    await ezGyakInfoBetolt();
    const inf = ezGyakInfo(gy), mas = ezMasNezet();
    const kep = inf ? `<div class="ez-ga-kep" data-gakepek>
            <img src="gyak/${esc(inf.img)}-0.webp" alt="${esc(gy.n)} – kiinduló helyzet" width="640" height="427">
            <img src="gyak/${esc(inf.img)}-1.webp" alt="${esc(gy.n)} – véghelyzet" width="640" height="427">
            <div class="ez-ga-lep" role="group" aria-label="Fázis"><button type="button" data-gakep="0">Kiinduló</button><button type="button" data-gakep="1">Véghelyzet</button><button type="button" class="on" data-gakep="a">▶ Mozgás</button></div>
        </div>` : '';
    const izom = inf ? `<div class="ez-ga-izom"><span class="fo">${esc(inf.fo)}</span>${(inf.seg || []).map(x => `<span>${esc(x)}</span>`).join('')}</div>` : '';
    const body = `<div class="ez-ga">
        <div class="ez-ga-fej"><span class="ez-ga-kat">${esc(EZ_GYAK_KAT_N[ezGyakKat(gy)])}</span><span>${esc(EZ_GYAK_TIP[gy.tip] || '')}</span></div>
        ${kep}${izom}
        ${inf ? `<div class="ez-ga-cim">Így csináld</div><ol class="ez-ga-l">${inf.l.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
            ${inf.t && inf.t.length ? `<div class="ez-ga-cim">Figyelj</div><ul class="ez-ga-t">${inf.t.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`
          : `<p class="ez-ga-nincs">Ehhez a gyakorlathoz még nincs ábra és leírás.${mas ? '' : ' A Szerkesztésben kiválaszthatod a listából a hozzá illőt.'}</p>`}
        ${gy.jegyz ? `<div class="ez-ga-cim">Saját jegyzet</div><p class="ez-ga-jegyz">${esc(gy.jegyz)}</p>` : ''}
        ${ezGyakSajat(gy)}
        ${inf ? '<p class="ez-ga-forras">Fotók: Free Exercise DB (public domain)</p>' : ''}
    </div>`;
    const ov = ezModal(esc(gy.n), body, `${mas ? '' : '<button type="button" class="btn" id="ezgaSzerk">Szerkesztés</button>'}<span class="ez-hely"></span>
        <button type="button" class="btn primary ez-gb-kek" data-ezx>Bezárás</button>`);
    ov.querySelector('.ez-modal').classList.add('ez-ga-modal');
    if(felul) ov.style.zIndex = 1100;
    const esc0 = ev => { if(ev.key === 'Escape' && ov.isConnected){ ev.stopImmediatePropagation(); ov.remove(); } if(!ov.isConnected) document.removeEventListener('keydown', esc0, true); };
    document.addEventListener('keydown', esc0, true);
    ov.addEventListener('click', ev => {
        const k = ev.target.closest('[data-gakep]');
        if(k){ const w = ov.querySelector('[data-gakepek]'), f = k.dataset.gakep;
            w.classList.remove('f0', 'f1', 'all'); if(f !== 'a') w.classList.add('f' + f, 'all');
            w.querySelectorAll('[data-gakep]').forEach(b => b.classList.toggle('on', b === k)); return; }
        if(ev.target.closest('#ezgaSzerk')){ ov.remove(); ezGyakModal(gy.id); }
    });
}

// ---- Csúcsok (trófeafal) ----
// Futás: a Strava legjobb részidői (best_efforts – az aktivitás részletes
// lekéréséből, stravaReszletek), plusz táv és heti km. Kerékpár, úszás: a
// Strava-listából. Erősítés: a saját szettnaplód.
let ezHlPanel = 'csucs';            // Haladás jobb panel: csucs | rek | vers
let ezCsIdo = 'mind';                 // mind | iden | 90
let ezCsSport = '';                   // a Csúcsok kiválasztott sportága ('' = az első, amiben van csúcs)
let ezRszFut = false, ezRszUz = null, ezRszAutoVolt = false, ezTortFut = null;
const ezAktToltes = new Set();
const EZ_FUTO = ['Run', 'TrailRun', 'VirtualRun'];
const EZ_RSZ_MEZO = ['rsz', 'rszv', 'be', 'kcal', 'eszk', 'desc'];
const EZ_BE = [['k1', '1 km'], ['mi1', '1 mérföld'], ['k5', '5 km'], ['k10', '10 km'], ['hm', 'Félmaraton'], ['m', 'Maraton']];
function ezSvMind(){
    const l = [];
    for(const [k, d] of Object.entries(ezAdat)) if(/^sv\d{4}$/.test(k))
        for(const [s, akt] of Object.entries(d.napok || {})) for(const a of akt || []) l.push([s, a]);
    return l.sort((a, b) => a[0].localeCompare(b[0]));
}
// Futások, amelyeknek még nincs lekérve a részlete (legjobb idők) – a legfrissebbek elöl.
// rszv: a részlet-lekérés változata – a 2-es előtt a Strava "1K", "5K", "10K" nevű legjobb
// idői elvesztek (kisbetűsre számítottunk), ezért azokat a futásokat újra lekérjük.
const EZ_RSZ_V = 2;
const ezRszKell = () => ezSvMind().filter(([, a]) => EZ_FUTO.includes(a.tip) && (!a.rsz || (a.rszv || 1) < EZ_RSZ_V) && (a.m || (a.km || 0) * 1000) >= 1000).reverse();
async function ezReszletLetolt(lista){
    const r = await window.sfStravaHivas('stravaReszletek', { ids: lista.map(([, a]) => a.id) });
    const evek = new Set();
    for(const [s, a] of lista){
        const x = (r.reszletek || {})[a.id]; if(!x) continue;
        Object.assign(a, x, { rsz: 1, rszv: EZ_RSZ_V }); evek.add(s.slice(0, 4));
    }
    evek.forEach(y => ezMent('sv' + y));
    return r;
}
async function ezRszFolyamat(max){
    if(ezRszFut || !ezStravaKapcs() || typeof window.sfStravaHivas !== 'function') return;
    ezRszFut = true; ezRszUz = null;
    if(ezTab === 'csucs') renderEdz();
    try {
        for(let i = 0; i < max; i++){
            const kell = ezRszKell(); if(!kell.length) break;
            const r = await ezReszletLetolt(kell.slice(0, 15));
            if(ezTab === 'csucs') renderEdz();
            if(r.limit){ ezRszUz = 'A Strava kérés-kerete (100 kérés / 15 perc) most elfogyott – negyedóra múlva folytasd.'; break; }
        }
    } catch(e){ ezRszUz = 'A legjobb idők letöltése nem sikerült: ' + ezHibaSzoveg(e); }
    ezRszFut = false;
    if(ezTab === 'csucs') renderEdz();
}
// A teljes Strava-előzmény: az első aktivitásig visszafelé, évenkénti adagokban
// (a friss 5 hetet a sima szinkron hozza). Minden adag után elmentjük, meddig
// értünk (tortenet) – ha megszakad, onnan folytatja.
function ezSvRegiSzerver(e){
    const m = ezHibaSzoveg(e);
    return /62 nap|not-found|nincs kitelepítve|nem válaszolt/i.test(m)
        ? new Error('A Strava-szerver még a régi változat – telepítsd ki újra a függvényeket (firebase deploy --only functions), utána menni fog.') : e;
}
async function ezStravaTortenet(){
    if(ezSzinkronFut || ezTortFut || !ezStravaKapcs() || typeof window.sfStravaHivas !== 'function') return;
    const ma = ezMa();
    let db = 0;
    ezSzinkronFut = true;
    try {
        ezTortFut = 'Az első Strava-edzésed keresése…'; renderEdz();
        let elso = '';
        try { elso = (await window.sfStravaHivas('stravaElso', {})).elso || ''; } catch(e){ throw ezSvRegiSzerver(e); }
        const kezdo = /^\d{4}-\d{2}-\d{2}$/.test(elso) && elso < ma ? elso : ma;
        ezAdat.strava = { ...ezAdat.strava, elso: kezdo }; ezMent('strava');
        const tort = ezAdat.strava.tortenet;
        let ig = tort && tort <= ma ? ezPlusz(tort, -1) : ma;
        while(ig >= kezdo){
            const tol = ezPlusz(ig, -364) < kezdo ? kezdo : ezPlusz(ig, -364);
            ezTortFut = `Lehúzás a Stravából: ${ezDatumR(tol)} – ${ezDatumR(ig)}… (${db} aktivitás eddig)`; renderEdz();
            let r;
            try { r = await window.sfStravaHivas('stravaSzinkron', { tol, ig }); } catch(e){ throw ezSvRegiSzerver(e); }
            await ezSvBeolvaszt(r.napok); db += r.db || 0;
            ezAdat.strava = { ...ezAdat.strava, tortenet: tol }; ezMent('strava');
            ig = ezPlusz(tol, -1);
        }
        ezAdat.strava = { ...ezAdat.strava, tortenet: kezdo, utolsoSzinkron: new Date().toISOString() }; ezMent('strava');
        ezUz = { t: `Kész: ${db} korábbi Strava-aktivitás lehúzva – megvan minden edzésed ${ezDatumR(kezdo)} óta.` };
    } catch(e){ ezUz = { t: 'A korábbi edzések lehúzása nem sikerült: ' + ezHibaSzoveg(e) + (db ? ` (${db} aktivitás addig lejött – a gombbal onnan folytatja).` : ''), hiba: true }; }
    ezSzinkronFut = false; ezTortFut = null;
    await renderEdz();
    ezRszFolyamat(5);
}
const ezDatumR = s => (s.slice(0, 4) === ezMa().slice(0, 4) ? '' : s.slice(0, 4) + '. ') + ezRovidD(s);
// A legjobb a "tol" óta (jobb: 1 = a nagyobb, -1 = a kisebb a jobb); holtversenyben a korábbi.
// elozo: az ennél korábbi legjobb (időszaktól függetlenül) – ehhez mérjük a javulást.
function ezCsucsKeres(osszes, tol, jobb){
    const l = osszes.filter(c => c.s >= tol && c.v > 0);
    if(!l.length) return null;
    const leg = l2 => l2.reduce((a, c) => (c.v - a.v) * jobb > 0 || (c.v === a.v && c.s < a.s) ? c : a);
    const best = leg(l), elotte = osszes.filter(c => c.s < best.s && c.v > 0);
    return { ...best, elozo: elotte.length ? leg(elotte) : null, mind: leg(osszes.filter(c => c.v > 0)) };
}
function ezCsucsHtml(){
    const ma = ezMa(), uj14 = ezPlusz(ma, -13);
    const tol = ezCsIdo === 'iden' ? ma.slice(0, 4) + '-01-01' : ezCsIdo === '90' ? ezPlusz(ma, -89) : '0000';
    // A csúcsokat sportáganként gyűjtjük (gyujt), a csop() zárja le a sportágat; a végén rajzolunk:
    // felül a legutóbbi új csúcsok sávja, alatta sportág-fülek, a kiválasztottnál trófeapolc + lista.
    let gyujt = [];
    const sportok = [];
    const csempe = (cim, osszes, o) => {
        const r = ezCsucsKeres(osszes, tol, o.jobb || 1);
        if(!r){ if(o.mindig) gyujt.push({ cim, ures: o.ures || 'még nincs adat', o }); return o.mindig ? 'x' : ''; }
        const javult = !r.elozo || (r.v - r.elozo.v) * (o.jobb || 1) > 0;
        const uj = r.s >= uj14 && javult;
        const jav = !r.elozo ? '' : javult ? o.delta(r.v, r.elozo.v) : 'mindenkori: ' + o.fmt(r.mind.v);
        gyujt.push({ cim, r, o, uj, javult, jav, friss: !!r.elozo && javult });
        return 'x';
    };
    const IDO = { jobb: -1, fmt: ezOraPerc, delta: (a, b) => '−' + ezOraPerc(b - a) };
    const KM = { fmt: v => ezKm(v) + ' km', delta: (a, b) => '+' + ezKm(a - b) + ' km' };
    const METER = { fmt: v => v + ' m', delta: (a, b) => `+${a - b} m` };
    const sv = ezSvMind();
    const akt = ([s, a], v) => ({ s, v, al: `${ezDatumR(s)} · ${a.n}`, attr: `data-ezakt="${s}|${esc(a.id)}"` });
    const CS_SZIN = { fut: '#d97706', bri: '#2563eb', usz: '#0d9488', ero: '#7c3aed' };
    const csop = (sport, nev, forras, tartalom, ures) => { sportok.push({ sport, nev, forras, l: tartalom ? gyujt : [], ures }); gyujt = []; return ''; };
    // Egy sportág heti összesített kilométere – a legtöbb km egy héten csempéhez.
    const hetiKm = (l, egys) => { const h = {}; for(const [s, a] of l){ const k = ezHetfo(s), x = h[k] = h[k] || { s: k, v: 0, db: 0 }; x.v = Math.round((x.v + (a.km || 0)) * 10) / 10; x.db++; }
        return Object.values(h).map(x => ({ ...x, al: `${x.s.slice(0, 4) === ma.slice(0, 4) ? '' : x.s.slice(0, 4) + '. '}${ezHetCim(x.s)} · ${x.db} ${egys}`, attr: `data-ezugrik="${x.s}"` })); };

    // Futás
    const fut = sv.filter(([, a]) => EZ_FUTO.includes(a.tip));
    const nincsBe = ezStravaKapcs() && ezRszKell().length ? 'a legjobb idők letöltése folyamatban' : 'még nincs ilyen hosszú futásod';
    let futT = EZ_BE.map(([k, cim]) => csempe(cim, fut.filter(([, a]) => a.be && a.be[k]).map(x => akt(x, x[1].be[k])),
        { ...IDO, mindig: ['k1', 'k5', 'k10'].includes(k), ures: nincsBe })).join('');
    futT += csempe('Leghosszabb futás', fut.map(x => akt(x, x[1].km || 0)), KM);
    futT += csempe('Legtöbb km egy héten', hetiKm(fut, 'futás'), KM);
    futT += csempe('Legnagyobb szint', fut.map(x => akt(x, x[1].emel || 0)), METER);
    const futHtml = csop('fut', 'Futás', 'a Strava legjobb idői szerint', fut.length ? futT : '',
        ezStravaKapcs() ? 'Még nincs futás a Stravából lehúzott időszakban.' : 'Kösd össze a Stravát, és a futásaid legjobb idői (1 km, 5 km, 10 km…) itt jelennek meg.');

    // Kerékpár
    const bri = sv.filter(([, a]) => EZ_STRAVA.bri.includes(a.tip));
    const briT = csempe('Leghosszabb túra', bri.map(x => akt(x, x[1].km || 0)), KM)
        + csempe('Legtöbb km egy héten', hetiKm(bri, 'túra'), KM)
        + csempe('Legjobb átlagsebesség', bri.filter(([, a]) => (a.km || 0) >= 20 && a.sec).map(x => akt(x, Math.round((x[1].m || x[1].km * 1000) / x[1].sec * 36) / 10)),
            { fmt: v => ezKm(v) + ' km/h', delta: (a, b) => '+' + ezKm(a - b) + ' km/h' })
        + csempe('Legnagyobb szint', bri.map(x => akt(x, x[1].emel || 0)), METER)
        + csempe('Legjobb átlagteljesítmény', bri.filter(([, a]) => a.wattMert && (a.sec || 0) >= 1200).map(x => akt(x, x[1].watt || 0)), { fmt: v => v + ' W', delta: (a, b) => `+${a - b} W` });
    const briHtml = csop('bri', 'Kerékpár', 'a Stravából', bri.length ? briT : '', '');

    // Úszás
    const usz = sv.filter(([, a]) => a.tip === 'Swim');
    const uszM = a => a.m || Math.round((a.km || 0) * 1000);
    const uszT = csempe('Leghosszabb úszás', usz.map(x => akt(x, uszM(x[1]))), { fmt: v => v >= 1000 ? ezKm(v / 1000) + ' km' : v + ' m', delta: (a, b) => `+${a - b} m` })
        + csempe('Legjobb 100 m-es tempó', usz.filter(([, a]) => uszM(a) >= 400 && a.sec).map(x => akt(x, Math.round(x[1].sec / (uszM(x[1]) / 100)))), { ...IDO, fmt: v => ezOraPerc(v) + ' /100 m' })
        + csempe('Leghosszabb idő a vízben', usz.map(x => akt(x, x[1].sec || (x[1].perc || 0) * 60)), { fmt: ezOraPerc, delta: (a, b) => '+' + ezOraPerc(a - b) })
        + csempe('Legtöbb úszás egy héten', hetiKm(usz, 'úszás').map(x => ({ ...x, v: Math.round(x.v * 1000) })), { fmt: v => v >= 1000 ? ezKm(v / 1000) + ' km' : v + ' m', delta: (a, b) => `+${a - b} m` });
    const uszHtml = csop('usz', 'Úszás', 'a Stravából', usz.length ? uszT : '', '');

    // Erősítés – a szettnaplóból
    const naplo = ezNaploMind(), sorrend = new Map(ezGyakLista().map((g, i) => [g.id, i]));
    const katSor = new Map(EZ_GYAK_KAT.map(([k], i) => [k, i]));
    const gyKat = gid => katSor.get(ezGyakKat(ezGyak(gid) || (naplo.find(x => x[2].gid === gid) || [])[2])) ?? 99;
    const gidek = [...new Set(naplo.map(x => x[2].gid))].sort((a, b) => gyKat(a) - gyKat(b) || (sorrend.get(a) ?? 999) - (sorrend.get(b) ?? 999));
    let eroT = '';
    for(const gid of gidek){
        const l = naplo.filter(x => x[2].gid === gid), gy = ezGyak(gid), tip = gy ? gy.tip : l[0][2].tip, n = gy ? gy.n : l[0][2].n;
        const c = (s, e, v, al) => ({ s, v, al, attr: `data-ezszerk data-ezd="${s}" data-ezid="${esc(e.id)}"` });
        if(tip === 'sulyism') eroT += csempe(`${n} · 1RM`, l.map(([s, e, g]) => {
            const b = ezKeszSz(g).reduce((a, x) => ezEpley(x.kg, x.ism) > ezEpley(a.kg, a.ism) ? x : a);
            return c(s, e, ezEpley(b.kg, b.ism), `becsült · ${ezKg(b.kg)} kg × ${b.ism || 0} · ${ezDatumR(s)}`);
        }), { fmt: v => ezKg(v) + ' kg', delta: (a, b) => '+' + ezKg(a - b) + ' kg' });
        if(tip === 'ism') eroT += csempe(n, l.map(([s, e, g]) => c(s, e, Math.max(...ezKeszSz(g).map(x => x.ism || 0)), `legtöbb egy szettben · ${ezDatumR(s)}`)),
            { fmt: v => v + ' ism.', delta: (a, b) => `+${a - b} ismétlés` });
        if(tip === 'ido') eroT += csempe(n, l.map(([s, e, g]) => c(s, e, Math.max(...ezKeszSz(g).map(x => x.mp || 0)), ezDatumR(s))),
            { fmt: ezOraPerc, delta: (a, b) => '+' + ezOraPerc(a - b) });
        if(tip === 'tavido') eroT += csempe(n, l.map(([s, e, g]) => { const t = ezKeszSz(g).filter(x => x.mp).sort((a, b) => a.mp - b.mp)[0] || {}; return c(s, e, t.mp || 0, `${t.m || 0} m · ${ezDatumR(s)}`); }), IDO);
    }
    const vol = new Map();
    for(const [s, e, g] of naplo) if(g.tip === 'sulyism'){
        const x = vol.get(e.id) || { s, v: 0, al: `egy edzésen · ${ezDatumR(s)}`, attr: `data-ezszerk data-ezd="${s}" data-ezid="${esc(e.id)}"` };
        x.v += ezKeszSz(g).reduce((n, y) => n + (y.kg || 0) * (y.ism || 0), 0); vol.set(e.id, x);
    }
    eroT += csempe('Legnagyobb volumen', [...vol.values()], { fmt: v => Math.round(v).toLocaleString('hu-HU') + ' kg', delta: (a, b) => '+' + Math.round(a - b).toLocaleString('hu-HU') + ' kg' });
    const eroHtml = csop('ero', 'Erősítés', 'a szettnaplód szerint', eroT,
        'Még nincs rögzített szetted. Erősítő edzésnél nyomd meg az „Edzés indítása” gombot, és írd be a súlyokat, ismétléseket – a csúcsaid itt jelennek meg.');

    // Strava-adatok állapota
    let svSav = '';
    if(ezStravaKapcs()){
        const kell = ezRszKell().length, tort = ezAdat.strava.tortenet;
        svSav = `<div class="card ez-cs-sv">
            <div><b>${tort ? `Strava-edzéseid ${esc(ezDatumR(tort))} óta${ezAdat.strava.elso && tort <= ezAdat.strava.elso ? ' – az elsőtől mind megvan' : ''}` : 'Most csak az elmúlt 5 hét Strava-edzései vannak meg'}</b>
                <span>${ezTortFut ? esc(ezTortFut) : ezRszFut ? `A futások legjobb idejeinek letöltése… még ${kell} futás.` : ezRszUz ? '' : kell ? `${kell} futás legjobb ideje még nincs letöltve.` : 'Minden futás legjobb ideje letöltve.'}</span>
                ${ezRszUz ? `<span class="hiba">${esc(ezRszUz)}</span>` : ''}</div>
            <div class="g">${!ezTortFut && !(tort && ezAdat.strava.elso && tort <= ezAdat.strava.elso) ? `<button type="button" class="ez-sv-gomb" data-ezsvtort>${tort ? 'Minden korábbi Strava-edzés lehúzása' : 'Korábbi Strava-edzések lehúzása (mind)'}</button>` : ''}
                ${kell && !ezRszFut && !ezTortFut ? '<button type="button" class="ez-link" data-ezrszfoly>Folytatás</button>' : ''}</div></div>`;
    }
    // --- rajz ---
    const NEV = { fut: 'Futás', bri: 'Kerékpár', usz: 'Úszás', ero: 'Erősítés' };
    const vanL = sportok.filter(x => x.l.some(e => !e.ures));
    if(!vanL.length && !sportok.some(x => x.l.length))
        return svSav + (window.evTortenetGomb ? evTortenetGomb('edzes') : '') + `<div class="card ez-ures">Még nincs csúcsod ebben az időszakban.</div>`;
    // legutóbbi új csúcsok: az elmúlt 60 napban megdöntött (volt előző) csúcsok, időrendben
    const uj60 = ezPlusz(ma, -59);
    const ujak = sportok.flatMap(x => x.l.filter(e => e.friss && e.r.s >= uj60).map(e => ({ ...e, sport: x.sport })))
        .sort((a, b) => b.r.s.localeCompare(a.r.s)).slice(0, 12);
    const ujSav = ujak.length ? `<section class="card ezcs-ujak"><h4>Legutóbbi új csúcsok</h4><div class="ezcs-idov">${ujak.map(e =>
        `<button type="button" class="ezcs-e" style="--c:${CS_SZIN[e.sport]}" ${e.r.attr}><span>${esc(ezDatumR(e.r.s))} · ${NEV[e.sport]}</span>
            <b>${esc(e.cim)} · ${esc(e.o.fmt(e.r.v))}</b><i>${esc(e.jav)}</i></button>`).join('')}</div></section>` : '';
    const lathato = sportok.filter(x => x.l.length);
    if(!lathato.some(x => x.sport === ezCsSport)) ezCsSport = (vanL[0] || lathato[0] || {}).sport || '';
    const fulek = lathato.length > 1 ? `<div class="ezcs-fulek" role="tablist">${lathato.map(x =>
        `<button type="button" role="tab" class="${x.sport === ezCsSport ? 'on' : ''}" aria-selected="${x.sport === ezCsSport}" data-ezcssport="${x.sport}"><i style="background:${CS_SZIN[x.sport]}"></i>${x.nev}</button>`).join('')}</div>` : '';
    const valaszt = lathato.find(x => x.sport === ezCsSport);
    let tartalom = '';
    if(valaszt){
        // trófeák: futásnál az 1 / 5 / 10 km, máshol az első három csúcs
        const tro = valaszt.sport === 'fut' ? valaszt.l.filter(e => ['1 km', '5 km', '10 km'].includes(e.cim)) : valaszt.l.filter(e => !e.ures).slice(0, 3);
        const tobbi = valaszt.l.filter(e => !tro.includes(e));
        const erem = e => e.cim.length <= 6 ? `<span class="ezcs-erem">${esc(e.cim)}</span>` : `<span class="ezcs-erem ik">${ezIk(valaszt.sport, '', valaszt.n)}</span>`;
        const trofea = e => e.ures
            ? `<div class="card ezcs-tro ures">${erem(e)}<b>—</b><span class="d">${esc(e.ures)}</span></div>`
            : `<button type="button" class="card ezcs-tro" ${e.r.attr}>${e.uj ? '<span class="ujj">ÚJ</span>' : ''}${erem(e)}${e.cim.length > 6 ? `<span class="c">${esc(e.cim)}</span>` : ''}
                <b>${esc(e.o.fmt(e.r.v))}</b><span class="d">${esc(e.r.al)}</span>${e.jav ? `<span class="j${e.javult ? '' : ' m'}">${esc(e.jav)}</span>` : ''}</button>`;
        const sor = e => e.ures
            ? `<div class="ezcs-sor ures"><span class="c">${esc(e.cim)}</span><span class="d">${esc(e.ures)}</span><span class="v">—</span></div>`
            : `<button type="button" class="ezcs-sor" ${e.r.attr}><span class="c">${esc(e.cim)}${e.uj ? ' <span class="ujj">ÚJ</span>' : ''}</span><span class="d">${esc(e.r.al)}</span>
                <span class="v">${esc(e.o.fmt(e.r.v))}${e.jav ? `<small class="${e.javult ? '' : 'm'}">${esc(e.jav)}</small>` : ''}</span></button>`;
        tartalom = `<div class="ezcs-sport" style="--c:${CS_SZIN[valaszt.sport]}">
            ${tro.length ? `<div class="ezcs-polc">${tro.map(trofea).join('')}</div>` : ''}
            ${tobbi.length ? `<div class="card ezcs-lista"><div class="ezcs-lcim">${esc(valaszt.nev)} · ${esc(valaszt.forras)}</div>${tobbi.map(sor).join('')}</div>` : ''}
            ${!valaszt.l.length && valaszt.ures ? `<div class="card ez-ures">${esc(valaszt.ures)}</div>` : ''}</div>`;
    } else tartalom = sportok.filter(x => x.ures).map(x => `<div class="card ez-ures">${esc(x.ures)}</div>`).join('');
    return svSav + ujSav + fulek + (window.evTortenetGomb ? evTortenetGomb('edzes') : '') + tartalom;
}

// ---- Strava ----
function ezSzinkIdo(){
    const t = ezAdat.strava && Date.parse(ezAdat.strava.utolsoSzinkron || '');
    if(!t) return 'még nem volt';
    const d = new Date(t), ora = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    return ezS(d) === ezMa() ? `ma ${ora}` : `${ezRovidD(ezS(d))} ${ora}`;
}
function ezHibaSzoveg(e){
    const m = String((e && e.message) || e || '');
    return m || 'ismeretlen hiba';
}
// A Strava-belépés: a Strava visszairányít ide ?code=…&scope=…&state=… paraméterekkel.
function ezStravaIndit(){
    const state = 'sfsv' + Math.random().toString(36).slice(2, 12);
    try { sessionStorage.setItem('sf_strava_state', state); } catch(e){}
    location.href = 'https://www.strava.com/oauth/authorize?' + new URLSearchParams({
        client_id: EZ_STRAVA_CLIENT_ID, response_type: 'code', redirect_uri: location.origin + location.pathname,
        approval_prompt: 'auto', scope: 'read,activity:read_all', state });
}
let ezSzinkronFut = false;
async function ezStravaSzinkron(kezi){
    if(ezSzinkronFut || !ezStravaKapcs() || typeof window.sfStravaHivas !== 'function') return;
    const utolso = Date.parse(ezAdat.strava.utolsoSzinkron || '') || 0;
    if(!kezi && Date.now() - utolso < 10 * 60 * 1000) return;
    ezSzinkronFut = true;
    if(kezi){ ezUz = { t: 'Szinkron a Stravával…' }; renderEdz(); }
    const ma = ezMa();
    try {
        const r = await window.sfStravaHivas('stravaSzinkron', { tol: ezPlusz(ma, -35), ig: ma });
        await ezSvBeolvaszt(r.napok);
        ezAdat.strava = { ...ezAdat.strava, utolsoSzinkron: r.utolsoSzinkron };
        ezMent('strava');
        ezUz = kezi ? { t: `Szinkron kész: ${r.db} Strava-aktivitás az elmúlt 5 hétből.` } : null;
    } catch(e){ ezUz = { t: 'A Strava-szinkron nem sikerült: ' + ezHibaSzoveg(e), hiba: true }; }
    ezSzinkronFut = false;
    renderEdz();
}
// A lehúzott napok felülírják a korábbiakat (egy nap üres listája is
// információ: aznap nem volt aktivitás); a többi nap marad. Amit egy
// aktivitásról külön kértünk le (legjobb idők, kalória, leírás), az a
// felülírás után is megmarad.
async function ezSvBeolvaszt(uj){
    const evek = {};
    for(const [nap, l] of Object.entries(uj || {})) if(/^\d{4}-\d{2}-\d{2}$/.test(nap) && Array.isArray(l)) (evek[nap.slice(0, 4)] ||= {})[nap] = l;
    for(const [ev, napok] of Object.entries(evek)){
        const k = 'sv' + ev, d = await ezBetolt(k);
        for(const [nap, l] of Object.entries(napok)){
            const regi = new Map((d.napok[nap] || []).map(a => [a.id, a]));
            d.napok[nap] = l.map(a => {
                const r = regi.get(a.id); if(!r || !r.rsz) return a;
                const x = { ...a }; EZ_RSZ_MEZO.forEach(m => { if(r[m] !== undefined) x[m] = r[m]; }); return x;
            });
        }
        d.frissitve = new Date().toISOString(); ezMent(k);
    }
}
async function ezStravaLe(){
    if(!confirm('Leválasztod a Strava-fiókodat? A Strava-igazolások eltűnnek a naptárból, a kézi jelöléseid megmaradnak.')) return;
    try {
        await window.sfStravaHivas('stravaLevalaszt', {});
        ezAdat.strava = {}; ezMent('strava');
        ezUz = { t: 'A Strava leválasztva.' };
    } catch(e){ ezUz = { t: 'A leválasztás nem sikerült: ' + ezHibaSzoveg(e), hiba: true }; }
    renderEdz();
}
// Visszatérés a Stravától: a paramétereket azonnal levesszük a címsorról (a
// kód egyszer használható, ne maradjon a böngésző előzményeiben), és ha a
// belépés megvan, a szerverrel tokenre cseréltetjük.
(function(){
    const q = new URLSearchParams(location.search);
    const state = q.get('state') || '';
    if(!state.startsWith('sfsv')) return;
    let vart = '';
    try { vart = sessionStorage.getItem('sf_strava_state') || ''; sessionStorage.removeItem('sf_strava_state'); } catch(e){}
    history.replaceState(null, '', location.pathname + (window.sfEletMod ? '?app=elet' : '') + location.hash);
    window.__ezStravaVissza = state !== vart ? { hiba: 'A Strava válasza nem ehhez a belépéshez tartozik – indítsd újra az összekötést.' }
        : q.get('error') ? { hiba: q.get('error') === 'access_denied' ? 'A Strava-hozzáférést nem engedélyezted.' : 'Strava-hiba: ' + q.get('error') }
        : { code: q.get('code') || '', scope: q.get('scope') || '' };
})();
function ezStravaVisszaFeldolgoz(){
    const v = window.__ezStravaVissza; if(!v) return;
    if(!window.sfCurrentUser || typeof window.sfStravaHivas !== 'function'){ setTimeout(ezStravaVisszaFeldolgoz, 300); return; }
    window.__ezStravaVissza = null;
    const menu = document.querySelector('.nav a[data-page="edzes"]'); if(menu) menu.click();
    if(v.hiba){ ezUz = { t: v.hiba, hiba: true }; renderEdz(); return; }
    ezUz = { t: 'A Strava összekötése folyamatban…' }; renderEdz();
    window.sfStravaHivas('stravaCsatol', { code: v.code, scope: v.scope })
        .then(p => {
            ezAdat.strava = p; ezMent('strava');
            ezUz = { t: `Strava összekötve: ${p.nev}. Most lehúzom az elmúlt 5 hét edzéseit…` };
            return ezStravaSzinkron(true);
        })
        .catch(e => { ezUz = { t: 'A Strava összekötése nem sikerült: ' + ezHibaSzoveg(e), hiba: true }; renderEdz(); });
}
ezStravaVisszaFeldolgoz();

window.sfShowEdzes = function(){
    ezCacheEllenor();
    for(const k of ezHiba) delete ezAdat[k];   // ami legutóbb nem jött le, azt most újra megpróbáljuk
    ezHiba.clear();
    ezTab = 'ma'; ezHet = ezHetfo(ezMa()); ezHo = ezMa().slice(0, 7); ezRszAutoVolt = false;
    renderEdz().then(() => {
        ezStravaSzinkron(false);
        // Megnyitáskor legfeljebb 2 percenként egyeztetünk a Google Naptárral (a naptárban
        // végzett módosítások így hamar átjönnek).
        if(Date.now() - ezGcUtolso > 120000) ezGcSzinkron(false).then(() => { if(!ezGcAllapot) return; const k = document.getElementById('ezGcAll'); if(k) k.textContent = ezGcAllapot; else if(ezGcNaptar()) renderEdz(); });
    });
};
// Ha a Naptár appból visszaváltasz, és az Edzések látszik, a naptár változásai rögtön átjönnek.
document.addEventListener('visibilitychange', () => {
    if(document.hidden || !prvLap('edzes') || Date.now() - ezGcUtolso < 60000) return;
    ezGcSzinkron(false).then(() => { const k = document.getElementById('ezGcAll'); if(k) k.textContent = ezGcAllapot; });
});
(function(){
    const page = document.getElementById('page-edzes'); if(!page) return;
    page.addEventListener('input', e => { if(e.target.matches('[data-ezgykeres]')){ ezGyKeres = e.target.value; ezGySzur(); } });
    page.addEventListener('keydown', e => {
        if((e.key === 'Enter' || e.key === ' ') && e.target.matches('div[data-ezvszerk]')){ e.preventDefault(); ezVersenyModal(e.target.dataset.ezvszerk); }
        if((e.key === 'Enter' || e.key === ' ') && e.target.matches('div[data-ezugrik]')){ e.preventDefault(); e.target.click(); }
    });
    page.addEventListener('change', e => {
        if(e.target.matches('[data-ezvjel]')){ ezVersJelValt(e.target.dataset.ezvjel, e.target.checked); return; }
        if(e.target.matches('[data-ezsabcsop]')){ ezSabCsop = e.target.value; store.save('sf_ez_sab_csop', ezSabCsop); renderEdz(); return; }
        if(e.target.matches('[data-ezgcido]')){
            const n = ezGcNaptar(); if(!n || !n.id) return;
            const ido = ezIdoOk(e.target.value) || EZ_GC_ALAPIDO;
            e.target.value = ido;
            if(ido === (n.ido || EZ_GC_ALAPIDO)) return;
            ezAdat.torzs.naptar = { ...n, ido }; ezMent('torzs'); ezGcIdozit();
        }
    });
    // Húzás a havi naptárban (Áttekintés): edzés másik napra, sablon egy napra.
    const huzCelTisztit = () => page.querySelectorAll('.huz-cel').forEach(x => x.classList.remove('huz-cel'));
    page.addEventListener('dragstart', e => {
        const m = e.target.closest && e.target.closest('[data-ezdrag]'), sb = e.target.closest && e.target.closest('[data-ezsabhuz]');
        if(!m && !sb) return;
        if(m){ const [d, id] = m.dataset.ezdrag.split('|'); ezHuz = { tip: 'mozg', d, id }; }
        else ezHuz = { tip: 'sab', id: sb.dataset.ezsabhuz };
        e.dataTransfer.effectAllowed = ezHuz.tip === 'sab' ? 'copy' : 'move';
        try { e.dataTransfer.setData('text/plain', ezHuz.tip === 'sab' ? ezHuz.id : ezHuz.d + '|' + ezHuz.id); } catch(err){}
        (m || sb).classList.add('huz-forras');
        page.classList.add('ez-huzas');
    });
    page.addEventListener('dragover', e => {
        const c = ezHuz && e.target.closest('[data-ezdrop]'); if(!c) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = ezHuz.tip === 'sab' ? 'copy' : 'move';
        if(!c.classList.contains('huz-cel')){ huzCelTisztit(); c.classList.add('huz-cel'); }
    });
    page.addEventListener('dragleave', e => {
        const c = e.target.closest('[data-ezdrop]');
        if(c && !c.contains(e.relatedTarget)) c.classList.remove('huz-cel');
    });
    page.addEventListener('drop', e => {
        const c = ezHuz && e.target.closest('[data-ezdrop]'); if(!c) return;
        e.preventDefault();
        const h = ezHuz, hova = c.dataset.ezdrop; ezHuz = null; huzCelTisztit();
        if(h.tip === 'mozg') ezAthelyez(h.d, h.id, hova); else ezSablonNapra(h.id, hova);
    });
    page.addEventListener('dragend', () => {
        ezHuz = null; huzCelTisztit(); page.classList.remove('ez-huzas');
        page.querySelectorAll('.huz-forras').forEach(x => x.classList.remove('huz-forras'));
    });
    page.addEventListener('click', async e => {
        if(e.target.closest('.ez-jel, .ez-kiirt-l')) return;
        const kf = e.target.closest('[data-ezkiirt]'); if(kf){ ezKiirtFelvesz(+kf.dataset.ezkiirt); return; }
        const ks = e.target.closest('[data-ezkiirtsp]'); if(ks){ ezKiirtSport = ks.dataset.ezkiirtsp; store.save('sf_ez_kiirt_sp', ezKiirtSport); renderEdz(); return; }
        if(e.target.closest('[data-ezgcval]')){ ezGcValaszt(); return; }
        const fk = e.target.closest('[data-ezfelk]'); if(fk){ const v = (ezAdat.torzs.versenyek || []).find(x => x.id === fk.dataset.ezfelk); if(v) ezFelkModal(v); return; }
        if(e.target.closest('[data-ezgcszink]')){ const k = document.getElementById('ezGcAll'); if(k) k.textContent = 'Szinkron folyamatban…'; ezGcSzinkron(true); return; }
        if(e.target.closest('[data-ezgcki]')){
            if(!confirm('Kikapcsolod a Google Naptár szinkront? A naptárban már bent lévő edzések ott maradnak.')) return;
            ezAdat.torzs.naptar = { ki: true }; ezMent('torzs'); renderEdz(); return;
        }
        const hn = e.target.closest('[data-ezhetnap]');
        if(hn){
            const n = hn.dataset.ezhetnap;
            ezHetMod = ezHetMod === 'nap' && ezHetNap === n ? '' : 'nap';
            ezHetNap = n; store.save('sf_ez_hetmod2', ezHetMod); renderEdz(); return;
        }
        if(e.target.closest('[data-ezkapcs]')){ ezKapcsNyit = !e.target.closest('details').open; return; }
        const t = e.target.closest('[data-eztab]');
        if(t){ if(t.dataset.eztab === 'eg'){ if(typeof prvMenj === 'function') prvMenj('egeszseg'); return; }
            ezTab = t.dataset.eztab === 'meres' ? 'ma' : t.dataset.eztab; renderEdz(); return; }
        const l = e.target.closest('[data-ezlep]');
        if(l){
            const n = +l.dataset.ezlep;
            if(ezTab === 'ma') ezHet = n ? ezPlusz(ezHet, 7 * n) : ezHetfo(ezMa());
            else ezHo = n ? pzHoLep(ezHo, n) : ezMa().slice(0, 7);
            renderEdz(); return;
        }
        const j = e.target.closest('[data-ezjel]');
        if(j){ ezJelol(j.dataset.ezd, j.dataset.ezid, j.dataset.ezjel); return; }
        const sz = e.target.closest('[data-ezszerk]');
        if(sz){ ezTetelModal(sz.dataset.ezd, sz.dataset.ezid); return; }
        const u = e.target.closest('[data-ezuj]');
        if(u){ ezUjModal(u.dataset.ezuj); return; }
        const tv = e.target.closest('[data-eztervez]');
        if(tv){ ezUjModal(ezMa(), tv.dataset.eztervez); return; }
        const ss = e.target.closest('[data-ezsabszerk]');
        if(ss){ ezSablonModal(ss.dataset.ezsabszerk); return; }
        if(e.target.closest('[data-ezsabuj]')){ ezSablonModal(null); return; }
        const pr = e.target.closest('[data-ezprog]');
        if(pr){ const [a, b] = ezProgramHozzaad(pr.dataset.ezprog);
            ezUz = { t: `${a} sablon${b ? ` és ${b} új gyakorlat` : ''} hozzáadva. A Tervezés gombbal vagy a Heti tervben teszed őket napokra.` };
            ezSabFul = 'sab'; store.save('sf_ez_sab_ful', 'sab'); renderEdz(); return; }
        const pt = e.target.closest('[data-ezprogtorol]');
        if(pt){ const p = EZ_PROGRAMOK.find(x => x.id === pt.dataset.ezprogtorol);
            if(!p || !confirm(`Eltávolítod a(z) „${p.n}” sablonjait? A gyakorlatok és a már betervezett vagy rögzített edzések megmaradnak.`)) return;
            ezAdat.torzs.sablonok = ezAdat.torzs.sablonok.filter(s => s.prog !== p.id); ezMent('torzs'); renderEdz(); return; }
        const inf = e.target.closest('[data-ezinfo]');
        if(inf){ const w = inf.parentElement, ny = !w.classList.contains('nyitva');
            ezTipZar();
            if(ny){ w.classList.add('nyitva'); inf.setAttribute('aria-expanded', 'true'); } return; }
        if(e.target.closest('.ez-tip') && !e.target.closest('[data-ezgytip]')) return;
        const gt = e.target.closest('[data-ezgytip]');
        if(gt){ ezGyTip = gt.dataset.ezgytip; gt.parentElement.querySelectorAll('[data-ezgytip]').forEach(b => b.classList.toggle('on', b === gt)); ezGySzur(); ezTipZar(); return; }
        const tf = e.target.closest('[data-eztarfel]');
        if(tf){ const t = EZ_TAR_LISTA.find(x => x.id === tf.dataset.eztarfel); if(t){ ezTarSablonba(t); renderEdz(); } return; }
        const sf = e.target.closest('[data-ezsabful]');
        if(sf){ ezSabFul = sf.dataset.ezsabful; store.save('sf_ez_sab_ful', ezSabFul); renderEdz(); return; }
        const ssp = e.target.closest('[data-ezsabsport]');
        if(ssp){ ezSabSport = ssp.dataset.ezsabsport; renderEdz(); return; }
        const sny = e.target.closest('[data-ezsabnyit]');
        if(sny){ ezSabReszlet(sny.dataset.ezsabnyit); return; }
        const pt2 = e.target.closest('[data-ezprogterv]');
        if(pt2){ ezProgTervModal(pt2.dataset.ezprogterv); return; }
        const pm = e.target.closest('[data-ezprogmutat]');
        if(pm){ ezSabFul = 'sab'; ezSabCsop = 'forras'; ezSabSport = ''; store.save('sf_ez_sab_ful', 'sab'); store.save('sf_ez_sab_csop', 'forras'); renderEdz();
            const cs = [...document.querySelectorAll('.ez-kcs-fej b')].find(b => b.textContent === (EZ_PROGRAMOK.find(p => p.id === pm.dataset.ezprogmutat) || {}).n);
            if(cs) cs.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
        const sm = e.target.closest('[data-ezsabmenu]');
        if(sm){ ezSabMenu(sm, sm.dataset.ezsabmenu); return; }
        const gm = e.target.closest('[data-ezgymenu]');
        if(gm){ ezGyMenu(gm, gm.dataset.ezgymenu); return; }
        if(e.target.closest('[data-ezvuj]')){ ezVersenyModal(null); return; }
        const vsz = e.target.closest('[data-ezvszerk]');
        if(vsz){ ezVersenyModal(vsz.dataset.ezvszerk); return; }
        if(e.target.closest('[data-ezhet]')){ ezHetModal(); return; }
        if(e.target.closest('[data-ezauto]')){ ezAutoModal(); return; }
        const ug = e.target.closest('[data-ezugrik]');
        if(ug && typeof ezFulCsop === 'function' && ezFulCsop() === 'terv'){ await ezTvNapValaszt(ug.dataset.ezugrik); return; }
        if(ug){ ezHet = ezHetfo(ug.dataset.ezugrik); ezStSel = ug.dataset.ezugrik; ezTab = 'ma'; await renderEdz(); if(!matchMedia('(min-width:1061px)').matches) window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
        const hl2 = e.target.closest('[data-ezholep]'); if(hl2){ ezHo = pzHoLep(ezHo, +hl2.dataset.ezholep); renderEdz(); return; }
        const akt = e.target.closest('[data-ezakt]');
        if(akt){ const [d, i] = akt.dataset.ezakt.split('|'); ezAktModal(d, i); return; }
        if(e.target.closest('[data-ezsvcsat]')){ ezStravaIndit(); return; }
        if(e.target.closest('[data-ezsvszink]')){ ezStravaSzinkron(true); return; }
        if(e.target.closest('[data-ezsvle]')){ ezStravaLe(); return; }
        const rg = e.target.closest('[data-ezrog]');
        if(rg){ const [d, i] = rg.dataset.ezrog.split('|'); ezRogzito(d, i); return; }
        const ci = e.target.closest('[data-ezcsido]');
        if(ci){ ezCsIdo = ci.dataset.ezcsido; renderEdz(); return; }
        const csp = e.target.closest('[data-ezcssport]');
        if(csp){ ezCsSport = csp.dataset.ezcssport; renderEdz(); return; }
        const gsz = e.target.closest('[data-ezgyszerk]');
        if(gsz){ ezGyakModal(gsz.dataset.ezgyszerk); return; }
        const gin = e.target.closest('[data-ezgyinfo]');
        if(gin){ ezGyakAdatlap(gin.dataset.ezgyinfo); return; }
        const gyu = e.target.closest('[data-ezgyuj]');
        if(gyu){ ezGyakModal(null, gyu.dataset.ezgyuj || ''); return; }
        if(e.target.closest('[data-ezsvtort]')){ ezStravaTortenet(); return; }
        if(e.target.closest('[data-ezrszfoly]')){ ezRszFolyamat(4); return; }
        if(e.target.closest('[data-ezuzx]')){ ezUz = null; renderEdz(); return; }
        if(e.target.closest('[data-ezmment]')){ if(ezMeresMent()) renderEdz(); return; }
        const md = e.target.closest('[data-ezmdel]');
        if(md){ if(!confirm('Törlöd ezt a mérést?')) return; ezAdat.torzs.meresek = ezMeresek().filter(x => x.d !== md.dataset.ezmdel); ezMent('torzs'); renderEdz(); return; }
        if(e.target.closest('[data-ezmcel]')){
            const v = prompt('Célsúly (kg) – üresen hagyva törlöd:', ezAdat.torzs.sulyCel ? ezMKg(ezAdat.torzs.sulyCel) : '');
            if(v === null) return;
            const n = ezSzam(v); if(n) ezAdat.torzs.sulyCel = Math.round(n * 10) / 10; else delete ezAdat.torzs.sulyCel;
            ezMent('torzs'); renderEdz(); return;
        }
    });
})();

// A modul-script hívja meg, amikor a vezető "ránézés" nézetet vált (vagy
// visszavált a sajátjára) – a Havi/Éves terv (uid szerint kulcsolva) és a
// belőlük épülő kártyák újratöltése a most megtekintett emberhez.
window.sfOnViewSwitch = function(){
    const hp=document.getElementById('page-havi');
    const ep=document.getElementById('page-eves');
    const sp=document.getElementById('page-struktura');
    const rf=document.getElementById('sideViewFeladatok');
    if(hp && !hp.hidden) renderHavi();
    if(ep && !ep.hidden) renderEves();
    if(sp && !sp.hidden && typeof window.sfShowStruktura === 'function') window.sfShowStruktura();
    if(rf && !rf.hidden && typeof window.sfShowRailFeladatok === 'function') window.sfShowRailFeladatok();
    const ez=document.getElementById('page-edzes');
    if(ez && !ez.hidden) renderEdz();
    updateHaviEgysegCard();
    renderPlan();
    // A ránézés a munkatárs menüjét is mutassa (az ő letiltott oldalai nélkül).
    if(typeof window.sfApplyPageAccess === 'function') window.sfApplyPageAccess();
};
/* =====================================================================
   PRIVÁT: MA (kezdőlap) · SZOKÁSOK · FONTOS EMBEREK · TESTSÚLY
   A Ma oldal nem tárol semmit: a meglévő modulokból rakja össze a napot.
   A szokások és az emberek a privat/{uid}_{kulcs} dokumentumban vannak –
   szigorúan a gazdájáé, mint a privát célok. A testsúly az edzésnapló
   törzsében (edzes/{uid}_torzs → meresek), az edzések mellett.
   ===================================================================== */

// ---- közös privát tároló ----
const PRV = {};
const prvHiba = new Set();
let prvUid = null;
const prvKulcs = k => `sf_priv_${ezUid()}_${k}`;
function prvCache(){ if(prvUid !== ezUid()){ for(const k in PRV) delete PRV[k]; prvHiba.clear(); prvKesik.clear(); prvToltes = {}; prvUid = ezUid(); } }
const PRV_ALAP = { beall: () => ({}), gardrob: () => ({ lista: [] }), sablonok: () => ({ lista: [] }), prezik: () => ({ lista: [] }), idd: () => ({ tud: {} }), gst: () => ({ kesz: {} }), tudastar: () => ({ sz: [] }), csapatterv: () => ({ honapok: {}, tagok: [], rejtett: [], rekordok: [] }), onismeret: () => ({ kerek: [], hawk: [] }), mentesek: () => ({ lista: [] }), szabalyok: () => ({ temak: [], lista: [] }), kiszemelt: () => ({ lista: [] }), teendok: () => ({ lista: [] }), szokasok: () => ({ lista: [], napok: {} }), emberek: () => ({ lista: [] }), konyvek: () => ({ lista: [], cel: {} }), naplo: () => ({ napok: {} }) };
const prvUj = (k, adat) => Object.assign((PRV_ALAP[k] || (/^nl\d{4}$/.test(k) ? () => ({ bej: [] }) : () => ({})))(), adat && typeof adat === 'object' ? adat : {});
// Lassú szervernél a helyi másolattal dolgozunk (lásd SF_VAR_MS); ezek a kulcsok addig csak
// helyben mentődnek. Ugyanazt a kulcsot egyszerre csak egyszer kérjük le.
const prvKesik = new Set();
let prvToltes = {};
const prvNemFriss = k => prvHiba.has(k) || prvKesik.has(k);
function prvBetolt(k){
    prvCache();
    // a Feladatok (teendok) a Google Tasksba költözés után onnan élnek – lásd tdGtKapu (11-privat.js)
    const kapu = k === 'teendok' && typeof window.tdGtKapu === 'function' ? window.tdGtKapu : (x => x);
    if(PRV[k]) return Promise.resolve(PRV[k]).then(kapu);
    return (prvToltes[k] || (prvToltes[k] = prvBetoltSzerverrol(k).finally(() => { delete prvToltes[k]; }))).then(kapu);
}
// Közös kulcsok: nem a saját privát dokumentumban, hanem a csapat közös config/{k} dokumentumában
// élnek – mindenki ugyanazt látja, írni csak az admin tud. Első betöltéskor az admin eddigi saját
// példánya lesz a közös (átköltözés).
const PRV_KOZOS = new Set(['tudastar']);
async function prvKozosBetolt(k){
    const kie = prvUid, kulcs = 'sf_kozos_' + k;
    let v = null, ok = false;
    try { v = await window.sfGetConfigDoc(k); ok = true; } catch(e){ console.warn('Közös adat betöltése sikertelen:', k, e); }
    const ures = x => !x || (k === 'tudastar' && !(Array.isArray(x.sz) && x.sz.length));
    if(ok && ures(v) && window.sfIsAdmin && typeof window.sfGetPrivatStrict === 'function'){
        const r = await sfEredmeny(window.sfGetPrivatStrict(ezUid(), k));
        if(r.ok && !ures(r.v)){ v = r.v; window.sfSaveConfigDoc(k, JSON.parse(JSON.stringify(v))).catch(e => pzHibaJelzes('A közös mentés nem sikerült', e)); }
    }
    if(!ok) v = store.load(kulcs, null);
    const obj = prvUj(k, v); store.save(kulcs, obj);
    if(kie === prvUid) PRV[k] = obj;
    if(!ok) prvKesik.add(k); else prvKesik.delete(k);
    return obj;
}
async function prvBetoltSzerverrol(k){
    if(PRV_KOZOS.has(k) && typeof window.sfGetConfigDoc === 'function') return prvKozosBetolt(k);
    const kie = prvUid;
    let adat = store.load(prvKulcs(k), null);
    const uid = ezUid();
    if(uid && typeof window.sfGetPrivatStrict === 'function'){
        const szerver = sfEredmeny(window.sfGetPrivatStrict(uid, k));
        const r = adat ? await sfVarakozik(szerver) : await szerver;
        if(!r){
            const obj = prvUj(k, adat);
            if(kie !== prvUid) return obj;
            PRV[k] = obj; prvKesik.add(k);
            const pill = JSON.stringify(obj);
            szerver.then(r2 => {
                if(kie !== prvUid || PRV[k] !== obj) return;
                prvKesik.delete(k);
                if(!r2.ok){ prvHibaJel(k, pill); console.warn('Privát adat betöltése sikertelen:', k, r2.e); return; }
                prvHiba.delete(k);
                if(obj._gtKesz) return;   // Google Tasks módban a lista nem innen jön – nincs mit összefésülni
                if(!r2.v){ if(JSON.stringify(obj) !== pill) prvMent(k); return; }
                const m = sfKesoBeolvaszt(obj, pill, prvUj(k, r2.v));
                if(m === 'fesult') prvMent(k); else if(m) sfHelyiMasolat(prvKulcs(k), obj);
            });
            return obj;
        }
        if(r.ok){ if(r.v) adat = r.v; sfHelyiMasolat(prvKulcs(k), adat || {}); prvHiba.delete(k); }
        else { prvHiba.add(k); console.warn('Privát adat betöltése sikertelen:', k, r.e); }
    }
    const obj = prvUj(k, adat);
    if(kie !== prvUid) return obj;
    PRV[k] = obj;
    if(prvHiba.has(k)) prvHibaJel(k, JSON.stringify(obj));
    return obj;
}
// Ha egy kulcs nem jött le a szerverről (pl. pillanatnyi hálózati hiba az app megnyitásakor),
// nem maradunk örökre „csak helyben” módban: újrapróbáljuk (netre visszatéréskor, az appba
// visszalépéskor és időnként), és sikerkor a közben tett helyi módosításokat összefésüljük.
const prvHibaPill = {};
let prvUjraT = 0, prvUjraDb = 0;
function prvHibaJel(k, pill){ prvHiba.add(k); prvHibaPill[k] = pill; prvUjraIdozit(); }
function prvUjraIdozit(){ clearTimeout(prvUjraT); if(prvUjraDb < 12) prvUjraT = setTimeout(prvUjraprobal, Math.min(60000, 4000 * (prvUjraDb + 1))); }
async function prvUjraprobal(){
    clearTimeout(prvUjraT);
    const uid = ezUid(), kie = prvUid; if(!uid || !prvHiba.size || typeof window.sfGetPrivatStrict !== 'function') return;
    prvUjraDb++;
    for(const k of [...prvHiba]){
        const r = await sfEredmeny(window.sfGetPrivatStrict(uid, k));
        if(kie !== prvUid || !r.ok) continue;
        const obj = PRV[k]; prvHiba.delete(k);
        const pill = prvHibaPill[k]; delete prvHibaPill[k];
        if(!obj || obj._gtKesz) continue;
        if(!r.v){ if(pill && JSON.stringify(obj) !== pill) prvMent(k); sfKesoFrissit(); continue; }
        const m = sfKesoBeolvaszt(obj, pill || JSON.stringify(obj), prvUj(k, r.v));
        if(m === 'fesult') prvMent(k); else sfHelyiMasolat(prvKulcs(k), obj);
        sfKesoFrissit();
    }
    if(prvHiba.size) prvUjraIdozit(); else prvUjraDb = 0;
}
window.addEventListener('online', () => { prvUjraDb = 0; prvUjraprobal(); });
document.addEventListener('click', e => { if(e.target.closest('[data-prvujra]')){ prvUjraDb = 0; prvUjraprobal(); } });
document.addEventListener('visibilitychange', () => { if(!document.hidden && prvHiba.size){ prvUjraDb = 0; prvUjraprobal(); } });
// Ha a szerverről nem jött le, csak helyben mentünk – különben egy üres/régi
// példánnyal írnánk felül azt, ami a szerveren van.
function prvMent(k){
    let adat = PRV[k]; if(!adat) return;
    // Google Tasks módban a feladatlista a Google-be megy (szinkron), a Firestore-ba csak a beállítások
    // és a költözés előtti lista (tartalék) – a Google-ből épített lista sosem írja felül.
    if(k === 'teendok' && adat._gtKesz && typeof window.tdGtMent === 'function'){
        window.tdGtMent(adat);
        const ment = Object.assign({}, adat, { lista: adat._tartalek || [] }); delete ment._tartalek; delete ment._gtKesz;
        adat = ment;
    }
    if(k === 'prezik' && typeof pziKozosFigyel === 'function'){
        pziKozosFigyel();
        // a saját dokumentumba csak a saját prezentációk kerülnek – a sablonok a közös helyen vannak
        const sajat = { ...adat }; delete sajat.sablonok; delete sajat.rejtettSablonok;
        store.save(prvKulcs(k), sajat);
        const uid = ezUid();
        if(uid && !prvHiba.has(k) && !prvKesik.has(k) && typeof window.sfSavePrivat === 'function')
            window.sfSavePrivat(uid, k, JSON.parse(JSON.stringify(sajat))).catch(e => pzHibaJelzes('A mentés a szerverre nem sikerült', e));
        return;
    }
    if(PRV_KOZOS.has(k)){
        store.save('sf_kozos_' + k, adat);
        if(window.sfIsAdmin && !prvKesik.has(k) && typeof window.sfSaveConfigDoc === 'function')
            window.sfSaveConfigDoc(k, JSON.parse(JSON.stringify(adat))).catch(e => pzHibaJelzes('A mentés a szerverre nem sikerült', e));
        return;
    }
    store.save(prvKulcs(k), adat);
    const uid = ezUid();
    if(uid && !prvHiba.has(k) && !prvKesik.has(k) && typeof window.sfSavePrivat === 'function')
        window.sfSavePrivat(uid, k, JSON.parse(JSON.stringify(adat))).catch(e => pzHibaJelzes('A mentés a szerverre nem sikerült', e));
}
const prvUjId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const prvLap = id => { const p = document.getElementById('page-' + id); return p && !p.hidden; };
const prvMenj = (lap, utana) => {
    // Edzés ↔ Egészség: egy oldal két füle – nincs beúszó animáció, a fejléc a helyén marad
    const testver = ['edzes', 'egeszseg'].includes(lap) && ['edzes', 'egeszseg'].includes(document.querySelector('.page:not([hidden])')?.id.replace(/^page-/, ''));
    const a = document.querySelector(`.nav a[data-page="${lap}"]`); if(a) a.click();
    if(testver){ const pg = document.getElementById('page-' + lap); if(pg){ pg.classList.remove('sf-lap-be', 'sf-lap-vissza'); clearTimeout(pg._sfLapBe); } }
    if(utana) setTimeout(utana, 0);
    window.scrollTo(0, 0);
};
// A háttérből visszatérve (30 mp után) a privát adatok is frissülnek – másik eszközön is módosulhattak.
let prvRejtveOta = 0;
document.addEventListener('visibilitychange', () => {
    if(document.hidden){ prvRejtveOta = Date.now(); return; }
    if(!prvRejtveOta || Date.now() - prvRejtveOta < 30000) return;
    prvRejtveOta = 0;
    for(const k in PRV) if(!prvKesik.has(k)) delete PRV[k];   // a még úton lévőket megtartjuk (lásd prvKesik)
    if(prvLap('privma')) renderPrivMa();
    if(prvLap('szokasok')) renderSzokasok();
    if(prvLap('egeszseg')) renderEgeszseg();
    if(prvLap('mentesek')) renderMentesek();
    if(prvLap('kiszemelt')) renderKiszemelt();
    if(prvLap('gardrob')) renderGardrob();
    if(prvLap('emberek')) renderEmberek();
    if(prvLap('konyvek')) renderKonyvek();
    if(szLap()) renderSzabalyok();
    if(prvLap('enaplo')) renderNaplo();
    if(prvLap('onismeret')) renderOnismeret();
});
const PRV_HO = ['január','február','március','április','május','június','július','augusztus','szeptember','október','november','december'];
const PRV_NAP = ['vasárnap','hétfő','kedd','szerda','csütörtök','péntek','szombat'];
const prvDatumSzo = s => { const d = ezD(s); return `${PRV_HO[d.getMonth()]} ${d.getDate()}.`; };
// Területek – ugyanazok, mint a Célokban (a szokás onnan kapja a színét).
// Életterületek – a Célok és a Szokások közös kategóriái (a Célok modulja is ebből
// építkezik). n = rövid név, nt = teljes név, c = szín, b = háttér, tx = sötét szöveg,
// hat = a Célok kártyáinak háttere, ik = ikon (SVG-útvonalak).
const PRV_TER = [
    { k:'eg', n:'Egészség', nt:'Egészség', c:'#ea580c', b:'#ffedd5', tx:'#9a3412', hat:'#fff3e6', ik:'<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>' },
    { k:'sp', n:'Sport', nt:'Sport és regeneráció', c:'#2563eb', b:'#dbeafe', tx:'#1e40af', hat:'#e8f0fe', ik:'<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>' },
    { k:'pe', n:'Pénzügy', nt:'Pénzügy', c:'#0ea47a', b:'#d1fae5', tx:'#047857', hat:'#e3f9ef', ik:'<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>' },
    { k:'cs', n:'Család', nt:'Család és párkapcsolat', c:'#db2777', b:'#fce7f3', tx:'#9d174d', hat:'#fdeef6', ik:'<path d="M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10z"/>' },
    { k:'sz', n:'Személyes', nt:'Személyes fejlődés', c:'#9333ea', b:'#f3e8ff', tx:'#6b21a8', hat:'#f7efff', ik:'<path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z"/>' },
    { k:'ov', n:'Szakmai', nt:'Szakmai (OVB)', c:'#0f766e', b:'#ccfbf1', tx:'#115e59', hat:'#e0f8f4', ik:'<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 6V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V6M3 12.5h18"/>' },
];
const prvTerIk = t => window.stoaIkon('ter', t.k) || `<svg viewBox="0 0 24 24" aria-hidden="true">${t.ik}</svg>`;
const prvTer = k => PRV_TER.find(t => t.k === k) || PRV_TER.find(t => t.k === 'sz');

// ===================================================================
// Edzés (Stoa) – négy fül, mindegyiknek egy feladata:
//   Ma (hogy állok, mi a mai feladat) · Terv (naptár + sablonok) · Napló (amit elvégeztem) · Haladás (hogyan fejlődöm: összesítők, csúcsok, versenyek)
// A régi fülnevek is működnek: attek/sablon → Terv, csucs/verseny → Haladás.
// ===================================================================
const ezIdoR = p => ezIdoSzo(Math.round(p || 0));
let ezNlSp = '', ezNlIdo = '90', ezNlKiv = null, ezNlHo = '', ezNlTol = '', ezNlIg = '';
// sportág-szűrő kulcsa: az „Egyéb” a név szerinti címkével bontva (pl. egy|Foci)
const ezNlSpK = x => x.sport === 'egy' ? 'egy|' + ezEgyCimke(x.n) : x.sport;
const EZ_FUL_CSOP = { ma:'ma', terv:'terv', attek:'terv', sablon:'terv', naplo:'naplo', halad:'halad', csucs:'halad', verseny:'halad' };
const ezFulCsop = () => EZ_FUL_CSOP[ezTab] || 'ma';
function ezStFulHtml(){
    const c = ezFulCsop();
    return c === 'terv' ? ezStTervHtml() : c === 'naplo' ? ezStNaploHtml() : c === 'halad' ? ezStHaladasHtml() : ezStMaHtml();
}
const ezAlSeg = l => `<div class="st-ez-alseg" role="tablist">${l.map(([k, n]) => `<button type="button" role="tab" data-eztab="${k}" class="${ezTab === k ? 'on' : ''}" aria-selected="${ezTab === k}">${n}</button>`).join('')}</div>`;
// Két oszlop gépen (balra tartalom, jobbra állandó panel); telefonon egymás alatt.
const ezKetHasab = (bal, panelCim, panelAl, panel, cls) => `<div class="st-ezf${cls ? ' ' + cls : ''}"><div class="st-ezf-b">${bal}</div>
    <aside class="st-ezf-p"><div class="st-ezf-pf"><span>${esc(panelAl || '')}</span><b>${esc(panelCim)}</b></div><div class="st-ezf-pb">${panel}</div></aside></div>`;

// ---- Teljesített edzések egy napon (tervezett és igazolt / kézzel jelölt + terven felüli Strava-aktivitás) ----
function ezNapTeljesitett(s){
    const r = [];
    for(const e of ezNapLista(s)){ if(e.sport === 'pih') continue; const er = ezEr(e, s);
        if(er.a === 'ok' || er.a === 'resz') r.push({ s, e, er, sport: e.sport, n: e.n, perc: ezTenyPerc(e, er), km: ezTenyKm(e, er), akt: er.src === 'strava' ? (er.akt || []) : [] }); }
    const sv = ezSvNap(s);
    if(sv) sv.extra.forEach(x => r.push({ s, e: null, er: x, sport: ezTipSport(x.tip), n: x.n, perc: x.perc || 0, km: x.km || 0, akt: [x] }));
    return r;
}
function ezIdoszakTelj(tol, ig){
    const l = []; for(let s = ig; s >= tol; s = ezPlusz(s, -1)) l.push(...ezNapTeljesitett(s));
    return l;
}
const ezOsszeg = l => l.reduce((o, x) => (o.db++, o.perc += x.perc || 0, o.km += x.km || 0, o), { db: 0, perc: 0, km: 0 });
// Év elejétől az adott hónap-napig (mmdd = 'MM-DD')
function ezEvOssz(y, mmdd){ const ig = `${y}-${mmdd}`, ma = ezMa(); return ezOsszeg(ezIdoszakTelj(`${y}-01-01`, ig > ma ? ma : ig)); }
const ezSzazVal = (a, b) => b > 0 ? Math.round((a - b) / b * 100) : null;
const ezValtSzo = v => v == null ? '' : `<span class="st-valt ${v >= 0 ? 'fel' : 'le'}">${v >= 0 ? '▲' : '▼'} ${Math.abs(v)}%</span>`;

// ---- Heti cél (percben és/vagy km-ben) ----
const ezHetiCel = () => (ezAdat.torzs && ezAdat.torzs.hetiCel) || null;
function ezHetiCelHtml(){
    const cel = ezHetiCel(), h = ezHetfo(ezMa()), most = ezOsszeg(ezIdoszakTelj(h, ezMa()));
    if(!cel || !(cel.perc || cel.km)) return `<section class="st-pz-kartya pad ez-hc"><div class="st-pz-fej"><h4>Heti cél</h4></div>
        <p class="ez-hc-ures">Állíts be heti edzésidőt vagy távot – a Ma oldalon mindig látod, hol tartasz.</p><button type="button" class="st-ez-auto" data-ezhcel>Heti cél beállítása</button></section>`;
    const napHatra = 7 - ezNapIdx(ezMa()) - 1;
    const sor = (n, ert, celE, egys, fmt) => { const p = celE ? Math.min(100, Math.round(ert / celE * 100)) : 0, hiany = Math.max(0, celE - ert);
        return `<div class="ez-hc-s"><div class="ez-hc-t"><span>${n}</span><b>${fmt(ert)} <em>/ ${fmt(celE)} ${egys}</em></b></div><i class="ez-hc-sav"><b style="width:${p}%"></b></i>
            <span class="ez-hc-m">${p >= 100 ? '✓ Megvan a heti cél' : `Még ${fmt(hiany)} ${egys}${napHatra > 0 ? ` · ${napHatra} nap van hátra` : ' · ma az utolsó nap'}`}</span></div>`; };
    return `<section class="st-pz-kartya pad ez-hc"><div class="st-pz-fej"><h4>Heti cél</h4><button type="button" class="lnk" data-ezhcel>Módosítás</button></div>
        ${cel.perc ? sor('Edzésidő', Math.round(most.perc), cel.perc, 'perc', v => String(Math.round(v))) : ''}${cel.km ? sor('Táv', most.km, cel.km, 'km', v => ezKm(Math.round(v * 10) / 10)) : ''}</section>`;
}
function ezHetiCelModal(){
    const c = ezHetiCel() || {};
    const ov = ezModal('Heti cél', `<p class="ez-megj" style="margin-top:0">Mennyit szeretnél edzeni egy héten? Elég az egyiket megadni.</p>
        <div class="ez-hc-mezok">${ezMezo('Edzésidő (perc / hét)', 'ezHcPerc', c.perc || '', ' type="number" min="0" step="10" inputmode="numeric"')}${ezMezo('Táv (km / hét)', 'ezHcKm', c.km || '', ' type="number" min="0" step="1" inputmode="decimal"')}</div>`,
        `${c.perc || c.km ? '<button type="button" class="btn" id="ezHcTorol">Cél törlése</button>' : ''}<span class="ez-hely"></span><button type="button" class="btn primary ez-gb-kek" id="ezHcMent">Mentés</button>`);
    const ment = cel => { ezAdat.torzs.hetiCel = cel; ezMent('torzs'); ov.remove(); renderEdz(); };
    ov.querySelector('#ezHcMent').onclick = () => ment({ perc: Math.max(0, Math.round(+ov.querySelector('#ezHcPerc').value || 0)), km: Math.max(0, +(+String(ov.querySelector('#ezHcKm').value).replace(',', '.') || 0).toFixed(1)) });
    const t = ov.querySelector('#ezHcTorol'); if(t) t.onclick = () => ment(null);
    setTimeout(() => ov.querySelector('#ezHcPerc')?.focus(), 30);
}

// ---- Figyelmeztetések (terhelés-ugrás, sok nap pihenő nélkül, elmaradt edzések a héten) ----
function ezFigyHtml(){
    const ma = ezMa(), h = ezHetfo(ma), l = [];
    const most = ezHetTerheles(h).perc, mult = ezHetTerheles(ezPlusz(h, -7)).perc, elo = ezHetTerheles(ezPlusz(h, -14)).perc;
    if(mult >= 30 && most > mult * 1.1 + 20) l.push(['narancs', `Ezen a héten már ${Math.round((most / mult - 1) * 100)}%-kal többet edzettél, mint a múlt héten. A hirtelen terhelésnövelés sérülésveszélyes – heti 10% körüli emelés az ajánlott.`]);
    else if(elo >= 30 && mult > elo * 1.3) l.push(['narancs', `A múlt héten ${Math.round((mult / elo - 1) * 100)}%-kal nőtt a terhelés. Erre a hétre tervezz be egy könnyebb napot.`]);
    let sor = 0; for(let i = 0; i <= 14; i++){ const d = ezPlusz(ma, -i); if(ezNapTeljesitett(d).length) sor++; else if(i > 0) break; }
    if(sor >= 6) l.push(['piros', `${sor} napja edzel pihenőnap nélkül. A fejlődés a pihenés alatt történik – iktass be egy pihenőnapot.`]);
    const ki = ezHet7(h).filter(s => s < ma).flatMap(s => ezNapLista(s).filter(e => e.sport !== 'pih' && ['ki', 'jel'].includes(ezAll(e, s))).map(e => [s, e]));
    if(ki.length >= 2) l.push(['szurke', `Ezen a héten ${ki.length} edzés maradt el. Áthelyezheted őket a következő napokra a naptárban.`]);
    if(!l.length) return '';
    return `<div class="ez-figyl">${l.map(([sz, t]) => `<div class="ez-figyl-s ${sz}"><i></i><span>${esc(t)}</span></div>`).join('')}</div>`;
}

// ---- Legutóbbi edzések (Ma fül) ----
function ezLegutobbiHtml(n){
    const ma = ezMa(), l = ezIdoszakTelj(ezPlusz(ma, -30), ma).slice(0, n || 5);
    return `<section class="st-pz-kartya pad ez-lu"><div class="st-pz-fej"><h4>Legutóbbi edzések</h4><button type="button" class="lnk" data-eztab="naplo">Napló ›</button></div>
        ${l.length ? l.map(ezNlSorHtml).join('') : '<p class="ez-hc-ures">Az elmúlt 30 napban még nincs elvégzett edzés.</p>'}</section>`;
}
function ezNlKulcs(x){ return x.e ? `${x.s}|e|${x.e.id}` : `${x.s}|a|${x.er.id}`; }
// ===================== TERV =====================
// Havi vagy heti nézet; egy napra kattintva a nap a jobb panelben nyílik (a Terv fülön maradunk).
let ezTvNezet = store.load('sf_ez_tvnezet', 'ho'), ezTvHet = null, ezTvNap = null;
function ezTvNapHtml(d){
    const ma = ezMa(), dd = ezD(d), l = ezIdoRend(ezNapLista(d)), ed = l.filter(e => e.sport !== 'pih'), vl = ezVersenyekNapon(d);
    const sv = d <= ma ? ezSvNap(d) : null, ex = sv ? sv.extra : [];
    const kick = d === ma ? 'Ma' : d === ezPlusz(ma, 1) ? 'Holnap' : d === ezPlusz(ma, -1) ? 'Tegnap' : EZ_NAP[ezNapIdx(d)];
    const sor = e => { const a = ezAll(e, d), mozd = a !== 'ok' && a !== 'resz';
        return `<div class="ez-tvn-e"><button type="button" class="f" data-ezszerk data-ezd="${d}" data-ezid="${esc(e.id)}">${ezStIk(e.sport, 'kicsi', e.n)}<span><b>${esc(e.n)}</b><em>${esc([e.ido, ezCel(e) !== '—' ? ezCel(e) : ''].filter(Boolean).join(' · ') || ezSp(e.sport)[0])}</em></span>${(() => { const er = ezEr(e, d); return er.src === 'strava' ? ezSvJel(er.akt, true) : ''; })()}<i class="all a-${a}">${EZ_ST_ALL[a] || ''}</i></button>
            ${mozd ? `<button type="button" class="m" data-ezstath="${d}|${esc(e.id)}">Áthelyezés</button>` : ''}</div>`; };
    return `<section class="ez-tvn"><div class="ez-tvn-f"><span><em>${esc(kick)}</em><b>${EZ_HO_R[dd.getMonth()]} ${dd.getDate()}.</b></span><button type="button" class="x" data-eztvnapx aria-label="Bezárás">×</button></div>
        ${vl.map(v => `<button type="button" class="ez-tvn-v" data-eztab="verseny">${ezVersIk('mini')}<span><b>${esc(v.n)}</b><em>Verseny</em></span></button>`).join('')}
        ${ed.length ? ed.map(sor).join('') : `<p class="ez-hc-ures">${l.length ? 'Pihenőnap.' : 'Erre a napra nincs edzés tervezve.'}</p>`}
        ${ex.map(x => `<div class="ez-tvn-e"><button type="button" class="f" data-ezakt="${d}|${esc(x.id)}">${ezStIk(ezTipSport(x.tip), 'kicsi', x.n)}<span><b>${esc(x.n)}</b><em>Strava · ${esc(ezAktSzoveg(x))}</em></span><i class="all a-extra">Terven felüli</i></button></div>`).join('')}
        <div class="ez-tvn-gb"><button type="button" class="p" data-ezuj="${d}">+ Edzés erre a napra</button><button type="button" data-eztvma="${d}">Megnyitás a Ma fülön</button></div></section>`;
}
function ezTvHetHtml(){
    const ma = ezMa(), het = ezHet7(ezTvHet), st = ezStat(het);
    const terv = het.reduce((o, d) => { ezNapLista(d).forEach(e => { if(e.sport !== 'pih'){ o.db++; o.perc += e.perc || 0; o.km += e.km || 0; } }); return o; }, { db: 0, perc: 0, km: 0 });
    const oszl = het.map((d, i) => {
        const l = ezIdoRend(ezNapLista(d)), ed = l.filter(e => e.sport !== 'pih'), sv = d <= ma ? ezSvNap(d) : null, ex = sv ? sv.extra : [], vl = ezVersenyekNapon(d);
        const kartya = e => { const a = ezAll(e, d), mozd = a !== 'ok' && a !== 'resz';
            return `<div class="ez-tvh-e a-${a}${mozd ? ' mozd' : ''}" style="--sz:${ezStSzin(e.sport)}" data-ezszerk data-ezd="${d}" data-ezid="${esc(e.id)}"${mozd ? ` draggable="true" data-ezdrag="${d}|${esc(e.id)}"` : ''} title="${esc(e.n)}${mozd ? ' – húzd át másik napra' : ''}">
                <b>${esc(e.n)}</b><em>${esc([e.ido, e.perc ? e.perc + ' p' : '', e.km ? ezKm(e.km) + ' km' : ''].filter(Boolean).join(' · '))}</em>${a === 'ok' || a === 'resz' || a === 'ki' ? `<i>${EZ_ST_ALL[a]}</i>` : ''}</div>`; };
        return `<div class="ez-tvh-o${d === ma ? ' ma' : ''}${d === ezTvNap ? ' sel' : ''}" data-ezdrop="${d}">
            <button type="button" class="ez-tvh-f" data-eztvnap="${d}"><span>${EZ_NAP_R[i]}</span><b>${+d.slice(8)}</b></button>
            <div class="ez-tvh-l">${vl.map(v => `<div class="ez-tvh-v">${ezVersIk('mini')}${esc(v.n)}</div>`).join('')}${ed.map(kartya).join('')}
                ${ex.map(x => `<div class="ez-tvh-e a-extra" style="--sz:${ezStSzin(ezTipSport(x.tip))}" data-ezakt="${d}|${esc(x.id)}"><b>${esc(x.n)}</b><em>Strava · ${esc(ezAktSzoveg(x))}</em></div>`).join('')}
                ${!ed.length && !ex.length ? `<span class="ez-tvh-ures">${l.length ? 'pihenő' : ''}</span>` : ''}
                <button type="button" class="ez-tvh-uj" data-ezuj="${d}" aria-label="Edzés hozzáadása: ${ezRovidD(d)}">+</button></div></div>`; }).join('');
    return `<section class="card ez-tvh"><div class="ez-nt-fej"><b>${esc(ezHetCim(ezTvHet))}</b><span class="ez-nt-lep"><button type="button" data-eztvhet="-1" aria-label="Előző hét">‹</button><button type="button" data-eztvhet="1" aria-label="Következő hét">›</button></span>
            ${ezTvHet !== ezHetfo(ma) ? '<button type="button" class="ez-tvh-ma" data-eztvhet="0">Ez a hét</button>' : ''}
            <span class="ez-tvh-ossz">${terv.db} edzés · ${ezIdoR(terv.perc)}${terv.km ? ' · ' + ezKm(Math.round(terv.km * 10) / 10) + ' km' : ''} · <b>${st.ok} kész</b></span></div>
        <div class="ez-tvh-r">${oszl}</div>
        <p class="ez-megj">Húzd át az edzést másik napra, vagy húzz be egy sablont a jobb oldalról. A + gombbal új edzést adsz a naphoz.</p></section>`;
}
// ---- Terv · havi naptár: terhelés-hőtérkép, ikon + név, heti összesítő, kiválasztott nap ----
let ezTvSabTab = 'kedv', ezTvSabKer = false;
const ezIsoHet = s => { const d = ezD(s), t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), n = (t.getUTCDay() + 6) % 7;
    t.setUTCDate(t.getUTCDate() - n + 3); const e = new Date(Date.UTC(t.getUTCFullYear(), 0, 4)); return 1 + Math.round(((t - e) / 864e5 - 3 + ((e.getUTCDay() + 6) % 7)) / 7); };
// egy nap tényleges edzésideje (kész + részben + terven felüli Strava)
function ezTvNapPerc(s){ if(s > ezMa()) return 0; const sv = ezSvNap(s); return ezStat([s]).perc + (sv ? sv.extra.reduce((a, x) => a + (x.perc || 0), 0) : 0); }
const ezTvFej = (cim, lep, maGomb) => {
    const nez = `<div class="st-nl-ido ez-tv-nez">${[['ho', 'Hónap'], ['het', 'Hét']].map(([k, n]) => `<button type="button" data-eztvnez="${k}" class="${ezTvNezet === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    const jel = `<span class="ez-tk-jel"><span>kevesebb</span><i class="l1"></i><i class="l2"></i><i class="l3"></i><span>több</span><i class="kh"></i><span>kihagyva</span><i class="tv"></i><span>tervezett</span></span>`;
    return `<div class="ez-tk-fej"><span class="ez-tk-lep"><button type="button" ${lep}="-1" aria-label="Előző">‹</button><b>${esc(cim)}</b><button type="button" ${lep}="1" aria-label="Következő">›</button></span>${maGomb}${jel}${nez}</div>`; };
function ezTvChip(e, s){
    const a = ezAll(e, s), mozd = a !== 'ok' && a !== 'resz', k = a === 'ok' || a === 'resz' ? 'ok' : a === 'ki' ? 'kih' : 'terv';
    return `<span class="ez-tk-e ${k}" style="--sz:${ezStSzin(e.sport)}" data-ezszerk data-ezd="${s}" data-ezid="${esc(e.id)}"${mozd ? ` draggable="true" data-ezdrag="${s}|${esc(e.id)}"` : ''} title="${esc(e.n)}${mozd ? ' – húzd át másik napra' : ''}">${ezStIk(e.sport, 'mini', e.n)}<span>${esc(e.n)}</span></span>`; }
function ezTvHoHtml(){
    const ma = ezMa(), [y, m] = ezHo.split('-').map(Number), hossz = new Date(y, m, 0).getDate();
    const elso = `${ezHo}-01`, h0 = ezHetfo(elso), utolso = `${ezHo}-${String(hossz).padStart(2, '0')}`, sel = ezTvNap || (ma.slice(0, 7) === ezHo ? ma : '');
    let racs = '';
    for(let h = h0; h <= utolso; h = ezPlusz(h, 7)){
        const het = ezHet7(h), st = ezStat(het), tervP = het.reduce((a, d) => a + (d > ma ? ezNapLista(d).filter(e => e.sport !== 'pih').reduce((b, e) => b + (e.perc || 0), 0) : 0), 0);
        const kesz = het.reduce((a, d) => a + ezTvNapPerc(d), 0), most = h === ezHetfo(ma);
        racs += `<div class="ez-tk-wk${most ? ' most' : ''}"><small>${ezIsoHet(h)}. hét</small><b>${kesz || !tervP ? ezIdoR(kesz) : ezIdoR(tervP)}</b>${!kesz && tervP ? '<em>tervezve</em>' : ''}
            <u><s style="width:${st.n ? Math.round((st.ok + st.resz) / st.n * 100) : 0}%"></s></u><em>${st.n ? `${st.ok + st.resz} / ${st.n} kész` : 'nincs terv'}</em></div>`;
        racs += het.map(s => {
            // a szomszéd hónap napjai is teljes értékűek (halványabban): ide is lehet edzést tenni, és látszik, ami ott van
            const mas = s.slice(0, 7) !== ezHo;
            const l = ezIdoRend(ezNapLista(s)), ed = l.filter(e => e.sport !== 'pih'), sv = s <= ma ? ezSvNap(s) : null, ex = sv ? sv.extra : [], vl = ezVersenyekNapon(s);
            const p = ezTvNapPerc(s), sn = ezStat([s]), lv = p ? (p < 45 ? 1 : p < 90 ? 2 : 3) : 0;
            const cls = sn.ki && !sn.ok && !sn.resz && !ex.length ? 'kh' : lv ? 'l' + lv : ed.length ? 'tv' : '';
            const tp = p ? ezIdoR(p) : ed.reduce((a, e) => a + (e.perc || 0), 0);
            const ch = [...ed.map(e => ezTvChip(e, s)), ...ex.map(x => `<span class="ez-tk-e ok" style="--sz:${ezStSzin(ezTipSport(x.tip))}" data-ezakt="${s}|${esc(x.id)}" title="${esc(x.n)} · Strava">${ezStIk(ezTipSport(x.tip), 'mini', x.n)}<span>${esc(x.n)}</span></span>`)];
            return `<div class="ez-tk-d ${cls}${mas ? ' mas' : ''}${s === ma ? ' ma' : ''}${s === sel ? ' sel' : ''}"${cls === 'tv' ? ` style="--tvsz:${ezStSzin(ed[0].sport)}"` : ''} role="button" tabindex="0" data-ezugrik="${s}" data-ezdrop="${s}" title="${ezRovidD(s)}${vl.length ? ' · Verseny: ' + esc(vl.map(v => v.n).join(', ')) : ''}">
                <span class="n"><b>${+s.slice(8)}${vl.length ? ezVersIk('mini') : ''}</b>${s === ma ? '<em>MA</em>' : tp ? `<small>${typeof tp === 'number' ? ezIdoR(tp) : tp}</small>` : ''}</span>
                ${ch.slice(0, 2).join('')}${ch.length > 2 ? `<span class="ez-tk-t">+${ch.length - 2}</span>` : !ch.length && l.length ? '<span class="ez-tk-pih">pihenő</span>' : ''}</div>`; }).join('');
    }
    return `<section class="card ez-tk">${ezTvFej(`${y}. ${EZ_HO[m - 1]}`, 'data-ezholep', ma.slice(0, 7) !== ezHo ? '<button type="button" class="ez-tk-ma" data-ezhoma>Ma</button>' : '')}
        <div class="ez-tk-racs"><span class="ez-tk-h">Hét</span>${EZ_NAP.map((x, i) => `<span class="ez-tk-h"><i>${esc(x)}</i><s>${EZ_NAP_R[i]}</s></span>`).join('')}${racs}</div></section>${sel ? ezTvSavHtml(sel) : ''}`;
}
// a kiválasztott nap a naptár alatt
function ezTvSavHtml(d){
    const ma = ezMa(), dd = ezD(d), l = ezIdoRend(ezNapLista(d)), ed = l.filter(e => e.sport !== 'pih'), sv = d <= ma ? ezSvNap(d) : null, ex = sv ? sv.extra : [], vl = ezVersenyekNapon(d);
    const kick = d === ma ? 'Ma' : d === ezPlusz(ma, 1) ? 'Holnap' : d === ezPlusz(ma, -1) ? 'Tegnap' : 'Kiválasztott nap', p = ezTvNapPerc(d);
    const e1 = e => { const a = ezAll(e, d), er = ezEr(e, d), mozd = a !== 'ok' && a !== 'resz';
        return `<button type="button" class="ez-tks-e a-${a}" style="--sz:${ezStSzin(e.sport)}" data-ezszerk data-ezd="${d}" data-ezid="${esc(e.id)}"${mozd ? ` draggable="true" data-ezdrag="${d}|${esc(e.id)}"` : ''}>${ezStIk(e.sport, 'kicsi', e.n)}<span><b>${esc(e.n)}</b><em>${esc([e.ido, a === 'ok' || a === 'resz' ? ezTeny(e, er) : ezCel(e) !== '—' ? ezCel(e) : '', er.src === 'strava' ? 'Strava' : ''].filter(Boolean).join(' · ') || ezSp(e.sport)[0])}</em></span><i>${EZ_ST_ALL[a] || ''}</i></button>`; };
    return `<section class="ez-tks"><div class="ez-tks-c"><small>${esc(kick)}</small><b>${EZ_HO_R[dd.getMonth()]} ${dd.getDate()}., ${EZ_NAP[ezNapIdx(d)].toLowerCase()}</b><em>${ezIsoHet(d)}. hét${p ? ' · ' + ezIdoR(p) : ''}</em></div>
        <div class="ez-tks-l">${vl.map(v => `<button type="button" class="ez-tks-e a-vers" data-eztab="verseny">${ezVersIk('mini')}<span><b>${esc(v.n)}</b><em>Verseny</em></span></button>`).join('')}${ed.map(e1).join('')}
            ${ex.map(x => `<button type="button" class="ez-tks-e a-ok" style="--sz:${ezStSzin(ezTipSport(x.tip))}" data-ezakt="${d}|${esc(x.id)}">${ezStIk(ezTipSport(x.tip), 'kicsi', x.n)}<span><b>${esc(x.n)}</b><em>Strava · ${esc(ezAktSzoveg(x))}</em></span><i>Terven felüli</i></button>`).join('')}
            ${!ed.length && !ex.length && !vl.length ? `<span class="ez-tks-u">${l.length ? 'Pihenőnap' : 'Erre a napra nincs edzés'}</span>` : ''}
            <button type="button" class="ez-tks-uj" data-ezuj="${d}" data-ezdrop="${d}">+ Edzés vagy sablon erre a napra</button></div>
        <div class="ez-tks-g"><button type="button" data-eztvma="${d}">Megnyitás a Ma fülön ›</button>${ezTvNap ? '<button type="button" class="x" data-eztvnapx aria-label="Kijelölés törlése">×</button>' : ''}</div></section>`;
}
// jobb panel: a hónap terve gyűrűvel, sablonok (kedvencek, gyakran használt, sportágak), beállítás
function ezTvHoOsszHtml(){
    const ma = ezMa(), [y, m] = ezHo.split('-').map(Number), n = new Date(y, m, 0).getDate();
    const napok = Array.from({ length: n }, (_, i) => `${ezHo}-${String(i + 1).padStart(2, '0')}`);
    const t = { db: 0, perc: 0, km: 0 }; napok.forEach(d => ezNapLista(d).forEach(e => { if(e.sport !== 'pih'){ t.db++; t.perc += e.perc || 0; t.km += e.km || 0; } }));
    const st = ezStat(napok.filter(d => d <= ma)), hatra = napok.filter(d => d > ma).reduce((a, d) => a + ezNapLista(d).filter(e => e.sport !== 'pih').length, 0);
    const pihNap = napok.filter(d => !ezNapLista(d).some(e => e.sport !== 'pih')).length, vers = ezVersenyek().filter(v => v.d.slice(0, 7) === ezHo);
    const K = 2 * Math.PI * 26, pr = st.n ? (st.ok + st.resz) / st.n : 0;
    return `<section class="ez-tvo2"><span class="ez-tvo2-g"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" class="h"/>${pr ? `<circle cx="32" cy="32" r="26" class="f" stroke-dasharray="${(pr * K).toFixed(1)} ${K.toFixed(1)}" transform="rotate(-90 32 32)"/>` : ''}</svg><b>${st.n ? `${st.ok + st.resz}/${st.n}` : '—'}</b></span>
        <div><b class="c">${EZ_HO[m - 1][0].toUpperCase() + EZ_HO[m - 1].slice(1)} terve</b><span class="m">${t.db} edzés · ${ezIdoR(t.perc)} tervezve · ${hatra} hátra</span>
            <span class="m2">${t.km ? `${ezKm(Math.round(t.km))} km · ` : ''}${pihNap} edzés nélküli nap${vers.length ? ` · ${vers.length} verseny` : ''}</span>
            <div class="ez-tvo2-gb"><button type="button" data-ezauto>✦ Automatikus terv</button><button type="button" data-ezhet>▦ Heti terv</button></div></div></section>`;
}
function ezTvSabHtml(){
    const sab = (ezAdat.torzs || {}).sablonok || [], ma = ezMa(), hasz = {};
    for(let i = 0; i < 120; i++) ezNapLista(ezPlusz(ma, -i)).forEach(e => { if(e.sid) hasz[e.sid] = (hasz[e.sid] || 0) + 1; });
    const sor = x => `<button type="button" class="ez-tvs-s" draggable="true" data-ezsabhuz="${esc(x.id)}" data-eztervez="${esc(x.id)}" data-eztvsn="${esc(String(x.n).toLowerCase())}" title="${esc(x.n)} – húzd egy napra, vagy koppints a betervezéshez">
        ${ezStIk(x.sport, 'kicsi', x.n)}<span><b>${esc(x.n)}${x.kedv ? '<i class="cs">★</i>' : ''}</b><em>${esc(ezSabMeta(x))}</em></span>${hasz[x.id] ? `<small>${hasz[x.id]}×</small>` : ''}</button>`;
    const sportok = Object.keys(EZ_SPORT).filter(k => sab.some(x => x.sport === k));
    if(ezTvSabTab !== 'kedv' && !sportok.includes(ezTvSabTab)) ezTvSabTab = 'kedv';
    const tabs = `<div class="ez-tvs-tab" role="tablist">${[['kedv', '★ Kedvenc'], ...sportok.map(k => [k, ezSp(k)[0]])].map(([k, n]) => `<button type="button" role="tab" data-eztvsab="${k}" class="${ezTvSabTab === k ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>`;
    let lista;
    if(ezTvSabKer) lista = `<div class="ez-tvs-l">${sab.map(sor).join('')}</div><p class="ez-tvs-u" hidden>Nincs találat.</p>`;
    else if(ezTvSabTab === 'kedv'){
        const kedv = sab.filter(x => x.kedv), gyak = sab.filter(x => !x.kedv && hasz[x.id]).sort((a, b) => hasz[b.id] - hasz[a.id]).slice(0, 5);
        lista = (kedv.length ? `<div class="ez-tvs-c">Kedvencek</div><div class="ez-tvs-l">${kedv.map(sor).join('')}</div>`
                : '<p class="ez-tvs-u">Még nincs kedvenc sablonod. A Sablonkönyvtárban a ★-gal jelölheted, mi legyen itt.</p>')
            + (gyak.length ? `<div class="ez-tvs-c">Gyakran használod</div><div class="ez-tvs-l">${gyak.map(sor).join('')}</div>` : '');
    } else lista = `<div class="ez-tvs-l">${sab.filter(x => x.sport === ezTvSabTab).sort((a, b) => (b.kedv ? 1 : 0) - (a.kedv ? 1 : 0) || (hasz[b.id] || 0) - (hasz[a.id] || 0)).map(sor).join('')}</div>`;
    return `<section class="ez-tvs"><div class="ez-tvs-f"><b>Sablonok</b><span>húzd egy napra</span><button type="button" class="${ezTvSabKer ? 'on' : ''}" data-eztvsabker aria-label="Keresés a sablonok között"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></button></div>
        ${ezTvSabKer ? `<label class="ez-tvs-k"><input type="search" data-eztvsabq placeholder="Keresés ${sab.length} sablonban" autocomplete="off"></label>` : tabs}${sab.length ? lista : '<p class="ez-tvs-u">Még nincs sablonod.</p>'}</section>`;
}
document.addEventListener('click', e => {
    if(!e.target.closest('#page-edzes')) return;
    const t = e.target.closest('[data-eztvsab]');
    if(t){ ezTvSabTab = t.dataset.eztvsab;
        // újrarajzolás után a fülsor ne ugorjon vissza az elejére: a görgetés megmarad, a választott fül látszik
        const bal = (t.closest('.ez-tvs-tab') || {}).scrollLeft || 0;
        renderEdz().then(() => { const sor = document.querySelector('#page-edzes .ez-tvs-tab'); if(!sor) return; sor.scrollLeft = bal;
            const on = sor.querySelector('.on'); if(on && (on.offsetLeft < sor.scrollLeft || on.offsetLeft + on.offsetWidth > sor.scrollLeft + sor.clientWidth)) on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
        return; }
    if(e.target.closest('[data-eztvsabker]')){ ezTvSabKer = !ezTvSabKer; renderEdz().then(() => document.querySelector('[data-eztvsabq]')?.focus()); return; }
    if(e.target.closest('[data-ezhoma]')){ ezHo = ezMa().slice(0, 7); renderEdz(); return; }
    const k = e.target.closest('[data-ezsabkedv]'); if(k){ e.stopPropagation(); const x = ((ezAdat.torzs || {}).sablonok || []).find(s => s.id === k.dataset.ezsabkedv); if(x){ x.kedv = !x.kedv || undefined; ezMent('torzs'); renderEdz(); } return; }
}, true);
document.addEventListener('input', e => { if(!e.target.matches('[data-eztvsabq]')) return;
    const q = e.target.value.trim().toLowerCase(), r = e.target.closest('.ez-tvs'); let van = 0;
    r.querySelectorAll('.ez-tvs-s').forEach(x => { const ok = !q || x.dataset.eztvsn.includes(q); x.hidden = !ok; if(ok) van++; });
    r.querySelector('.ez-tvs-u').hidden = !!van; });
function ezStTervHtml(){
    const seg = ezAlSeg([['terv', 'Naptár'], ['sablon', 'Sablonkönyvtár']]);
    // a Sablonkönyvtár a naptár helyén nyílik (bal oszlop), a jobb oldali panel marad
    const sabMod = ezTab === 'sablon';
    const ma = ezMa(); ezTvHet = ezTvHet || ezHetfo(ma);
    let naptar;
    if(sabMod) naptar = `<div class="st-ez-sabk">${seg}${ezSablonHtml()}</div>`;
    else if(ezTvNezet === 'het'){ const sel = ezTvNap || (ezHet7(ezTvHet).includes(ma) ? ma : '');
        naptar = ezTvHetHtml().replace('<div class="ez-nt-fej">', '<div class="ez-nt-fej">' + `<div class="st-nl-ido ez-tv-nez">${[['ho', 'Hónap'], ['het', 'Hét']].map(([k, n]) => `<button type="button" data-eztvnez="${k}" class="${ezTvNezet === k ? 'on' : ''}">${n}</button>`).join('')}</div>`) + (sel ? ezTvSavHtml(sel) : ''); }
    else naptar = ezTvHoHtml();
    const gc = ezGcNaptar();
    const beall = `<section class="ez-tvb"><h4 class="st-ez-p-c">Beállítás</h4>
        ${sabMod ? `<button type="button" class="ez-tvb-k on" data-eztab="terv"><i class="vissza"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></i><span><b>Vissza a naptárhoz</b><em>bezárja a sablonkönyvtárat</em></span></button>`
            : `<button type="button" class="ez-tvb-k" data-eztab="sablon"><i>${ezStIk('ero', 'kicsi')}</i><span><b>Sablonkönyvtár és gyakorlatok</b><em>itt jelölöd ★-gal, mi jelenjen meg fent</em></span><u>›</u></button>`}
        <div class="ez-tv-gc"><i class="${gc && gc.id ? 'on' : ''}"></i>${gc && gc.id ? 'Google Naptárral szinkronban' : 'Google Naptár nincs összekötve'}<button type="button" data-ezstkapcs>Kapcsolatok ›</button></div></section>`;
    const panel = `${ezTvHoOsszHtml()}${ezTvSabHtml()}${beall}`;
    return ezKetHasab(naptar, 'Tervezés és sablonok', sabMod ? 'Sablonkönyvtár' : ezTvNezet === 'het' ? ezHetCim(ezTvHet) : `${ezHo.slice(0, 4)}. ${EZ_HO[+ezHo.slice(5, 7) - 1]}`, panel, 'st-ez-terv ez-tv2' + (sabMod ? ' ez-tv-sab' : ''));
}
document.addEventListener('click', async e => {
    if(!e.target.closest('#page-edzes')) return;
    const hp = e.target.closest('[data-ezhlp]'); if(hp){ ezHlPanel = hp.dataset.ezhlp; renderEdz(); return; }
    const nz = e.target.closest('[data-eztvnez]'); if(nz){ ezTvNezet = nz.dataset.eztvnez; store.save('sf_ez_tvnezet', ezTvNezet); if(ezTvNezet === 'het' && ezTvNap) ezTvHet = ezHetfo(ezTvNap); renderEdz(); return; }
    const hl = e.target.closest('[data-eztvhet]'); if(hl){ const v = +hl.dataset.eztvhet; ezTvHet = v ? ezPlusz(ezTvHet, 7 * v) : ezHetfo(ezMa()); ezHo = ezTvHet.slice(0, 7); renderEdz(); return; }
    if(e.target.closest('[data-eztvnapx]')){ ezTvNap = null; renderEdz(); return; }
    const tm = e.target.closest('[data-eztvma]'); if(tm){ const d = tm.dataset.eztvma; ezHet = ezHetfo(d); ezStSel = d; ezTab = 'ma'; renderEdz(); return; }
    const tn = e.target.closest('[data-eztvnap]'); if(tn){ await ezTvNapValaszt(tn.dataset.eztvnap); return; }
});
async function ezTvNapValaszt(d){
    ezTvNap = ezTvNap === d ? null : d; await renderEdz();
    if(ezTvNap && !matchMedia('(min-width:1061px)').matches) document.querySelector('.ez-tks')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ===================== NAPLÓ =====================
let ezNlRend = store.load('sf_ez_nlrend', 'uj'), ezNlSorrend = [], ezNlLista = [];
const ezNlTempo = x => { if(!(x.km > 0.3) || !(x.perc > 0)) return '';
    if(x.sport === 'fut' || (x.akt[0] && EZ_TEMPO_TIP.includes(x.akt[0].tip))){ const t = x.perc * 60 / x.km; return `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')} /km`; }
    return `${(x.km / (x.perc / 60)).toFixed(1).replace('.', ',')} km/h`; };
function ezNlSorHtml(x){
    const d = ezD(x.s), a = x.akt[0], tp = ezNlTempo(x);
    const megj = [x.perc ? ezIdoR(x.perc) : '', x.km ? ezKm(Math.round(x.km * 10) / 10) + ' km' : '', tp, a && a.pulz ? `♥ ${a.pulz}` : '', x.e && x.e.erz ? EZ_ERZ[x.e.erz - 1][0] : ''].filter(Boolean).join(' · ');
    const attr = x.e ? `data-ezszerk data-ezd="${x.s}" data-ezid="${esc(x.e.id)}"` : `data-ezakt="${x.s}|${esc(x.er.id)}"`;
    const k = ezNlKulcs(x);
    return `<button type="button" class="ez-nls${ezNlKiv === k ? ' on' : ''}" data-eznl="${esc(k)}" data-eznln="${esc((x.n + ' ' + ezSp(x.sport)[0]).toLowerCase())}" ${attr}>
        <span class="d"><b>${d.getDate()}</b><em>${EZ_HO_R[d.getMonth()]}</em></span>${ezStIk(x.sport, 'kicsi', x.n)}
        <span class="t"><b>${esc(x.n)}${x.rek ? `<i class="ez-nl-rek" title="${esc(x.rek)}">${x.rek === 'Leghosszabb táv' ? 'Leghosszabb táv' : 'Leghosszabb'}</i>` : ''}</b><em>${esc(EZ_NAP[ezNapIdx(x.s)])}${megj ? ' · ' + esc(megj) : ''}</em></span>
        ${ezSvJel(x.akt, true)}<span class="c ${x.e ? 'a-' + x.er.a : 'a-extra'}">${x.e ? (x.er.a === 'resz' ? 'Részben' : 'Kész') : 'Terven felüli'}</span></button>`;
}
function ezNlCsv(){
    const sor = x => [x.s, x.n, ezSp(x.sport)[0], Math.round(x.perc || 0), (Math.round((x.km || 0) * 100) / 100).toString().replace('.', ','), ezNlTempo(x), x.akt[0] && x.akt[0].pulz || '', x.akt.length ? 'Strava' : 'kézi', x.e ? (EZ_ST_ALL[x.er.a] || '') : 'Terven felüli']
        .map(v => `"${String(v).replace(/"/g, '""')}"`).join(';');
    const csv = '\ufeff' + ['Dátum;Edzés;Sportág;Idő (perc);Táv (km);Tempó;Átlagpulzus;Forrás;Állapot', ...ezNlLista.map(sor)].join('\r\n');
    const u = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a');
    a.href = u; a.download = `edzesnaplo-${ezMa()}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000);
}
function ezStNaploHtml(){
    const ma = ezMa(), napok = { '30': 30, '90': 90, '365': 365 }[ezNlIdo];
    const sv = ezAdat.strava || {}, elso = sv.elso || sv.tortenet || ezPlusz(ma, -730);
    if(ezNlIdo === 'ho' && !ezNlHo) ezNlHo = ma.slice(0, 7);
    if(ezNlIdo === 'int' && !ezNlTol){ ezNlTol = ezPlusz(ma, -29); ezNlIg = ma; }
    const hoV = ezNlIdo === 'ho' ? (() => { const [y, m] = ezNlHo.split('-').map(Number); return `${ezNlHo}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`; })() : '';
    let tol = ezNlIdo === 'ho' ? `${ezNlHo}-01` : ezNlIdo === 'int' ? ezNlTol : napok ? ezPlusz(ma, -napok + 1) : (elso < ezPlusz(ma, -3650) ? ezPlusz(ma, -3650) : elso);
    let ig = ezNlIdo === 'ho' ? (hoV < ma ? hoV : ma) : ezNlIdo === 'int' ? (ezNlIg && ezNlIg < ma ? ezNlIg : ma) : ma;
    if(tol > ig) [tol, ig] = [ig, tol];
    const mind = ezIdoszakTelj(tol, ig);
    const sportok = [...new Set(mind.map(ezNlSpK))].sort((a, b) => (a.startsWith('egy') ? 1 : 0) - (b.startsWith('egy') ? 1 : 0));
    if(ezNlSp && !sportok.includes(ezNlSp)) ezNlSp = '';
    let l = mind.filter(x => !ezNlSp || ezNlSpK(x) === ezNlSp);
    // kiemelkedő edzések: sportáganként a leghosszabb idő és a leghosszabb táv az időszakban
    const rekT = {}, rekI = {};
    l.forEach(x => { if(x.km > (rekT[x.sport] ? rekT[x.sport].km : 0)) rekT[x.sport] = x; if(x.perc > (rekI[x.sport] ? rekI[x.sport].perc : 0)) rekI[x.sport] = x; });
    l.forEach(x => { x.rek = l.length >= 5 ? (rekT[x.sport] === x && x.km ? 'Leghosszabb táv' : rekI[x.sport] === x ? 'Leghosszabb edzés' : '') : ''; });
    if(ezNlRend === 'ido') l = l.slice().sort((a, b) => b.perc - a.perc);
    if(ezNlRend === 'tav') l = l.slice().sort((a, b) => b.km - a.km || b.perc - a.perc);
    ezNlLista = l; ezNlSorrend = l.map(ezNlKulcs);
    const o = ezOsszeg(l);
    // hónapválasztó: az első edzéstől máig, legújabb elöl (legfeljebb 5 év)
    const hok = []; for(let h = ma.slice(0, 7), i = 0; h >= elso.slice(0, 7) && i < 60; h = pzHoLep(h, -1), i++) hok.push(h);
    const hoSel = `<label class="st-nl-hosel${ezNlIdo === 'ho' ? ' on' : ''}"><select data-eznlho aria-label="Hónap">${ezNlIdo === 'ho' ? '' : '<option value="">Hónap…</option>'}${hok.map(h => `<option value="${h}"${ezNlIdo === 'ho' && ezNlHo === h ? ' selected' : ''}>${h.slice(0, 4)}. ${EZ_HO[+h.slice(5) - 1]}</option>`).join('')}</select></label>`;
    const ido = `<div class="st-nl-idok"><div class="st-nl-ido">${[['30', '30 nap'], ['90', '90 nap'], ['365', '1 év'], ['mind', 'Mind']].map(([k, n]) => `<button type="button" data-eznlido="${k}" class="${ezNlIdo === k ? 'on' : ''}">${n}</button>`).join('')}</div>
        ${hoSel}<button type="button" class="st-nl-intb${ezNlIdo === 'int' ? ' on' : ''}" data-eznlido="int">Tól–ig</button></div>
        ${ezNlIdo === 'int' ? `<div class="st-nl-int"><label>Tól<input type="date" data-eznltol value="${ezNlTol}" max="${ma}"></label><label>Ig<input type="date" data-eznlig value="${ezNlIg}" max="${ma}"></label></div>` : ''}`;
    const chip = (k, n, db) => `<button type="button" class="${ezNlSp === k ? 'on' : ''}" data-eznlsp="${esc(k)}"><i style="--sc:${k ? ezStSzin(k.split('|')[0]) : 'currentColor'}"></i>${esc(n)} <span>${db}</span></button>`;
    const rend = `<label class="st-nl-rend"><span>Rendezés</span><select data-eznlrend>${[['uj', 'Legújabb elöl'], ['ido', 'Leghosszabb idő'], ['tav', 'Leghosszabb táv']].map(([k, n]) => `<option value="${k}"${ezNlRend === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
    const szuro = `<div class="st-nl-sz"><label class="st-nl-ker"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" data-eznlker placeholder="Keresés név vagy sportág szerint" autocomplete="off"></label>${ido}</div>
        <div class="st-nl-sz2"><div class="st-sab-chip st-nl-chip">${chip('', 'Mind', mind.length)}${sportok.map(k => chip(k, k.split('|')[1] || ezSp(k)[0], mind.filter(x => ezNlSpK(x) === k).length)).join('')}</div>
            ${rend}<button type="button" class="st-nl-csv" data-eznlcsv${l.length ? '' : ' disabled'} title="A szűrt lista letöltése táblázatként">⤓ CSV</button></div>`;
    let lista;
    if(!l.length) lista = `<div class="st-nl-ures">${window.stoaIllu ? window.stoaIllu('calendar', { size: 84, seed: 3, tone: 'a2' }) : ''}<b>Még nincs elvégzett edzés ebben az időszakban</b><span>Ha egy edzést késznek jelölsz, vagy a Strava szinkronizál, itt jelenik meg.</span></div>`;
    else if(ezNlRend !== 'uj') lista = `<section class="st-nl-ho"><div class="st-nl-hof"><b>${ezNlRend === 'ido' ? 'Időtartam szerint' : 'Táv szerint'}</b><span>${l.length} edzés</span></div><div class="st-nl-l">${l.map(ezNlSorHtml).join('')}</div></section>`;
    else {
        // hónapok, azon belül hetek szerint
        const csop = []; for(const x of l){ const k = x.s.slice(0, 7); if(!csop.length || csop[csop.length - 1][0] !== k) csop.push([k, []]); csop[csop.length - 1][1].push(x); }
        lista = csop.map(([k, xs]) => { const s = ezOsszeg(xs);
            const hetek = []; for(const x of xs){ const h = ezHetfo(x.s); if(!hetek.length || hetek[hetek.length - 1][0] !== h) hetek.push([h, []]); hetek[hetek.length - 1][1].push(x); }
            return `<section class="st-nl-ho"><div class="st-nl-hof"><b>${k.slice(0, 4)}. ${EZ_HO[+k.slice(5) - 1]}</b><span>${s.db} edzés · ${ezIdoR(s.perc)}${s.km ? ' · ' + ezKm(Math.round(s.km)) + ' km' : ''}</span></div>
                ${hetek.map(([h, hx]) => { const hs = ezOsszeg(hx); return `<div class="st-nl-het"><div class="st-nl-hetf"><span>${esc(ezHetCim(h))}</span><em>${hs.db} edzés · ${ezIdoR(hs.perc)}${hs.km ? ' · ' + ezKm(Math.round(hs.km * 10) / 10) + ' km' : ''}</em></div>
                    <div class="st-nl-l">${hx.map(ezNlSorHtml).join('')}</div></div>`; }).join('')}</section>`; }).join('');
    }
    const bal = `${szuro}${lista}<p class="st-sab-ures st-nl-nincs" hidden>Nincs találat.</p>`;
    // panel: kiválasztott edzés részletei, vagy az időszak összesítője
    const ki = ezNlKiv ? ezNlSorrend.indexOf(ezNlKiv) : -1, kiv = ki >= 0 ? l[ki] : null;
    let panel, pc, pa;
    if(kiv){
        const a = kiv.akt[0], d = ezD(kiv.s), tp = ezNlTempo(kiv);
        pc = kiv.n; pa = `${EZ_NAP[ezNapIdx(kiv.s)]}, ${d.getFullYear()}. ${EZ_HO_R[d.getMonth()]} ${d.getDate()}.`;
        const stat = [['Időtartam', kiv.perc ? ezIdoR(kiv.perc) : '—'], ['Táv', kiv.km ? ezKm(Math.round(kiv.km * 100) / 100) + ' km' : '—'], [kiv.sport === 'fut' ? 'Tempó' : 'Sebesség', tp || '—'], ['Forrás', kiv.akt.length ? 'Strava által validálva' : 'Kézi jelölés']];
        // hasonló edzések: azonos nevű, ennek híján azonos sportágú korábbiak (a teljes betöltött időszakból)
        const kor = ezIdoszakTelj(ezPlusz(kiv.s, -365), ezPlusz(kiv.s, -1));
        let has = kor.filter(x => x.n.toLowerCase() === kiv.n.toLowerCase()); const nevSz = has.length >= 2;
        if(!nevSz) has = kor.filter(x => x.sport === kiv.sport);
        has = has.slice(0, 5);
        const hasAtl = has.length ? ezOsszeg(has) : null;
        const kul = (v, at, fmt, fordit) => { if(!at || !v) return ''; const p = Math.round((v - at) / at * 100); if(Math.abs(p) < 3) return '<span class="st-nl-k">≈ átlag</span>'; const jo = fordit ? p < 0 : p > 0; return `<span class="st-nl-k ${jo ? 'fel' : 'le'}">${p > 0 ? '+' : ''}${p}% ${fmt}</span>`; };
        const hasHtml = has.length ? `<h4 class="st-ez-p-c">${nevSz ? 'Korábbi alkalmak' : 'Korábbi ' + esc(ezSp(kiv.sport)[0].toLowerCase()) + ' edzések'}</h4>
            <div class="st-nl-has-o">Az előző ${has.length} átlagához: ${kul(kiv.perc, hasAtl.perc / has.length, 'idő')} ${kiv.km ? kul(kiv.km, hasAtl.km / has.length, 'táv') : ''}</div>
            <div class="st-nl-has">${has.map(x => `<button type="button" data-eznlugr="${esc(ezNlKulcs(x))}"><span>${ezRovidD(x.s)}</span><b>${esc(x.n)}</b><em>${[x.perc ? ezIdoR(x.perc) : '', x.km ? ezKm(Math.round(x.km * 10) / 10) + ' km' : '', ezNlTempo(x)].filter(Boolean).join(' · ')}</em></button>`).join('')}</div>` : '';
        panel = `<div class="st-nl-ny"><div class="st-nl-ny-f">${ezStIk(kiv.sport, '', kiv.n)}<span class="all ${kiv.e ? 'a-' + kiv.er.a : 'a-extra'}">${kiv.e ? (EZ_ST_ALL[kiv.er.a] || '') : 'Terven felüli'}</span>${ezSvJel(kiv.akt)}${kiv.rek ? `<span class="ez-nl-rek">${esc(kiv.rek)}</span>` : ''}
                <span class="st-nl-lep"><button type="button" data-eznllep="-1"${ki <= 0 ? ' disabled' : ''} aria-label="Előző (újabb) edzés" title="Előző (↑)">↑</button><button type="button" data-eznllep="1"${ki >= l.length - 1 ? ' disabled' : ''} aria-label="Következő (régebbi) edzés" title="Következő (↓)">↓</button></span>
                <button type="button" class="st-nl-x" data-eznlkivx aria-label="Bezárás">×</button></div>
            <div class="st-nl-stat">${stat.map(([n, v]) => `<div><em>${n}</em><b>${esc(v)}</b></div>`).join('')}</div>
            ${!kiv.akt.length && kiv.e ? `<p class="st-nl-svm"><i>S</i>${ezSvSzoveg(kiv.e, kiv.s, kiv.er)}</p>` : ''}
            ${kiv.e ? ezParositHtml(kiv.s, kiv.e) : kiv.er && kiv.er.id ? ezParositHtml(kiv.s, null, kiv.er.id) : ''}
            ${a ? ezMetrHtml(a) + ezZonaHtml(a) : ''}
            ${kiv.e ? ezErzHtml(kiv.e, kiv.s) : ''}
            ${kiv.e && kiv.e.leiras ? `<p class="st-nl-leir">${esc(kiv.e.leiras)}</p>` : ''}
            ${kiv.e && kiv.er.megj ? `<p class="st-nl-leir"><b>Megjegyzés:</b> ${esc(kiv.er.megj)}</p>` : ''}
            <div class="st-nl-gb">${kiv.e ? `<button type="button" class="p" data-ezszerk data-ezd="${kiv.s}" data-ezid="${esc(kiv.e.id)}">Megnyitás</button>` : ''}${kiv.akt.map(x => `<button type="button"${kiv.e ? '' : ' class="p"'} data-ezakt="${kiv.s}|${esc(x.id)}">${kiv.e ? 'Strava-részletek' : 'Megnyitás'}</button>`).join('')}</div>
            ${hasHtml}</div>`;
    } else {
        pc = 'Összesítő'; pa = ezNlIdo === 'ho' ? `${ezNlHo.slice(0, 4)}. ${EZ_HO[+ezNlHo.slice(5) - 1]}` : ezNlIdo === 'int' ? `${ezRovidD(tol)} – ${ezRovidD(ig)}` : napok ? `Utolsó ${napok === 365 ? '1 év' : napok + ' nap'}` : 'Minden edzés';
        const sp = {}; l.forEach(x => { const kk = x.sport === 'egy' ? 'egy|' + ezEgyCimke(x.n) : x.sport, q = sp[kk] = sp[kk] || { db: 0, perc: 0, km: 0, n: x.n }; q.db++; q.perc += x.perc; q.km += x.km; });
        const spL = Object.entries(sp).sort((a, b) => b[1].perc - a[1].perc || b[1].db - a[1].db), max = Math.max(1, ...spL.map(([, x]) => x.perc || x.db));
        const hetek = Math.max(1, ((ezD(ig) - ezD(tol)) / 864e5 + 1) / 7);
        const napHet = [0, 0, 0, 0, 0, 0, 0]; l.forEach(x => napHet[ezNapIdx(x.s)]++); const nmax = Math.max(1, ...napHet);
        const kedv = l.length ? EZ_NAP[napHet.indexOf(Math.max(...napHet))] : '';
        panel = `<div class="st-nl-stat">${[['Edzés', String(o.db)], ['Edzésidő', ezIdoR(o.perc)], ['Táv', ezKm(Math.round(o.km)) + ' km'], ['Heti átlag', `${(o.db / hetek).toFixed(1).replace('.', ',')} edzés`]].map(([n, v]) => `<div><em>${n}</em><b>${esc(v)}</b></div>`).join('')}</div>
            ${spL.length ? `<h4 class="st-ez-p-c">Sportágak</h4><div class="st-nl-spl">${spL.map(([k, x]) => `<div><div class="t">${ezStIk(k.split('|')[0], 'kicsi', x.n)}<span>${esc(k.split('|')[1] || ezSp(k)[0])}</span><em>${x.db}× · ${ezIdoR(x.perc)}${x.km ? ' · ' + ezKm(Math.round(x.km)) + ' km' : ''}</em></div><i><b style="width:${Math.round((x.perc || x.db) / max * 100)}%;background:${ezStSzin(k.split('|')[0])}"></b></i></div>`).join('')}</div>` : ''}
            ${l.length ? `<h4 class="st-ez-p-c">Melyik napokon edzel?</h4><div class="st-nl-napok">${napHet.map((n, i) => `<div title="${EZ_NAP[i]}: ${n} edzés"><i style="height:${Math.round(n / nmax * 100)}%"></i><span>${EZ_NAP_R[i]}</span></div>`).join('')}</div><p class="st-nl-tipp" style="text-align:left;margin:0">Leggyakrabban: <b>${esc(kedv.toLowerCase())}</b></p>` : ''}
            <p class="st-nl-tipp">Kattints egy edzésre a részletekért.</p>`;
    }
    return ezKetHasab(bal, pc, pa, panel, 'st-ez-naplo');
}
document.addEventListener('click', async e => {
    if(!e.target.closest('#page-edzes')) return;
    if(e.target.closest('[data-eznlcsv]')){ ezNlCsv(); return; }
    const lp = e.target.closest('[data-eznllep]'); if(lp){ ezNlLep(+lp.dataset.eznllep); return; }
    const ug = e.target.closest('[data-eznlugr]'); if(ug){ const k = ug.dataset.eznlugr; if(!ezNlSorrend.includes(k)){ ezNlIdo = 'mind'; ezNlSp = ''; } ezNlKiv = k; await renderEdz(); document.querySelector('.st-ez-naplo .ez-nls.on')?.scrollIntoView({ block: 'nearest' }); return; }
});
document.addEventListener('change', e => { if(e.target.matches('[data-eznlrend]')){ ezNlRend = e.target.value; store.save('sf_ez_nlrend', ezNlRend); renderEdz(); }
    if(e.target.matches('[data-eznlho]') && e.target.value){ ezNlIdo = 'ho'; ezNlHo = e.target.value; ezNlKiv = null; renderEdz(); }
    if(e.target.matches('[data-eznltol], [data-eznlig]') && e.target.value){ if(e.target.matches('[data-eznltol]')) ezNlTol = e.target.value; else ezNlIg = e.target.value; ezNlKiv = null; renderEdz(); } });
async function ezNlLep(d){
    const i = ezNlSorrend.indexOf(ezNlKiv), j = Math.max(0, Math.min(ezNlSorrend.length - 1, (i < 0 ? -1 : i) + d)); if(j === i || !ezNlSorrend.length) return;
    ezNlKiv = ezNlSorrend[j]; await renderEdz(); document.querySelector('.st-ez-naplo .ez-nls.on')?.scrollIntoView({ block: 'nearest' });
}
document.addEventListener('keydown', e => {
    if(ezTab !== 'naplo' || !ezNlKiv || !['ArrowUp', 'ArrowDown'].includes(e.key) || e.target.closest('input, textarea, select') || [...document.querySelectorAll('.modal-overlay, .ez-fiok-h')].some(x => x.getClientRects().length)) return;
    if(!document.querySelector('#page-edzes .st-ez-naplo') || !matchMedia('(min-width:1061px)').matches) return;
    e.preventDefault(); ezNlLep(e.key === 'ArrowUp' ? -1 : 1);
});

// ===================== HALADÁS =====================
let ezHlMetr = store.load('sf_ez_hlmetr', 'perc');     // perc | km | db
const EZ_HL_M = { perc: ['Idő', v => ezIdoR(v)], km: ['Táv', v => ezKm(Math.round(v)) + ' km'], db: ['Edzés', v => Math.round(v) + ' edzés'] };
// napi összesítők egy időszakra (egyszer számolva)
function ezNapOssz(tol, ig){ const m = {}; for(let s = tol; s <= ig; s = ezPlusz(s, 1)){ const o = ezOsszeg(ezNapTeljesitett(s)); if(o.db) m[s] = o; } return m; }
const ezEvesCel = () => (ezAdat.torzs && ezAdat.torzs.evesCel) || null;
function ezEvesCelModal(){
    const c = ezEvesCel() || {};
    const ov = ezModal(`Éves cél · ${ezMa().slice(0, 4)}`, `<p class="ez-megj" style="margin-top:0">Mennyit szeretnél edzeni idén? Elég az egyiket megadni.</p>
        <div class="ez-hc-mezok">${ezMezo('Edzésidő (óra / év)', 'ezEcOra', c.ora || '', ' type="number" min="0" step="10" inputmode="numeric"')}${ezMezo('Táv (km / év)', 'ezEcKm', c.km || '', ' type="number" min="0" step="50" inputmode="numeric"')}${ezMezo('Edzések száma (db / év)', 'ezEcDb', c.db || '', ' type="number" min="0" step="10" inputmode="numeric"')}</div>`,
        `${c.ora || c.km || c.db ? '<button type="button" class="btn" id="ezEcTorol">Cél törlése</button>' : ''}<span class="ez-hely"></span><button type="button" class="btn primary ez-gb-kek" id="ezEcMent">Mentés</button>`);
    const ment = cel => { ezAdat.torzs.evesCel = cel; ezMent('torzs'); ov.remove(); renderEdz(); };
    const sz = id => Math.max(0, Math.round(+ov.querySelector(id).value || 0));
    ov.querySelector('#ezEcMent').onclick = () => ment({ ora: sz('#ezEcOra'), km: sz('#ezEcKm'), db: sz('#ezEcDb') });
    const t = ov.querySelector('#ezEcTorol'); if(t) t.onclick = () => ment(null);
    setTimeout(() => ov.querySelector('#ezEcOra')?.focus(), 30);
}
function ezEvesCelHtml(iden, y){
    const c = ezEvesCel(), ma = ezMa();
    const evNap = (ezD(ma) - ezD(`${y}-01-01`)) / 864e5 + 1, hossz = (ezD(`${y + 1}-01-01`) - ezD(`${y}-01-01`)) / 864e5, hatraHet = Math.max(1, (hossz - evNap) / 7);
    if(!c || !(c.ora || c.km || c.db)) return `<section class="st-pz-kartya pad ez-ec"><div class="st-pz-fej"><h4>Éves cél</h4></div>
        <p class="ez-hc-ures">Tűzz ki éves célt órában, km-ben vagy edzésszámban – megmutatjuk, hol tartasz, és mennyi kell hetente a teljesítéshez.</p><button type="button" class="st-ez-auto" data-ezecel>Éves cél beállítása</button></section>`;
    const sor = (n, ert, cel, fmt, egys) => { const p = Math.min(100, Math.round(ert / cel * 100)), varhato = ert / evNap * hossz, elvart = cel * evNap / hossz, kell = Math.max(0, (cel - ert) / hatraHet);
        const jel = ert >= cel ? ['ok', '✓ Teljesítve'] : ert >= elvart ? ['ok', 'Terv szerint halad'] : ert >= elvart * 0.85 ? ['kozep', 'Kicsit le vagy maradva'] : ['le', 'Lemaradásban'];
        return `<div class="ez-ec-s"><div class="ez-hc-t"><span>${n}</span><b>${fmt(ert)} <em>/ ${fmt(cel)} ${egys}</em></b></div>
            <i class="ez-hc-sav ez-ec-sav"><b style="width:${p}%"></b><u style="left:${Math.min(100, elvart / cel * 100).toFixed(1)}%" title="Ennyinél kellene most tartanod"></u></i>
            <div class="ez-ec-m"><span class="j-${jel[0]}">${jel[1]}</span><span>Év végére várhatóan <b>${fmt(varhato)} ${egys}</b>${ert < cel ? ` · ${fmt(kell)} ${egys}/hét kell` : ''}</span></div></div>`; };
    return `<section class="st-pz-kartya pad ez-ec"><div class="st-pz-fej"><h4>Éves cél</h4><button type="button" class="lnk" data-ezecel>Módosítás</button></div>
        ${c.ora ? sor('Edzésidő', iden.perc / 60, c.ora, v => (Math.round(v * 10) / 10).toString().replace('.', ','), 'óra') : ''}
        ${c.km ? sor('Táv', iden.km, c.km, v => ezKm(Math.round(v)), 'km') : ''}
        ${c.db ? sor('Edzések', iden.db, c.db, v => String(Math.round(v)), 'db') : ''}</section>`;
}
// göngyölt (kumulált) grafikon: idén vs tavaly, a választott mutatóval
function ezKumHtml(m1, m0, y){
    const ma = ezMa(), M = ezHlMetr, W = 640, H = 200, P = { l: 8, r: 8, t: 14, b: 22 };
    const sor = (m, ev, ig) => { const l = []; let c = 0; for(let s = `${ev}-01-01`, i = 0; s <= ig; s = ezPlusz(s, 1), i++){ const o = m[s]; if(o) c += o[M]; l.push([i, c]); } return l; };
    const a = sor(m1, y, ma), b = sor(m0, y - 1, `${y - 1}-12-31`);
    const max = Math.max(1, ...a.map(x => x[1]), ...b.map(x => x[1])), X = i => P.l + i / 365 * (W - P.l - P.r), Y = v => H - P.b - v / max * (H - P.t - P.b);
    const ut = l => l.map(([i, v], k) => `${k ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('');
    const most = a[a.length - 1] || [0, 0], tavalyMost = (b[most[0]] || b[b.length - 1] || [0, 0])[1], f = EZ_HL_M[M][1];
    const ho = Array.from({ length: 12 }, (_, i) => { const d = ezD(`${y}-${String(i + 1).padStart(2, '0')}-01`), n = (d - ezD(`${y}-01-01`)) / 864e5; return `<text x="${X(n) + 2}" y="${H - 6}" class="x">${EZ_HO_R[i].slice(0, 3).replace('.', '')}</text><line x1="${X(n)}" x2="${X(n)}" y1="${P.t}" y2="${H - P.b}" class="r"/>`; }).join('');
    const v = ezSzazVal(most[1], tavalyMost);
    return `<section class="st-pz-kartya pad ez-kum"><div class="st-pz-fej"><h4>${y} a tavalyihoz képest</h4><span class="ez-kesz-m">göngyölt · ${EZ_HL_M[M][0].toLowerCase()}</span></div>
        <div class="ez-kum-f"><span><i class="a"></i>${y}: <b>${f(most[1])}</b></span><span><i class="b"></i>${y - 1} ugyanekkor: <b>${f(tavalyMost)}</b></span>${ezValtSzo(v)}</div>
        <svg viewBox="0 0 ${W} ${H}" class="ez-kum-svg" role="img" aria-label="Göngyölt ${EZ_HL_M[M][0]}: idén ${f(most[1])}, tavaly ugyanekkor ${f(tavalyMost)}">${ho}
            <path d="${ut(b)}" class="b"/><path d="${ut(a)}${a.length ? `L${X(most[0]).toFixed(1)},${Y(0)}L${X(0)},${Y(0)}Z` : ''}" class="af"/><path d="${ut(a)}" class="a"/>
            ${a.length ? `<circle cx="${X(most[0]).toFixed(1)}" cy="${Y(most[1]).toFixed(1)}" r="4.5" class="p"/>` : ''}</svg></section>`;
}
// aktivitás-térkép: az elmúlt 52 hét napjai, színezve az edzésidő szerint
function ezHoterHtml(m){
    const ma = ezMa(), kezd = ezPlusz(ezHetfo(ma), -7 * 52), C = 12, G = 3;
    let cel = '', aktiv = 0, napok = 0;
    for(let w = 0; w <= 52; w++) for(let d = 0; d < 7; d++){
        const s = ezPlusz(kezd, w * 7 + d); if(s > ma) continue; napok++;
        const o = m[s], p = o ? o.perc : 0; if(o) aktiv++;
        const lv = !o ? 0 : p < 30 ? 1 : p < 60 ? 2 : p < 90 ? 3 : 4;
        cel += `<rect x="${24 + w * (C + G)}" y="${16 + d * (C + G)}" width="${C}" height="${C}" rx="3" class="l${lv}"><title>${ezRovidD(s)}: ${o ? `${o.db} edzés · ${ezIdoR(p)}` : 'nincs edzés'}</title></rect>`;
    }
    const ho = []; for(let w = 0; w <= 52; w++){ const s = ezPlusz(kezd, w * 7); if(+s.slice(8) <= 7) ho.push(`<text x="${24 + w * (C + G)}" y="10" class="x">${EZ_HO_R[+s.slice(5, 7) - 1].slice(0, 3).replace('.', '')}</text>`); }
    const W = 24 + 53 * (C + G), H = 16 + 7 * (C + G);
    return `<section class="st-pz-kartya pad ez-hoter"><div class="st-pz-fej"><h4>Aktivitás</h4><span class="ez-kesz-m">52 hét · ${aktiv} aktív nap (${Math.round(aktiv / Math.max(1, napok) * 100)}%)</span></div>
        <div class="ez-hoter-w"><svg viewBox="0 0 ${W} ${H}" class="ez-hoter-svg" role="img" aria-label="Aktivitás az elmúlt 52 hétben: ${aktiv} aktív nap">${ho.join('')}
            ${['H', 'Sze', 'P'].map((n, i) => `<text x="0" y="${16 + (i * 2) * (C + G) + 10}" class="x">${n}</text>`).join('')}${cel}</svg></div>
        <div class="ez-hoter-j">kevesebb<i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i>több <em>(30 / 60 / 90 perc felett)</em></div></section>`;
}
// futótempó havonta (Strava-futások és kézi futások, ahol idő és táv is van)
function ezTempoHtml(l365){
    const ho = {}; l365.forEach(x => { if(x.sport !== 'fut' || !(x.km > 0.5) || !(x.perc > 0)) return; const k = x.s.slice(0, 7), q = ho[k] = ho[k] || { perc: 0, km: 0, db: 0 }; q.perc += x.perc; q.km += x.km; q.db++; });
    const l = Object.keys(ho).sort().slice(-12).map(k => ({ k, ...ho[k], t: ho[k].perc * 60 / ho[k].km }));
    if(l.length < 2) return `<section class="st-pz-kartya pad ez-tempo"><div class="st-pz-fej"><h4>Futótempó</h4></div><p class="ez-hc-ures">Legalább két hónapnyi futás kell (idővel és távval) ahhoz, hogy a tempód alakulását megmutassuk.</p></section>`;
    const max = Math.max(...l.map(x => x.t)), min = Math.min(...l.map(x => x.t)), span = Math.max(30, max - min);
    const elso = l[0].t, utolso = l[l.length - 1].t, kul = Math.round(elso - utolso);
    const mp = t => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`;
    return `<section class="st-pz-kartya pad ez-tempo"><div class="st-pz-fej"><h4>Futótempó</h4><span class="ez-kesz-m">átlag, perc/km</span></div>
        <div class="ez-tempo-f"><b>${mp(utolso)}</b><span>${kul > 0 ? `<em class="st-valt fel">▲ ${kul} mp/km gyorsabb</em>` : kul < 0 ? `<em class="st-valt le">▼ ${-kul} mp/km lassabb</em>` : 'változatlan'} ${EZ_HO_R[+l[0].k.slice(5) - 1].replace('.', '')} óta</span></div>
        <div class="ez-tempo-g">${l.map((x, i) => `<div class="o${i === l.length - 1 ? ' most' : ''}" title="${x.k.slice(0, 4)}. ${EZ_HO[+x.k.slice(5) - 1]}: ${mp(x.t)} /km · ${x.db} futás · ${ezKm(Math.round(x.km))} km"><span class="v">${mp(x.t)}</span><i style="height:${Math.round(25 + (max - x.t) / span * 75)}%"></i><em>${EZ_HO_R[+x.k.slice(5) - 1].slice(0, 3).replace('.', '')}</em></div>`).join('')}</div>
        <p class="ez-megj">Magasabb oszlop = gyorsabb tempó.</p></section>`;
}
function ezStHaladasHtml(){
    // nincs külön fülsor: az Áttekintés az alap, a Csúcsok a jobb panelben, a Versenyek a panel aljáról nyílik a bal oldalon
    if(ezTab === 'csucs'){ ezTab = 'halad'; ezHlPanel = 'csucs'; }
    if(ezTab === 'verseny'){ ezTab = 'halad'; ezHlPanel = 'vers'; }
    const vers = ezHlPanel === 'vers';
    const ma = ezMa(), y = +ma.slice(0, 4), mmdd = ma.slice(5), M = ezHlMetr, f = EZ_HL_M[M][1];
    const m1 = ezNapOssz(`${y}-01-01`, ma), m0 = ezNapOssz(`${y - 1}-01-01`, `${y - 1}-12-31`);
    const all = { ...m0, ...m1 };
    const szum = (m, tol, ig) => Object.entries(m).reduce((o, [s, x]) => s >= tol && s <= ig ? (o.db += x.db, o.perc += x.perc, o.km += x.km, o) : o, { db: 0, perc: 0, km: 0 });
    const iden = szum(m1, `${y}-01-01`, ma), tavaly = szum(m0, `${y - 1}-01-01`, `${y - 1}-${mmdd}`);
    const metr = `<div class="st-nl-ido ez-hl-metr">${Object.entries(EZ_HL_M).map(([k, [n]]) => `<button type="button" data-ezhlmetr="${k}" class="${M === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    const ev = `<section class="st-pz-kartya pad ez-ev"><div class="st-pz-fej"><h4>${y} eddig</h4><span class="ez-kesz-m">a tavalyi azonos időszakhoz</span></div>
        <div class="ez-ev-r">${[['Edzés', String(iden.db), ezSzazVal(iden.db, tavaly.db), `${tavaly.db} tavaly`], ['Edzésidő', ezIdoR(iden.perc), ezSzazVal(iden.perc, tavaly.perc), ezIdoR(tavaly.perc) + ' tavaly'],
            ['Táv', ezKm(Math.round(iden.km)) + ' km', ezSzazVal(iden.km, tavaly.km), ezKm(Math.round(tavaly.km)) + ' km tavaly']].map(([n, v, vv, t]) =>
            `<div><em>${n}</em><b>${esc(v)}</b><span>${ezValtSzo(vv)}<i>${esc(t)}</i></span></div>`).join('')}</div></section>`;
    // havonta, 12 hónap, a választott mutatóval
    const hok = Array.from({ length: 12 }, (_, i) => { const d = new Date(y, +mmdd.slice(0, 2) - 1 - (11 - i), 1), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        return { k, m: d.getMonth(), ...szum(all, `${k}-01`, `${k}-31`) }; });
    const hmax = Math.max(1, ...hok.map(x => x[M])), hatl = hok.slice(0, 11).reduce((a, x) => a + x[M], 0) / 11;
    const havi = `<section class="st-pz-kartya pad ez-havi"><div class="st-pz-fej"><h4>Havonta</h4><span class="ez-kesz-m">${EZ_HL_M[M][0].toLowerCase()} · átlag ${f(hatl)}</span></div>
        <div class="ez-havi-g">${hok.map((x, i) => `<div class="o${i === 11 ? ' most' : ''}" title="${x.k.slice(0, 4)}. ${EZ_HO[x.m]}: ${ezIdoR(x.perc)} · ${ezKm(Math.round(x.km))} km · ${x.db} edzés"><span class="v">${x[M] && (i === 11 || (x[M] === hmax && i < 10)) ? f(x[M]) : ''}</span><i style="height:${Math.max(x[M] ? 3 : 0, Math.round(x[M] / hmax * 100))}%"></i><em>${EZ_HO_R[x.m].slice(0, 3).replace('.', '')}</em></div>`).join('')}</div></section>`;
    // intenzitás az elmúlt 4 hétben
    const zon = [0, 0, 0, 0, 0]; ezIdoszakTelj(ezPlusz(ma, -27), ma).forEach(x => x.akt.forEach(a => Array.isArray(a.zon) && a.zon.forEach((v, i) => { if(i < 5) zon[i] += v || 0; })));
    const zo = zon.reduce((a, b) => a + b, 0), kon = zon[0] + zon[1], koz = zon[2], kem = zon[3] + zon[4], pc = v => zo ? Math.round(v / zo * 100) : 0;
    const intenz = `<section class="st-pz-kartya pad ez-int"><div class="st-pz-fej"><h4>Intenzitás</h4><span class="ez-kesz-m">utolsó 4 hét · pulzus alapján</span></div>
        ${zo ? `<div class="ez-int-sav"><i class="k" style="flex:${kon || 0.0001}"></i><i class="m" style="flex:${koz || 0.0001}"></i><i class="n" style="flex:${kem || 0.0001}"></i></div>
        <div class="ez-int-j"><span><i class="k"></i>Könnyű (Z1–2) <b>${pc(kon)}%</b></span><span><i class="m"></i>Közepes (Z3) <b>${pc(koz)}%</b></span><span><i class="n"></i>Kemény (Z4–5) <b>${pc(kem)}%</b></span></div>
        <p class="ez-int-t">${pc(kon) >= 75 ? '✓ Jó arány: az edzésidő nagy része könnyű, ez építi az alapállóképességet.' : pc(koz) > 35 ? 'Sok a közepes intenzitás. Az állóképességi sportolók többsége a 80/20 elvet követi: az idő ~80%-a könnyű, ~20%-a kemény.' : 'Kevés a könnyű edzés. A 80/20 elv szerint az edzésidő ~80%-a legyen könnyű (beszélgetős tempó).'}</p>`
        : `<p class="ez-hc-ures">${ezStravaKapcs() ? 'Az elmúlt 4 hétben nincs pulzusadatos Strava-edzés.' : 'Kösd össze a Stravát – a pulzuszónákból megmutatjuk, mennyi volt a könnyű, közepes és kemény edzés.'}</p>`}</section>`;
    // sportágak 90 napra
    const l365 = ezIdoszakTelj(ezPlusz(ma, -364), ma), l90 = l365.filter(x => x.s >= ezPlusz(ma, -89)), sp = {};
    l90.forEach(x => { const kk = x.sport === 'egy' ? 'egy|' + ezEgyCimke(x.n) : x.sport, q = sp[kk] = sp[kk] || { db: 0, perc: 0, km: 0, n: x.n }; q.db++; q.perc += x.perc; q.km += x.km; });
    const spL = Object.entries(sp).sort((a, b) => b[1].perc - a[1].perc), spO = spL.reduce((a, [, x]) => a + (x.perc || 0), 0) || 1;
    const spk = `<section class="st-pz-kartya pad ez-spm"><div class="st-pz-fej"><h4>Sportágak</h4><span class="ez-kesz-m">utolsó 90 nap</span></div>
        ${spL.length ? `<div class="ez-int-sav">${spL.map(([k, x]) => `<i style="flex:${x.perc || 0.0001};background:${ezStSzin(k.split('|')[0])}"></i>`).join('')}</div>
        <div class="st-nl-spl">${spL.map(([k, x]) => `<div><div class="t">${ezStIk(k.split('|')[0], 'kicsi', x.n)}<span>${esc(k.split('|')[1] || ezSp(k)[0])}</span><em>${Math.round((x.perc || 0) / spO * 100)}% · ${x.db}× · ${ezIdoR(x.perc)}${x.km ? ' · ' + ezKm(Math.round(x.km)) + ' km' : ''}</em></div></div>`).join('')}</div>` : '<p class="ez-hc-ures">Az elmúlt 90 napban nincs elvégzett edzés.</p>'}</section>`;
    // rekordok (1 év)
    const h0 = ezHetfo(ma); let legjobbHet = null, legtobbHet = null;
    for(let i = 0; i < 52; i++){ const h = ezPlusz(h0, -7 * i), t = szum(all, h, ezPlusz(h, 6)); if(!legjobbHet || t.perc > legjobbHet.perc) legjobbHet = { h, ...t }; if(!legtobbHet || t.db > legtobbHet.db) legtobbHet = { h, ...t }; }
    const legjobbHo = hok.reduce((m, x) => !m || x.perc > m.perc ? x : m, null);
    let sorHet = ezHetTerheles(h0).perc > 0 ? 1 : 0; for(let i = 1; i <= 104; i++){ if(szum(all, ezPlusz(h0, -7 * i), ezPlusz(h0, -7 * i + 6)).db) sorHet++; else break; }
    let napSor = 0, napMax = 0; for(let s = ezPlusz(ma, -364); s <= ma; s = ezPlusz(s, 1)){ if(all[s]) { napSor++; napMax = Math.max(napMax, napSor); } else napSor = 0; }
    const hossz = l365.reduce((m, x) => x.km > (m ? m.km : 0) ? x : m, null), leghosszabbIdo = l365.reduce((m, x) => x.perc > (m ? m.perc : 0) ? x : m, null);
    const rek = [['Legaktívabb hét', legjobbHet && legjobbHet.perc ? ezIdoR(legjobbHet.perc) : '—', legjobbHet && legjobbHet.perc ? ezHetCim(legjobbHet.h) : ''],
        ['Legaktívabb hónap', legjobbHo && legjobbHo.perc ? ezIdoR(legjobbHo.perc) : '—', legjobbHo && legjobbHo.perc ? `${legjobbHo.k.slice(0, 4)}. ${EZ_HO[legjobbHo.m]} · ${legjobbHo.db} edzés` : ''],
        ['Legtöbb edzés egy héten', legtobbHet && legtobbHet.db ? `${legtobbHet.db} edzés` : '—', legtobbHet && legtobbHet.db ? ezHetCim(legtobbHet.h) : ''],
        ['Leghosszabb edzés', leghosszabbIdo ? ezIdoR(leghosszabbIdo.perc) : '—', leghosszabbIdo ? `${leghosszabbIdo.n} · ${ezRovidD(leghosszabbIdo.s)}` : ''],
        ['Leghosszabb táv', hossz ? ezKm(Math.round(hossz.km * 10) / 10) + ' km' : '—', hossz ? `${hossz.n} · ${ezRovidD(hossz.s)}` : ''],
        ['Sorozatok', `${sorHet} hét`, `aktív hetek most egymás után · leghosszabb napi sorozat: ${napMax} nap`]];
    const pTab = `<div class="st-nl-ido ez-hl-pt" role="tablist">${[['csucs', 'Csúcsok'], ['rek', 'Célok és rekordok'], ['vers', 'Versenyek']].map(([k, n]) => `<button type="button" role="tab" data-ezhlp="${k}" class="${ezHlPanel === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    const panel = pTab + (ezHlPanel === 'rek' ? `<div class="ez-ec-gep">${ezEvesCelHtml(iden, y)}</div><h4 class="st-ez-p-c">Rekordok · utolsó 1 év</h4><div class="ez-rek">${rek.map(([n, v, a]) => `<div><em>${esc(n)}</em><b>${esc(v)}</b>${a ? `<span>${esc(a)}</span>` : ''}</div>`).join('')}</div>`
        : ezHlPanel === 'vers' ? `${ezVersenyVisszaHtml()}<p class="ez-megj">A versenyek listája balra látszik. Az Áttekintéshez a Csúcsok vagy a Célok fülre koppintva térsz vissza.</p>`
        : `<div class="ez-cs-p">${ezCsucsHtml()}</div>`);
    const bal = vers ? `<div class="st-ez-hl2">${ezVersenyHtml()}</div>` : `<div class="ez-tv-fs">${metr}</div>${ev}<div class="ez-ec-mob">${ezEvesCelHtml(iden, y)}</div>${ezKumHtml(m1, m0, y)}<div class="ez-hl-2">${havi}${intenz}</div>${ezHoterHtml(all)}${ezTerhelesHtml()}<div class="ez-hl-2">${spk}${ezTempoHtml(l365)}</div>`;
    return ezKetHasab(bal, 'Haladás', vers ? 'Versenyek' : `${y}`, panel, 'st-ez-halad' + (vers ? ' ez-hl-v' : ''));
}

// ---- események ----
document.addEventListener('click', e => {
    if(!e.target.closest('#page-edzes, .modal-overlay')) return;
    if(e.target.closest('[data-ezhcel]')){ ezHetiCelModal(); return; }
    const ez = e.target.closest('[data-ezerz]'); if(ez){ e.stopPropagation(); const [d, id, n] = ez.dataset.ezerz.split('|'); ezErzMent(d, id, +n); return; }
    if(e.target.closest('[data-ezecel]')){ ezEvesCelModal(); return; }
    const hm = e.target.closest('[data-ezhlmetr]'); if(hm){ ezHlMetr = hm.dataset.ezhlmetr; store.save('sf_ez_hlmetr', ezHlMetr); renderEdz(); return; }
    const ni = e.target.closest('[data-eznlido]'); if(ni){ ezNlIdo = ni.dataset.eznlido; ezNlKiv = null; renderEdz(); return; }
    const ns = e.target.closest('[data-eznlsp]'); if(ns){ ezNlSp = ns.dataset.eznlsp; ezNlKiv = null; renderEdz(); return; }
    if(e.target.closest('[data-eznlkivx]')){ ezNlKiv = null; renderEdz(); return; }
});
// Gépen a Napló listájában egy edzésre kattintva a jobb panelben nyílnak a részletek (telefonon a megszokott ablak)
document.addEventListener('click', e => {
    const r = e.target.closest('.st-ez-naplo .st-ezf-b [data-eznl]'); if(!r || !matchMedia('(min-width:1061px)').matches) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const b = document.querySelector('.st-ez-naplo .st-ezf-b'), sc = b ? b.scrollTop : 0;
    ezNlKiv = ezNlKiv === r.dataset.eznl ? null : r.dataset.eznl; renderEdz().then(() => { const b2 = document.querySelector('.st-ez-naplo .st-ezf-b'); if(b2) b2.scrollTop = sc; });
}, true);
document.addEventListener('input', e => { if(!e.target.matches('[data-eznlker]')) return;
    const q = e.target.value.trim().toLowerCase(), r = e.target.closest('.st-ezf-b'); let van = 0;
    r.querySelectorAll('.st-nl-l .ez-nls').forEach(x => { const ok = !q || x.dataset.eznln.includes(q); x.hidden = !ok; if(ok) van++; });
    r.querySelectorAll('.st-nl-ho').forEach(sz => sz.hidden = ![...sz.querySelectorAll('.ez-nls')].some(x => !x.hidden));
    const u = r.querySelector('.st-nl-nincs'); if(u) u.hidden = !!van || !q; });
