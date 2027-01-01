// Sikerfüzet – Privát rész: szokások, jelvények, események, olvasás, testsúly, egészség, gyors rögzítés, feladatok, hangjegyzet, Ma oldal, rétegek, szabályaim
// (Az app/app.js-ből kiszervezve. A fájlok sorrendje az index.html-ben számít: mind ugyanabban a globális térben futnak.)

// ===================== SZOKÁSOK =====================
// Szokás: { id, n, ik, ter, cel, napok: [0..6] (hétfő = 0; üres/nincs = minden nap), uj: 'YYYY-MM-DD', arch }
// Napló: napok: { 'YYYY-MM-DD': [szokás-id, …] }
const SZ_IK = {
    viz:['Víz','M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z'],
    alvas:['Alvás','M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z'],
    konyv:['Olvasás','M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5V21h16'],
    seta:['Séta','M13 4.5a1.5 1.5 0 1 0 0-.01M9 21l2.5-6.5L14 17v4M10 12l2-4 4 3 3 .5M12 8l-3 1-2 3'],
    edzes:['Mozgás','M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12'],
    alma:['Egészséges étel','M12 7c-2-2-7-1.5-7 4 0 4 3 9 5 9 1 0 1.5-.5 2-.5s1 .5 2 .5c2 0 5-5 5-9 0-5.5-5-6-7-4zM12 7c0-2 1-3.5 3-4'],
    tilt:['Lemondás','M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M5.6 5.6l12.8 12.8'],
    medit:['Meditáció','M12 5a2 2 0 1 0 0-.01M4 20c2-3 5-4 8-4s6 1 8 4M8 13l4-3 4 3'],
    naplo:['Napló','M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5'],
    penz:['Pénz','M12 3v18M16 7H10a3 3 0 0 0 0 6h4a3 3 0 0 1 0 6H8'],
    telefon:['Képernyőidő','M7 2h10v20H7zM11 18h2'],
    sziv:['Kapcsolat','M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10z'],
    nyelv:['Tanulás','M3 7l9-4 9 4-9 4zM7 9v5c0 1.5 2.5 3 5 3s5-1.5 5-3V9'],
    tabletta:['Vitamin','M10.5 3.5a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7-7zM7 7l7 7'],
    alkohol:['Alkohol nélkül','M10 2h4M10.5 2v4.5L8 10v11h8V10l-2.5-3.5V2M8 14h8'],
    cigi:['Dohányzás nélkül','M3 15h12v3H3zM18 15v3M21 15v3M18 11c0-2 2-2 2-4M3 3l18 18'],
    zaszlo:['Sport','M5 21V4M5 4h11l-2 4 2 4H5'],
    ejjel:['Éjjelezés nélkül','M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5zM3 3l18 18'],
    fekvo:['Fekvőtámasz','M4 15h9l5-3h3M6 15v4M18 12v7M3 19h18M15 9.5a1.5 1.5 0 1 0 0-.01'],
    csalad:['Család','M9 11a3 3 0 1 0 0-.01M17 11.5a2.5 2.5 0 1 0 0-.01M3 20c0-3 2.7-5 6-5s6 2 6 5M14.5 16.2c.9-.5 2-.7 3-.7 2.5 0 3.5 1.8 3.5 4.5'],
    naptar:['Tervezés','M3 5h18v16H3zM3 10h18M8 3v4M16 3v4'],
    cel:['Cél','M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 12h.01'],
    level:['Üzenet','M3 6h18v12H3zM3 7l9 6 9-6'],
    laptop:['Gép','M4 5h16v11H4zM2 19h20'],
    persely:['Megtakarítás','M19 11c0-3.3-3.1-6-7-6s-7 2.7-7 6c0 2 1.2 3.8 3 4.9V19h3v-2h2v2h3v-3.1c1.8-1.1 3-2.9 3-4.9zM15 10h.01M10 6.5h4'],
    pipa:['Egyéb','M5 12l5 5 9-10'],
};
const szIkSvg = k => window.stoaIkon('sz', SZ_IK[k] ? k : 'pipa') || `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${(SZ_IK[k] || SZ_IK.pipa)[1]}"/></svg>`;
// Szokás-ajánlások kategóriánként (a célok életterületei), mindegyikben legalább 10.
// A sorrend számít: az elemek indexe a data-szjav – új ajánlást a lista végére érdemes tenni.
const SZ_JAVASLAT = [['Kerüld az alkoholt','alkohol','eg'], ['Kerüld a dohányzást','cigi','eg'], ['Sport','zaszlo','sp'], ['Kerüld az éjjelezést','ejjel','eg'], ['Fekvőtámasz','fekvo','sp'],
    ['Igyál 2 liter vizet','viz','eg'], ['Alvás 23 előtt','alvas','eg'], ['10 oldal olvasás','konyv','sz'], ['Nincs cukor','tilt','eg'],
    ['10 perc séta','seta','eg'], ['5 perc meditáció','medit','sz'], ['Hívd fel a családot','sziv','cs'], ['Nincs impulzusvásárlás','penz','pe'],
    // Egészség
    ['Napi 8000 lépés','seta','eg'], ['Zöldség vagy gyümölcs minden étkezéshez','alma','eg'], ['Vitamin','tabletta','eg'], ['10 perc nyújtás','edzes','sp'],
    ['Lefekvés előtt 1 órával nincs képernyő','telefon','eg'],
    // Pénzügy
    ['Költések rögzítése','naplo','pe'], ['Napi 1000 Ft félretétele','persely','pe'], ['Nincs ételrendelés','tilt','pe'], ['Ebéd otthonról','alma','pe'],
    ['Bevásárlás csak listával','naplo','pe'], ['24 óra várakozás nagyobb vásárlás előtt','tilt','pe'], ['Heti költségvetés átnézése','naptar','pe'],
    ['10 perc pénzügyi olvasás','konyv','pe'], ['Számlák időben kifizetése','pipa','pe'], ['Nincs kávé útközben','tilt','pe'],
    // Család és párkapcsolat
    ['Közös vacsora','alma','cs'], ['Telefon nélküli közös idő','telefon','cs'], ['Mondj valami kedveset','sziv','cs'], ['Randi este','sziv','cs'],
    ['Írj egy barátnak','level','cs'], ['Közös séta','seta','cs'], ['Köszönd meg valakinek','sziv','cs'], ['Látogasd meg a szüleidet','csalad','cs'],
    ['Segíts be otthon','pipa','cs'], ['Figyelmesen hallgass meg valakit','csalad','cs'],
    // Személyes fejlődés
    ['Napló írása','naplo','sz'], ['3 dolog, amiért hálás vagy','naplo','sz'], ['15 perc nyelvtanulás','nyelv','sz'], ['Reggel: a nap 3 célja','cel','sz'],
    ['Korai kelés','alvas','sz'], ['Hideg zuhany','viz','sz'], ['Podcast vagy hangoskönyv','nyelv','sz'], ['Közösségi média max. 30 perc','telefon','sz'],
    ['Heti tervezés','naptar','sz'], ['Tanulj ma valami újat','nyelv','sz'],
    // Szakmai
    ['Napi 10 telefonhívás','telefon','ov'], ['Ajánlás kérése','csalad','ov'], ['Ügyfél-utánkövetés','level','ov'], ['Napi terv a munkanap elején','naptar','ov'],
    ['1 óra elmélyült munka','cel','ov'], ['E-mailek naponta csak kétszer','level','ov'], ['15 perc szakmai olvasás','konyv','ov'], ['Ügyféllista frissítése','laptop','ov'],
    ['Termékismeret tanulása','nyelv','ov'], ['Új szakmai kapcsolat','csalad','ov'], ['Nap végi értékelés','naplo','ov'],
    // --- második kör ---
    // Egészség
    ['Reggeli minden nap','alma','eg'], ['Lépcső a lift helyett','seta','eg'], ['20 perc kardió','zaszlo','sp'], ['1 perc plank','fekvo','sp'],
    ['30 guggolás','edzes','sp'], ['Nincs üdítő','tilt','eg'], ['7–8 óra alvás','alvas','eg'], ['Nincs evés 20 óra után','tilt','eg'],
    ['5 perc testtartás-gyakorlat','edzes','sp'], ['Óránként képernyőszünet','telefon','eg'],
    // Sport és regeneráció
    ['Edzés a heti terv szerint','edzes','sp'], ['10 perc SMR-henger','edzes','sp'], ['10 perc mobilitás','seta','sp'], ['Pihenőnap betartása','alvas','sp'],
    // Pénzügy
    ['Tárcák egyenlegének ellenőrzése','penz','pe'], ['Napi költési keret betartása','penz','pe'], ['Hetente egy kiadás lefaragása','tilt','pe'],
    ['Árösszehasonlítás vásárlás előtt','penz','pe'], ['Előfizetések átnézése','naptar','pe'], ['Megtakarítási cél ellenőrzése','cel','pe'],
    ['Nincs online vásárlás','laptop','pe'], ['Bevételötlet felírása','naplo','pe'], ['Nyugták lefotózása','telefon','pe'], ['Heti egy költésmentes nap','persely','pe'],
    // Család és párkapcsolat
    ['Esti beszélgetés a pároddal','sziv','cs'], ['Napi ölelés','sziv','cs'], ['Közös reggeli','alma','cs'], ['Családi játékest','csalad','cs'],
    ['Kérdezd meg, hogy telt a napja','sziv','cs'], ['Közös főzés','alma','cs'], ['Kis meglepetés a párodnak','sziv','cs'], ['Fotó a nagyszülőknek','telefon','cs'],
    ['Születésnapok számontartása','naptar','cs'], ['Hétvégi közös program tervezése','naptar','cs'],
    // Személyes fejlődés
    ['Reggeli rutin','alvas','sz'], ['Esti rutin','alvas','sz'], ['5 perc légzőgyakorlat','medit','sz'], ['A céljaid átolvasása','cel','sz'],
    ['Esti kérdés: mi ment jól?','naplo','sz'], ['1 óra digitális detox','telefon','sz'], ['10 perc rendrakás','pipa','sz'], ['20 perc kreatív hobbi','pipa','sz'],
    ['20 perc online kurzus','laptop','sz'], ['Megerősítő mondatok','sziv','sz'],
    // Szakmai
    ['Heti 3 ügyféltalálkozó','csalad','ov'], ['Prezentáció gyakorlása','nyelv','ov'], ['Teendőlista lezárása nap végén','pipa','ov'], ['Üres beérkező mappa','level','ov'],
    ['Egyeztetés a vezetőddel','csalad','ov'], ['Heti célok átnézése','cel','ov'], ['Új ötlet felírása','naplo','ov'], ['Heti szakmai poszt','laptop','ov'],
    ['Hívásforgatókönyv gyakorlása','telefon','ov'], ['Időblokkok a naptárban','naptar','ov'],
];
// Az ajánlások kártyáján épp nyitott kategória (eszközönként megjegyezve).
let szJavTer = store.load('sf_sz_javter', '');
let szNap = '', szHo = '';
const szAktiv = d => (d.lista || []).filter(h => !h.arch);
// Heti X-szeres szokás (h.het = 1…6): a hét bármelyik napján pipálható, a hét (H–V) számít.
const szHeti = h => h.het > 0 && h.het < 7;
const szEsedekes = (h, s) => s >= (h.uj || '2000-01-01') && (szHeti(h) || !h.napok || !h.napok.length || h.napok.includes(ezNapIdx(s)));
const szKesz = (d, h, s) => ((d.napok || {})[s] || []).includes(h.id);
const szHetEleje = s => ezPlusz(s, -ezNapIdx(s));
function szHetDb(d, h, s){ const e = szHetEleje(s); let n = 0; for(let i = 0; i < 7; i++) if(szKesz(d, h, ezPlusz(e, i))) n++; return n; }
// Számít-e a napi összesítőben: a napi szokás, ha esedékes; a heti, ha aznap pipáltad, vagy a heti cél még nincs meg.
const szSzamit = (d, h, s) => szEsedekes(h, s) && (!szHeti(h) || szKesz(d, h, s) || szHetDb(d, h, s) < h.het);
const szSorSzo = (h, n) => `${n} ${szHeti(h) ? 'hetes' : 'napos'} sorozat`;
const szGyakSzo = h => szHeti(h) ? `Heti ${h.het}×` : h.napok && h.napok.length ? h.napok.map(i => ['H','K','Sze','Cs','P','Szo','V'][i]).join(', ') : 'Minden nap';
function szValt(d, id, s){
    const h = (d.lista || []).find(x => x.id === id), elotte = h ? new Set(szMkMeg(d, h)) : null;
    const l = (d.napok[s] || []).slice(), i = l.indexOf(id);
    if(i >= 0) l.splice(i, 1); else l.push(id);
    if(l.length) d.napok[s] = l; else delete d.napok[s];
    prvMent('szokasok');
    try { if(i < 0 && navigator.vibrate) navigator.vibrate(12); } catch(e){}
    // új mérföldkő a pipával → ünneplés
    if(h && i < 0){ const uj = szMkLista(d, h).filter(m => m.meg && !elotte.has(m.k)); if(uj.length) szMkToast(h, uj[uj.length - 1]); }
    if(h) szNaploba(h, s, i < 0).catch(() => {});
}
// szokás → napló: ha az adott napra már van napló-bejegyzés, a szokáshoz illő tevékenység bekerül (pipa levételekor kikerül, ha mi tettük be)
async function szNaploba(h, s, be){
    const y = s.slice(0, 4); await nlEv(y);
    const kulcs = nlEvKulcs(y), doc = PRV[kulcs]; if(!doc || !Array.isArray(doc.bej)) return;
    const l = doc.bej.filter(b => b.d === s); if(!l.length) return;
    const b = l.sort((p, q) => String(q.ido || '').localeCompare(String(p.ido || '')))[0];
    if(!Array.isArray(b.tev)) b.tev = [];
    if(!be){ const auto = (b.tevSz || {})[h.id]; if(!auto) return; b.tev = b.tev.filter(t => t !== auto); delete b.tevSz[h.id]; if(!Object.keys(b.tevSz).length) delete b.tevSz; prvMent(kulcs); try { if(typeof renderNaplo === 'function') renderNaplo(); } catch(e){} return; }
    const B = await nlBeall(), hn = nlNorm(h.n || '');
    const fo = hn.split(' ').filter(w => w.length >= 4 && !/^(perc|napi|heti|liter|minden|legalabb|darab|oldal|lepes)$/.test(w));
    const t = (B.tev || []).filter(x => !x.arch && x.n).find(x => { const tn = nlNorm(x.n); return tn.length >= 3 && (tn === hn || (fo.length && fo.every(w => tn.includes(w.slice(0, Math.max(4, w.length - 3)))))); });
    if(!t || b.tev.includes(t.id)) return;
    b.tev.push(t.id); b.tevSz = { ...(b.tevSz || {}), [h.id]: t.id }; prvMent(kulcs);
    try { if(typeof renderNaplo === 'function') renderNaplo(); } catch(e){}
}
// ===================== MÉRFÖLDKŐ-JELVÉNYEK =====================
// Két sáv: a valaha elért leghosszabb sorozat (így a megszakadt sorozat sem veszi el a
// megszerzett jelvényt) és az összes teljesítés. Fokozatok: bronz → ezüst → arany → gyémánt → legenda.
const SZ_MK_FOK = ['bronz', 'ezust', 'arany', 'gyemant', 'legenda'];
const SZ_MK_SZIN = { bronz:['#f8c58f','#b45f22'], ezust:['#f1f5f9','#8193ab'], arany:['#fde68a','#d97706'], gyemant:['#a5f3fc','#4f46e5'], legenda:['#f5b8ff','#7c3aed'] };
const SZ_MK_SOR_NAP = [[3,'Elindultál','bronz'], [7,'Egy hét','bronz'], [14,'Két hét','ezust'], [21,'Szokássá vált','ezust'], [30,'Egy hónap','arany'],
    [60,'Két hónap','arany'], [100,'Száz nap','gyemant'], [200,'Kétszáz nap','gyemant'], [365,'Egy év','legenda']];
const SZ_MK_SOR_HET = [[2,'Két hét','bronz'], [4,'Egy hónap','bronz'], [8,'Két hónap','ezust'], [12,'Negyedév','arany'], [26,'Fél év','gyemant'], [52,'Egy év','legenda']];
const SZ_MK_OSSZ = [[10,'Tízes','bronz'], [25,'Negyedszáz','bronz'], [50,'Ötvenes','ezust'], [100,'Százas','arany'], [250,'Negyedezer','gyemant'],
    [500,'Ötszázas','gyemant'], [1000,'Ezres','legenda']];
const szOssz = (d, h) => Object.values(d.napok || {}).filter(l => l.includes(h.id)).length;
function szMkLista(d, h){
    const hh = szHeti(h), leg = szLeghosszabb(d, h), o = szOssz(d, h);
    return [...(hh ? SZ_MK_SOR_HET : SZ_MK_SOR_NAP).map(([n, cim, t]) => ({ k: 's' + n, n, cim, t, tip: 'sor', szo: `${n} ${hh ? 'hetes' : 'napos'} sorozat`, meg: leg >= n, most: leg })),
            ...SZ_MK_OSSZ.map(([n, cim, t]) => ({ k: 'o' + n, n, cim, t, tip: 'ossz', szo: `${n}× teljesítve`, meg: o >= n, most: o }))];
}
const szMkMeg = (d, h) => szMkLista(d, h).filter(m => m.meg).map(m => m.k);
// A legrangosabb megszerzett jelvény (fokozat, azon belül a sorozat előbb)
function szMkLegjobb(d, h){
    const l = szMkLista(d, h).filter(m => m.meg);
    return l.sort((a, b) => SZ_MK_FOK.indexOf(b.t) - SZ_MK_FOK.indexOf(a.t) || (a.tip === 'sor' ? -1 : 1) - (b.tip === 'sor' ? -1 : 1) || b.n - a.n)[0] || null;
}
let szMkUid = 0;
function szMkSvg(m, zarva){
    const [a, b] = zarva ? ['#f3f4f6', '#d1d5db'] : SZ_MK_SZIN[m.t], id = 'szmk' + (++szMkUid);
    const fs = m.n >= 1000 ? 10 : m.n >= 100 ? 12.5 : 15;
    return `<svg viewBox="0 0 48 56" class="sz-mk-svg" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
        <path d="M15 33 9.5 53.5l8-3.8 4.3 6.3L24 39zM33 33l5.5 20.5-8-3.8-4.3 6.3L24 39z" fill="${zarva ? '#e5e7eb' : b}" opacity=".9"/>
        <circle cx="24" cy="22" r="20" fill="url(#${id})"/><circle cx="24" cy="22" r="15.5" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2"/>
        ${m.tip === 'sor' ? `<path d="M24 6.5c1.2 2 3.3 3.2 3.3 5.6a3.3 3.3 0 0 1-6.6 0c0-1.3.6-2.2 1.3-3" fill="none" stroke="${zarva ? '#cbd5e1' : '#fff'}" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>` : ''}
        <text x="24" y="${m.tip === 'sor' ? 31 : 27.5}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="${zarva ? '#9ca3af' : '#fff'}" font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif">${m.n}${m.tip === 'ossz' ? '×' : ''}</text></svg>`;
}
function szMkToast(h, m){
    document.querySelectorAll('.sz-mk-toast').forEach(x => x.remove());
    const t = document.createElement('div'); t.className = 'sz-mk-toast'; t.setAttribute('role', 'status');
    t.innerHTML = `${szMkSvg(m)}<span><em>Új mérföldkő!</em><b>${esc(m.cim)} · ${esc(m.szo)}</b><small>${esc(h.n)}</small></span>`;
    document.body.appendChild(t);
    try { if(navigator.vibrate) navigator.vibrate([20, 60, 30]); } catch(e){}
    setTimeout(() => t.classList.add('el'), 3800); setTimeout(() => t.remove(), 4300);
    t.addEventListener('click', () => t.remove());
}
// A szokás részleteinek jelvény-szakasza: megszerzett színesen, a többi szürkén, és mennyi van a következőig.
function szMkReszletHtml(d, h){
    const l = szMkLista(d, h);
    const sav = (tip, cim) => { const x = l.filter(m => m.tip === tip), kov = x.find(m => !m.meg);
        return `<div class="sz-mk-sav"><div class="sz-mk-savfej"><b>${cim}</b>${kov ? `<em>következő: ${esc(kov.szo)} · még ${kov.n - kov.most}</em>` : `<em>${sfIkon('kupa')} minden megvan!</em>`}</div>
            <div class="sz-mk-racs">${x.map(m => `<span class="sz-mk${m.meg ? '' : ' zarva'}" title="${esc(m.cim + ' – ' + m.szo)}">${szMkSvg(m, !m.meg)}<em>${esc(m.cim)}</em></span>`).join('')}</div></div>`; };
    return sav('sor', 'Sorozat') + sav('ossz', 'Teljesítések');
}
// Sorozat: visszafelé számolt egymást követő, esedékes és teljesített napok.
// A mai nap még nem töri meg (ha még nincs kipipálva, tegnaptól számolunk).
function szSorozat(d, h){
    if(szHeti(h)){
        // Hetekben: a folyó hét csak akkor számít, ha már megvan; ha még nincs, nem töri meg.
        let e = szHetEleje(ezMa()), n = 0, lep = 0;
        if(szHetDb(d, h, e) < h.het) e = ezPlusz(e, -7);
        while(ezPlusz(e, 6) >= (h.uj || '2000-01-01') && lep++ < 200){ if(szHetDb(d, h, e) >= h.het) n++; else break; e = ezPlusz(e, -7); }
        return n;
    }
    let s = ezMa(), n = 0, lep = 0;
    if(szEsedekes(h, s) && !szKesz(d, h, s)) s = ezPlusz(s, -1);
    while(s >= (h.uj || '2000-01-01') && lep++ < 800){
        if(szEsedekes(h, s)){ if(szKesz(d, h, s)) n++; else break; }
        s = ezPlusz(s, -1);
    }
    return n;
}
// Heti szokásnál: a hetek teljesülése (a heti célig számolva) a [veg-n+1, veg] időszakba eső heteken.
function szHetiArany(d, h, veg, n){
    const ma = ezMa(), tol = ezPlusz(veg, -(n - 1));
    let e = szHetEleje(veg), ossz = 0, db = 0;
    while(ezPlusz(e, 6) >= tol){
        if(ezPlusz(e, 6) >= (h.uj || '2000-01-01')){
            const k = szHetDb(d, h, e);
            // a folyó (még tartó) hét csak akkor számít, ha már teljesült
            if(!(ezPlusz(e, 6) >= ma && k < h.het)){ ossz += Math.min(k, h.het) / h.het; db++; }
        }
        e = ezPlusz(e, -7);
    }
    return db ? Math.round(ossz / db * 100) : null;
}
function szArany(d, h, napok = 30){
    if(szHeti(h)) return szHetiArany(d, h, ezMa(), napok);
    let es = 0, k = 0;
    for(let i = 0; i < napok; i++){ const s = ezPlusz(ezMa(), -i); if(!szEsedekes(h, s)) continue; if(i === 0 && !szKesz(d, h, s)) continue; es++; if(szKesz(d, h, s)) k++; }
    return es ? Math.round(k / es * 100) : null;
}
// A Célok területi paneljéhez: az adott terület szokásainak átlagos teljesülése (30 nap).
window.sfSzokasTerStat = function(ter){
    const d = PRV.szokasok; if(!d) return null;
    const l = szAktiv(d).filter(h => h.ter === ter).map(h => szArany(d, h)).filter(x => x != null);
    return l.length ? { pct: Math.round(l.reduce((a, b) => a + b, 0) / l.length), db: l.length } : null;
};
const szNapiAllas = (d, s) => { const l = szAktiv(d).filter(h => szSzamit(d, h, s)); return { es: l.length, kesz: l.filter(h => szKesz(d, h, s)).length }; };
function szPipaHtml(d, h, s, kicsi){
    const t = prvTer(h.ter), on = szKesz(d, h, s);
    return `<button type="button" class="sz-pipa${on ? ' on' : ''}${kicsi ? ' kicsi' : ''}" data-szpipa="${esc(h.id)}" data-sznap="${s}" aria-pressed="${on}" aria-label="${esc(h.n)}${on ? ' – kész' : ''}"
        style="--c:${t.c};--b:${t.b}"><i>${on ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>' : szIkSvg(h.ik)}</i>${kicsi ? `<span>${esc(h.n)}</span>` : ''}${kicsi && szHeti(h) ? szHetCimke(d, h, s) : ''}</button>`;
}
function szHetCimke(d, h, s){
    const db = szHetDb(d, h, s);
    return `<em class="sz-hetdb${db >= h.het ? ' meg' : ''}">${db}/${h.het} a héten</em>`;
}
// A szokáslista kategória-szűrője ('' = mind).
let szTerSzuro = store.load('sf_sz_ter', '');
let szJavHtml = '', szPanelExtra = '';
async function renderSzokasok(){
    const host = document.getElementById('szokasokBody'); if(!host) return;
    if(ezMasNezet()){ host.innerHTML = `<div class="card pv-ures">A szokások privátak – ránézés módban nem látszanak.</div>`; return; }
    if(!host.innerHTML) host.innerHTML = sfVaz();
    const d = await prvBetolt('szokasok');
    const ma = ezMa(); szNap = szNap && szNap <= ma ? szNap : ma; szHo = szHo || ma.slice(0, 7);
    const lista = szAktiv(d), all = szNapiAllas(d, szNap);
    const legj = lista.filter(h => !szHeti(h)).reduce((m, h) => Math.max(m, szSorozat(d, h)), 0);
    const het = [6,5,4,3,2,1,0].map(i => ezPlusz(ma, -i));
    const napGomb = s => { const a = szNapiAllas(d, s), p = a.es ? a.kesz / a.es : 0, dt = ezD(s);
        return `<button type="button" class="sz-nap${s === szNap ? ' on' : ''}" data-szvalnap="${s}" aria-pressed="${s === szNap}">
            <em>${['V','H','K','Sze','Cs','P','Szo'][dt.getDay()]}</em><span class="gy" style="--p:${Math.round(p * 100)}"><b>${dt.getDate()}</b></span></button>`; };
    // Daylio-szerű sor: pipa-kör, ikon, név, sorozat 🔥, nyíl (a nyílra a részletek nyílnak)
    const sor = h => { const t = prvTer(h.ter), sr = szSorozat(d, h), es = szEsedekes(h, szNap), on = szKesz(d, h, szNap);
        return `<div class="nl-cel${es ? '' : ' szunet'}">${es ? `<button type="button" class="nl-cel-pipa${on ? ' on' : ''}" data-szpipa="${esc(h.id)}" data-sznap="${szNap}" aria-pressed="${on}" aria-label="${esc(h.n)}${on ? ' – kész' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></button>`
                : '<span class="nl-cel-pipa ures" aria-hidden="true"></span>'}
            <span class="nl-cel-ik" style="color:${t.c}">${szIkSvg(h.ik)}</span>
            <button type="button" class="nl-cel-t" data-szreszl="${esc(h.id)}"><b>${esc(h.n)}</b><span>${szHeti(h) ? `<em class="sz-hetdb${szHetDb(d, h, szNap) >= h.het ? ' meg' : ''}">${szHetDb(d, h, szNap)}/${h.het} a héten</em> ` : ''}${sr ? `${szSorSzo(h, sr)} ${sfIkon('lang', 'sz-lang')}` : `Kezdd el a sorozatod ${sfIkon('lang', 'sz-lang')}`}${es ? '' : ' · ma szünnap'}${(m => m ? ` <em class="sz-mk-cimke" style="--c:${SZ_MK_SZIN[m.t][1]}">${szMkSvg(m)}${esc(m.cim)}</em>` : '')(szMkLegjobb(d, h))}</span><i>›</i></button></div>`; };
    // havi hőtérkép: a nap színe annál erősebb, minél több esedékes szokás teljesült
    const [hy, hm] = szHo.split('-').map(Number), elso = new Date(hy, hm - 1, 1), hossz = new Date(hy, hm, 0).getDate();
    const ures = (elso.getDay() + 6) % 7;
    const cellak = Array.from({ length: ures }, () => '<span class="sz-hc ures"></span>').concat(Array.from({ length: hossz }, (_, i) => {
        const s = `${szHo}-${String(i + 1).padStart(2, '0')}`, a = szNapiAllas(d, s), p = a.es ? a.kesz / a.es : 0;
        return `<span class="sz-hc${s === ma ? ' ma' : ''}${s > ma ? ' jovo' : ''}" style="--p:${s > ma || !a.es ? 0 : Math.max(.12, p)}" title="${s}: ${a.kesz}/${a.es}">${i + 1}</span>`;
    })).join('');
    let szMkHtml = '';
    const szNaptarHtml = `${window.evTortenetGomb ? evTortenetGomb('szokas') : ''}<section class="card pv-kartya sz-naptar-k">
            <h4 class="pv-cim">${hy}. ${PRV_HO[hm - 1]}<span class="pv-lep"><button type="button" data-szho="-1" aria-label="Előző hónap">‹</button><button type="button" data-szho="1" aria-label="Következő hónap"${szHo >= ma.slice(0, 7) ? ' disabled' : ''}>›</button></span></h4>
            <div class="sz-hoterkep"><span class="f">H</span><span class="f">K</span><span class="f">Sze</span><span class="f">Cs</span><span class="f">P</span><span class="f">Szo</span><span class="f">V</span>${cellak}</div>
            <p class="pv-megj">Minél sötétebb egy nap, annál több esedékes szokásod teljesült.</p>
        </section>`;
    host.innerHTML = `
        <div class="sf-hos"><span class="c">${szNap === ma ? 'Ma' : esc(prvDatumSzo(szNap))}</span><b>${all.kesz}<small> / ${all.es}</small></b>
            <span class="s">${all.es ? (all.kesz === all.es ? '<b class="poz">Minden megvan – szép munka!</b>' : 'szokás kész') : 'erre a napra nincs esedékes szokás'}${legj ? ` · leghosszabb sorozat: <b>${legj} nap</b>` : ''}</span>
            <button type="button" class="sf-hos-gomb" data-szuj><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Új szokás</button></div>
        <div class="sz-het" role="group" aria-label="Nap kiválasztása">${het.map(napGomb).join('')}</div>
        ${lista.length ? (() => {
            // kategóriák (a célok életterületei) szerint csoportosítva; fölötte szűrő
            const terek = PRV_TER.filter(t => lista.some(h => prvTer(h.ter).k === t.k));
            if(szTerSzuro && !terek.some(t => t.k === szTerSzuro)) szTerSzuro = '';
            const szuro = terek.length > 1 ? `<div class="sz-terszuro" role="group" aria-label="Kategória">${[{ k: '', n: 'Mind' }, ...terek].map(t =>
                `<button type="button" data-szterszuro="${t.k}" class="${szTerSzuro === t.k ? 'on' : ''}" aria-pressed="${szTerSzuro === t.k}"${t.k ? ` style="--c:${t.c};--b:${t.b}"` : ''}>${t.k ? prvTerIk(t) : ''}${esc(t.n)}${t.k ? `<em>${lista.filter(h => prvTer(h.ter).k === t.k).length}</em>` : ''}</button>`).join('')}</div>` : '';
            const csop = terek.filter(t => !szTerSzuro || t.k === szTerSzuro).map(t => {
                const l = lista.filter(h => prvTer(h.ter).k === t.k), es = l.filter(h => szSzamit(d, h, szNap)), kesz = es.filter(h => szKesz(d, h, szNap)).length;
                return `<section class="card nl-celok sz-lista"><div class="sz-ter-fej" style="--c:${t.c};--b:${t.b}"><i>${prvTerIk(t)}</i><b>${esc(t.nt)}</b>${es.length ? `<em>${kesz}/${es.length}</em>` : ''}</div>${l.map(sor).join('')}</section>`;
            }).join('');
            // Mérföldkövek: szokásonként a legrangosabb jelvény, vízszintesen görgetve
            const mk = lista.map(h => [h, szMkLegjobb(d, h)]).filter(x => x[1]);
            const mkDb = lista.reduce((a, h) => a + szMkMeg(d, h).length, 0);
            const mkK = `<section class="card pv-kartya sz-mk-k"><h4 class="pv-cim">Mérföldkövek<span class="pv-szam">${mkDb}</span></h4>
                ${mk.length ? `<div class="sz-mk-gorg">${mk.map(([h, m]) => `<button type="button" class="sz-mk" data-szreszl="${esc(h.id)}" title="${esc(m.cim + ' – ' + m.szo)}">${szMkSvg(m)}<b>${esc(h.n)}</b><em>${esc(m.szo)}</em></button>`).join('')}</div>`
                    : '<p class="pv-megj sz-mk-ures">Az első jelvény 3 napos sorozatnál (heti szokásnál 2 hétnél) vagy 10 teljesítésnél jár.</p>'}</section>`;
            // kategóriánként külön doboz; széles képernyőn 2–3 egymás mellett (lásd .sz-ter-racs)
            szMkHtml = mkK;
            return `<div class="nl-cel-fej"><span>Szokásaim</span></div>${szuro}<div class="sz-ter-racs">${csop}</div>`;
        })()
            : `<section class="card pv-kartya pv-ures-k"><h4 class="pv-cim">Kezdd egy egyszerűvel</h4><p>Egy-két kis szokás többet ér, mint tíz, amit egy hét után elhagysz. Koppints egy javaslatra, vagy vegyél fel sajátot.</p></section>`}
        <div class="sz-also">${szMkHtml}${szNaptarHtml}
        ${szJavHtml = (() => {
            // Az ajánlások mindig látszanak – csak azok, amelyek még nincsenek felvéve (név szerint, ékezet nélkül).
            const van = new Set((d.lista || []).map(h => nlNorm(h.n)));
            const jav = SZ_JAVASLAT.map((x, i) => [x, i]).filter(([[n]]) => !van.has(nlNorm(n)));
            if(!jav.length) return '';
            // Kompakt: kategória-fülek, alattuk két sorban, vízszintesen görgethető javaslatok
            const terek = PRV_TER.filter(t => jav.some(([[, , ter]]) => ter === t.k));
            const akt = terek.some(t => t.k === szJavTer) ? szJavTer : (terek.find(t => t.k === szTerSzuro) || terek[0]).k;
            const l = jav.filter(([[, , ter]]) => ter === akt), t0 = prvTer(akt);
            return `<section class="card pv-kartya sz-jav-k"><h4 class="pv-cim">Ajánlások<span class="pv-szam">${jav.length}</span></h4>
                <div class="sz-javtab" role="tablist" aria-label="Ajánlások kategóriái">${terek.map(t => `<button type="button" role="tab" data-szjavter="${t.k}" aria-selected="${t.k === akt}" class="${t.k === akt ? 'on' : ''}" style="--c:${t.c};--b:${t.b}">${prvTerIk(t)}${esc(t.n)}<em>${jav.filter(([[, , ter]]) => ter === t.k).length}</em></button>`).join('')}</div>
                <div class="sz-javas" style="--c:${t0.c};--b:${t0.b}">${(() => {
                    // két sor, a szövegek hossza szerint kiegyensúlyozva; a kettő együtt görget
                    const sorok = [[], []], hossz = [0, 0];
                    for(const x of l){ const j = hossz[0] <= hossz[1] ? 0 : 1; sorok[j].push(x); hossz[j] += x[0][0].length + 6; }
                    return sorok.map(r => `<div>${r.map(([[n, ik], i]) => `<button type="button" data-szjav="${i}"><i>${szIkSvg(ik)}</i>${esc(n)}</button>`).join('')}</div>`).join('');
                })()}</div></section>`;
        })()}
        </div>`;
    // gépen a havi naptár, a mérföldkövek és az ajánlások a jobb oldali Részletek-sávba kerülnek (ha nincs kiválasztott szokás)
    szPanelExtra = szNaptarHtml + szMkHtml + szJavHtml;
    szPanelRajz(d);
    szKifer();
}
// Gépen a szokáslista és a jobb sáv addig kicsinyedik (legfeljebb 80%-ig), amíg görgetés nélkül kifér.
function szKifer(){
    for(const el of document.querySelectorAll('#szokasokBody .sz-ter-racs, #szReszlet .sz-p-attek')){
        el.style.zoom = '';
        if(!szPanelAktiv() || !el.clientHeight) continue;
        let z = 1;
        for(let i = 0; i < 6 && el.scrollHeight > el.clientHeight + 2 && z > .8; i++){ z = Math.max(.8, z * el.clientHeight / el.scrollHeight); el.style.zoom = z; }
    }
}
let szKiferT = 0;
window.addEventListener('resize', () => { clearTimeout(szKiferT); szKiferT = setTimeout(() => { const pg = document.getElementById('page-szokasok'); if(pg && !pg.hidden) szKifer(); }, 120); });
async function szModal(id, javaslat){
    const d = await prvBetolt('szokasok');
    const h = id ? d.lista.find(x => x.id === id) : null;
    const x = h ? { ...h, napok: (h.napok || []).slice() } : { n: javaslat ? javaslat[0] : '', ik: javaslat ? javaslat[1] : 'pipa', ter: javaslat ? javaslat[2] : 'eg', cel: '', napok: [] };
    let gyak = szHeti(x) ? 'het' : x.napok.length ? 'nap' : 'min'; if(!x.het || x.het >= 7) x.het = 3;
    let celok = [];
    try { celok = window.sfCelokOsszegzes ? await window.sfCelokOsszegzes() : []; } catch(e){}
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    const rajz = () => {
        ov.innerHTML = `<div class="modal pv-modal">
            <div class="modal-head"><h3>${h ? 'Szokás szerkesztése' : 'Új szokás'}</h3><button class="modal-x" data-pvx aria-label="Bezárás">&times;</button></div>
            <div class="modal-body">
                <label class="pv-mezo"><span>Mit szeretnél rendszeresen csinálni?</span><input type="text" data-f="n" value="${esc(x.n)}" placeholder="Pl. 10 oldal olvasás" maxlength="60"></label>
                <div class="pv-mezo"><span>Ikon</span><div class="pv-ikonok">${Object.entries(SZ_IK).map(([k, [cim]]) => `<button type="button" class="${x.ik === k ? 'on' : ''}" data-szik="${k}" title="${esc(cim)}" aria-label="${esc(cim)}">${szIkSvg(k)}</button>`).join('')}</div></div>
                <div class="pv-mezo"><span>Kategória <i>ugyanazok az életterületek, mint a céloknál</i></span><div class="pv-chipek sz-terchip">${PRV_TER.map(t => `<button type="button" class="${prvTer(x.ter).k === t.k ? 'on' : ''}" data-szter="${t.k}" style="--c:${t.c};--b:${t.b}">${prvTerIk(t)}${esc(t.nt)}</button>`).join('')}</div></div>
                <label class="pv-mezo"><span>Melyik célodat segíti? <i>nem kötelező</i></span><select data-f="cel"><option value="">— egyik sem —</option>${celok.map(c => `<option value="${esc(c.id)}"${x.cel === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
                <div class="pv-mezo"><span>Milyen gyakran?</span><div class="pv-chipek sz-gyak">${[['min', 'Minden nap'], ['nap', 'Adott napokon'], ['het', 'Heti X-szer']].map(([k, n]) => `<button type="button" class="${gyak === k ? 'on' : ''}" data-szgyak="${k}">${n}</button>`).join('')}</div></div>
                ${gyak === 'nap' ? `<div class="pv-mezo"><span>Mely napokon?</span><div class="pv-chipek napok">${['H','K','Sze','Cs','P','Szo','V'].map((n, i) => `<button type="button" class="${x.napok.includes(i) ? 'on' : ''}" data-sznapi="${i}">${n}</button>`).join('')}</div></div>` : ''}
                ${gyak === 'het' ? `<div class="pv-mezo"><span>Hányszor egy héten? <i>a hét bármelyik napján pipálhatod, a hét hétfőtől vasárnapig tart</i></span>
                    <div class="sz-het-lep"><button type="button" data-szhet="-1" aria-label="Kevesebb"${x.het <= 1 ? ' disabled' : ''}>−</button><b>${x.het}×</b><span>hetente</span><button type="button" data-szhet="1" aria-label="Több"${x.het >= 6 ? ' disabled' : ''}>+</button></div></div>` : ''}
                ${h ? `<p class="pv-megj">${szSorSzo(h, szSorozat(d, h))} · ${szHeti(h) ? 'az elmúlt 4 hétben' : 'az elmúlt 30 napban'} ${szArany(d, h) ?? '—'}%</p>` : ''}
            </div>
            <div class="modal-foot">
                ${h ? '<button class="btn pv-torol" data-sztorol>Törlés</button>' : ''}
                <button class="pv-ment" data-szment>${h ? 'Mentés' : 'Hozzáadás'}</button>
            </div></div>`;
    };
    rajz();
    document.body.appendChild(ov);
    const zar = () => ov.remove();
    ov.addEventListener('input', e => { if(e.target.dataset.f) x[e.target.dataset.f] = e.target.value; });
    ov.addEventListener('change', e => {
        if(!e.target.dataset.f) return;
        x[e.target.dataset.f] = e.target.value;
        // célt választva a kategória a cél életterülete lesz (utána is átállítható)
        if(e.target.dataset.f === 'cel'){ const c = celok.find(c => c.id === x.cel); if(c && c.ter && c.ter !== x.ter){ x.ter = c.ter; rajz(); } }
    });
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-pvx]')) return zar();
        const ik = e.target.closest('[data-szik]'); if(ik){ x.ik = ik.dataset.szik; rajz(); return; }
        const t = e.target.closest('[data-szter]'); if(t){ x.ter = t.dataset.szter; rajz(); return; }
        const gy = e.target.closest('[data-szgyak]'); if(gy){ gyak = gy.dataset.szgyak; rajz(); return; }
        const hl = e.target.closest('[data-szhet]'); if(hl){ x.het = Math.max(1, Math.min(6, x.het + +hl.dataset.szhet)); rajz(); return; }
        const n = e.target.closest('[data-sznapi]'); if(n){ const i = +n.dataset.sznapi, j = x.napok.indexOf(i); if(j >= 0) x.napok.splice(j, 1); else x.napok.push(i); x.napok.sort(); rajz(); return; }
        if(e.target.closest('[data-sztorol]')){
            if(!confirm(`Törlöd a(z) „${h.n}” szokást? A korábbi pipák is eltűnnek belőle.`)) return;
            d.lista = d.lista.filter(y => y.id !== h.id);
            for(const s in d.napok){ d.napok[s] = d.napok[s].filter(y => y !== h.id); if(!d.napok[s].length) delete d.napok[s]; }
            prvMent('szokasok'); zar(); prvFrissit(); return;
        }
        if(e.target.closest('[data-szment]')){
            if(!String(x.n || '').trim()){ ov.querySelector('[data-f="n"]').focus(); return; }
            const uj = { id: h ? h.id : prvUjId(), n: x.n.trim(), ik: x.ik, ter: x.ter, cel: x.cel || '', napok: gyak === 'nap' && x.napok.length < 7 ? x.napok : [], uj: h ? h.uj : ezMa(), ...(gyak === 'het' ? { het: x.het } : {}) };
            if(h){ Object.assign(h, uj); if(gyak !== 'het') delete h.het; } else d.lista.push(uj);
            prvMent('szokasok'); zar(); prvFrissit();
        }
    });
    if(!h) setTimeout(() => { const i = ov.querySelector('[data-f="n"]'); if(i && pzFinom()) i.focus(); }, 30);
}
window.sfShowSzokasok = function(){ szNap = ezMa(); szHo = ezMa().slice(0, 7); renderSzokasok(); };

// ===================== ESEMÉNYEK =====================
// A privat/{uid}_emberek dokumentum "esem" tömbje. Esemény:
// { id, n, t, h, nap, ev?, ism (évente-e), ido? 'HH:MM', ki? (kihez kötődik), elore (nap), megj }
// A régi, emberenkénti lista ({ n, esem:[…] }) első betöltéskor eseményekké alakul.
const EM_TIP = {
    szul:   ['Születésnap', '#db2777', 'M4 21h16M6 21v-8h12v8M6 16.5c2 1.2 4 1.2 6 0s4-1.2 6 0M12 13V9.5M12 6.5v.01'],
    nevnap: ['Névnap',      '#7c3aed', 'M20 12 12 20 4 12V4h8zM8 8h.01'],
    evf:    ['Évforduló',   '#e11d48', 'M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10z'],
    unnep:  ['Ünnep',       '#16a34a', 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9z'],
    prog:   ['Program',     '#2563eb', 'M3 5h18v16H3zM3 9h18M8 3v4M16 3v4'],
    egyeb:  ['Egyéb',       '#64748b', 'M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.1 2.1M15.6 15.6l2.1 2.1M6.3 17.7l2.1-2.1M15.6 8.4l2.1-2.1'],
};
const EM_EVENTE = new Set(['szul', 'nevnap', 'evf', 'unnep']);     // ezek alapból évente ismétlődnek
const EM_ELORE = [[0, 'Aznap'], [1, '1 nappal'], [3, '3 nappal'], [7, '1 héttel'], [14, '2 héttel'], [30, '1 hónappal']];
const emTip = t => EM_TIP[t] || EM_TIP.egyeb;
const emIk = (t, cls) => `<span class="em-ik${cls ? ' ' + cls : ''}" style="--c:${emTip(t)[1]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${emTip(t)[2]}"/></svg></span>`;
function emAtalakit(lista){
    const ki = [];
    for(const e of lista || []) (e.esem || []).forEach(ev => {
        if(!ev.h || !ev.nap) return;
        const t = EM_TIP[ev.t] ? ev.t : 'egyeb', nev = String(e.n || '').trim();
        const n = t === 'szul' ? `${nev} születésnapja` : t === 'nevnap' ? `${nev} névnapja`
            : ev.nev ? ev.nev + (nev ? ` – ${nev}` : '') : `${nev} – ${emTip(t)[0].toLowerCase()}`;
        ki.push({ id: prvUjId() + ki.length, n, t, h: ev.h, nap: ev.nap, ...(ev.ev ? { ev: ev.ev } : {}), ism: true,
            ...(nev ? { ki: nev } : {}), elore: e.elore ?? 7, megj: e.megj || '' });
    });
    return ki;
}
function emEsemenyek(d){
    if(!Array.isArray(d.esem)){ d.esem = emAtalakit(d.lista); if(d.esem.length) prvMent('emberek'); }
    return d.esem;
}
// A következő előfordulás (évente ismétlődőnél a mai naptól; egyszerinél maga a
// dátum, ami múltbeli is lehet – akkor a nap negatív).
function emKov(ev){
    const ma = ezD(ezMa()), y = ma.getFullYear();
    const nap0 = (yy) => new Date(yy, ev.h - 1, Math.min(ev.nap, new Date(yy, ev.h, 0).getDate()));
    let d;
    if(ev.ism === false) d = nap0(ev.ev || y);
    else { d = nap0(y); if(d < ma) d = nap0(y + 1); }
    const nap = Math.round((d - ma) / 86400000);
    const hanyadik = ev.ism !== false && ev.ev ? d.getFullYear() - ev.ev : null;
    return { d, s: ezS(d), nap, hanyadik };
}
const emNapSzo = n => n === 0 ? 'ma!' : n === 1 ? 'holnap' : n < 0 ? `${-n} napja` : `${n} nap`;
const emAl = (ev, k) => ev.t === 'szul' && k.hanyadik > 0 ? `${k.hanyadik} éves lesz` : ev.t === 'evf' && k.hanyadik > 0 ? `${k.hanyadik}. évforduló` : '';
const emDatSzo = (ev, k) => `${prvDatumSzo(k.s)}${k.nap >= 0 && k.nap < 7 ? ' ' + PRV_NAP[k.d.getDay()] : ''}${ev.ido ? ', ' + ev.ido : ''}`;
const emReszl = (ev, k) => [emTip(ev.t)[0], emDatSzo(ev, k), emAl(ev, k), ev.ki && !ev.n.includes(ev.ki) ? ev.ki : ''].filter(Boolean).join(' · ');
function emOsszes(d){
    return emEsemenyek(d).filter(ev => ev.h && ev.nap).map(ev => ({ ev, k: emKov(ev) }));
}
const emKozelgo = d => emOsszes(d).filter(x => x.k.nap >= 0).sort((a, b) => a.k.nap - b.k.nap || String(a.ev.ido || '').localeCompare(String(b.ev.ido || '')));
let emSzuro = 'mind';
async function renderEmberek(){
    const host = document.getElementById('emberekBody'); if(!host) return;
    if(ezMasNezet()){ host.innerHTML = `<div class="card pv-ures">Ez a lista privát – ránézés módban nem látszik.</div>`; return; }
    if(!host.innerHTML) host.innerHTML = sfVaz();
    const d = await prvBetolt('emberek');
    const osszes = emOsszes(d), kov = emKozelgo(d)[0];
    const tipusok = Object.keys(EM_TIP).filter(t => osszes.some(x => x.ev.t === t));
    if(emSzuro !== 'mind' && !tipusok.includes(emSzuro)) emSzuro = 'mind';
    const lat = osszes.filter(x => emSzuro === 'mind' || x.ev.t === emSzuro);
    const jovo = lat.filter(x => x.k.nap >= 0).sort((a, b) => a.k.nap - b.k.nap || String(a.ev.ido || '').localeCompare(String(b.ev.ido || '')));
    const mult = lat.filter(x => x.k.nap < 0).sort((a, b) => b.k.nap - a.k.nap).slice(0, 10);
    const sor = x => `<button type="button" class="em-sor" data-emszerk="${esc(x.ev.id)}">${emIk(x.ev.t)}
        <span class="em-t"><b>${esc(x.ev.n)}</b><span>${esc(emReszl(x.ev, x.k))}</span></span>
        <span class="em-nap${x.k.nap >= 0 && x.k.nap <= (x.ev.elore ?? 7) ? ' kozel' : ''}">${emNapSzo(x.k.nap)}</span></button>`;
    // Hónapok szerint csoportosítva (a következő előfordulás hónapja).
    const ev0 = ezD(ezMa()).getFullYear(), csop = [];
    for(const x of jovo){
        const c = PRV_HO[x.k.d.getMonth()] + (x.k.d.getFullYear() !== ev0 ? ' ' + x.k.d.getFullYear() : '');
        const cim = x.k.nap <= 6 ? 'A következő 7 napban' : c.charAt(0).toUpperCase() + c.slice(1);
        if(!csop.length || csop[csop.length - 1][0] !== cim) csop.push([cim, []]);
        csop[csop.length - 1][1].push(x);
    }
    host.innerHTML = `
        <div class="sf-hos">${kov ? `<span class="c">${esc(emTip(kov.ev.t)[0])}${kov.ev.ki ? ' · ' + esc(kov.ev.ki) : ''}</span><b>${kov.k.nap === 0 ? 'Ma!' : kov.k.nap === 1 ? 'Holnap' : `${kov.k.nap}<small> nap</small>`}</b>
            <span class="s">${esc(kov.ev.n)} · ${esc(emDatSzo(kov.ev, kov.k))}${emAl(kov.ev, kov.k) ? ' · ' + esc(emAl(kov.ev, kov.k)) : ''}</span>`
            : `<span class="c">Események</span><b>${osszes.length}</b><span class="s">születésnapok, évfordulók, programok – időben szólok</span>`}
            <span class="sf-hos-gombok"><button type="button" class="sf-hos-gomb" data-emuj><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Új esemény</button>
            ${osszes.length ? '<button type="button" class="sf-hos-gomb" data-emics title="A közelgő események a telefon naptárába, emlékeztetővel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v16H3zM3 9h18M8 3v4M16 3v4"/></svg>Naptárba</button>' : ''}</span></div>
        ${tipusok.length > 1 ? `<div class="pv-chipek em-szuro"><button type="button" class="${emSzuro === 'mind' ? 'on' : ''}" data-emszuro="mind">Mind</button>${tipusok.map(t => `<button type="button" class="${emSzuro === t ? 'on' : ''}" style="--c:${emTip(t)[1]}" data-emszuro="${t}">${emTip(t)[0]}</button>`).join('')}</div>` : ''}
        ${csop.map(([cim, l]) => `<section class="card pv-kartya"><h4 class="pv-cim">${esc(cim)}</h4>${l.map(sor).join('')}</section>`).join('')}
        ${mult.length ? `<section class="card pv-kartya em-mult"><h4 class="pv-cim">Elmúlt</h4>${mult.map(sor).join('')}</section>` : ''}
        ${!osszes.length ? `<section class="card pv-kartya pv-ures-k"><h4 class="pv-cim">Mit ne felejts el?</h4><p>Vedd fel a születésnapokat, névnapokat, évfordulókat, de az egyszeri programokat is (koncert, utazás, esküvő). A Ma oldalon időben szólok, és egy gombbal a telefon naptárába is bekerülnek, emlékeztetővel.</p></section>` : ''}`;
    emRpRajz(d);
}
async function emModal(id, elotolt){
    const d = await prvBetolt('emberek');
    const lista = emEsemenyek(d);
    const e = id ? lista.find(x => x.id === id) : null;
    const maD = ezD(ezMa());
    const x = e ? JSON.parse(JSON.stringify(e)) : { n: '', t: 'szul', h: maD.getMonth() + 1, nap: maD.getDate(), ism: true, elore: 7, megj: '', ...(elotolt || {}) };
    let ismKezi = !!e;                     // a felhasználó maga állította-e az ismétlődést
    let evIsmeretlen = !!e && x.ism !== false && !x.ev && (x.t === 'szul' || x.t === 'evf');
    const kiLista = [...new Set(lista.map(y => y.ki).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'hu'));
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    const datumErtek = () => `${x.ev || maD.getFullYear()}-${String(x.h).padStart(2, '0')}-${String(x.nap).padStart(2, '0')}`;
    const rajz = () => {
        const evKell = x.t === 'szul' || x.t === 'evf';
        const pl = { szul:'Pl. Anya születésnapja', nevnap:'Pl. Péter névnapja', evf:'Pl. Házassági évforduló', unnep:'Pl. Karácsony', prog:'Pl. Koncert, utazás, esküvő', egyeb:'Megnevezés' }[x.t];
        ov.innerHTML = `<div class="modal pv-modal em-modal">
            <div class="modal-head"><h3>${e ? 'Esemény szerkesztése' : 'Új esemény'}</h3><button class="modal-x" data-pvx aria-label="Bezárás">&times;</button></div>
            <div class="modal-body">
                <div class="em-tipok">${Object.entries(EM_TIP).map(([k, [nev]]) => `<button type="button" class="em-tipg${x.t === k ? ' on' : ''}" data-emtip="${k}" style="--c:${emTip(k)[1]}">${emIk(k)}<span>${nev}</span></button>`).join('')}</div>
                <label class="pv-mezo"><span>Megnevezés</span><input type="text" data-f="n" value="${esc(x.n)}" placeholder="${pl}" maxlength="80"></label>
                <div class="em-2">
                    <label class="pv-mezo"><span>Dátum</span><input type="date" data-emdat value="${datumErtek()}"></label>
                    <label class="pv-mezo"><span>Időpont <i>nem kötelező</i></span><input type="time" data-f="ido" value="${esc(x.ido || '')}"></label>
                </div>
                ${evKell && x.ism !== false ? `<label class="em-pipa"><input type="checkbox" data-emevism${evIsmeretlen ? ' checked' : ''}><span>Az évszámot nem tudom ${x.t === 'szul' ? '(nem írom ki, hány éves lesz)' : '(nem írom ki, hányadik)'}</span></label>` : ''}
                <div class="pv-mezo"><span>Ismétlődés</span><div class="pv-chipek"><button type="button" class="${x.ism !== false ? 'on' : ''}" data-emism="1">Minden évben</button><button type="button" class="${x.ism === false ? 'on' : ''}" data-emism="0">Egyszeri</button></div></div>
                <label class="pv-mezo"><span>Kihez kötődik? <i>nem kötelező</i></span><input type="text" data-f="ki" value="${esc(x.ki || '')}" placeholder="Pl. Anya, Kata és Peti" maxlength="60" list="emKiLista"><datalist id="emKiLista">${kiLista.map(k => `<option value="${esc(k)}">`).join('')}</datalist></label>
                <div class="pv-mezo"><span>Mikor szóljak?</span><div class="pv-chipek">${EM_ELORE.map(([n, c]) => `<button type="button" class="${+x.elore === n ? 'on' : ''}" data-emelore="${n}">${c}${n ? ' előtte' : ''}</button>`).join('')}</div></div>
                <label class="pv-mezo"><span>Megjegyzés <i>pl. ajándékötlet, helyszín</i></span><textarea data-f="megj" rows="3" maxlength="600">${esc(x.megj || '')}</textarea></label>
                <div class="pz-hiba" data-emhiba></div>
            </div>
            <div class="modal-foot">
                ${e ? '<button class="btn pv-torol" data-emtorol>Törlés</button><button class="btn" data-emics1>Naptárba</button>' : ''}
                <button class="pv-ment" data-emment>${e ? 'Mentés' : 'Hozzáadás'}</button>
            </div></div>`;
    };
    rajz();
    document.body.appendChild(ov);
    const zar = () => ov.remove();
    const olvas = () => {
        ov.querySelectorAll('[data-f]').forEach(i => x[i.dataset.f] = i.value);
        const dv = (ov.querySelector('[data-emdat]') || {}).value;
        if(dv){ const [y, m, n] = dv.split('-').map(Number); x.h = m; x.nap = n; x.ev = y; }
        const evi = ov.querySelector('[data-emevism]'); if(evi) evIsmeretlen = evi.checked;
    };
    ov.addEventListener('click', ev => {
        if(ev.target === ov || ev.target.closest('[data-pvx]')) return zar();
        const t = ev.target.closest('[data-emtip]');
        if(t){ olvas(); x.t = t.dataset.emtip; if(!ismKezi) x.ism = EM_EVENTE.has(x.t); rajz(); return; }
        const is = ev.target.closest('[data-emism]'); if(is){ olvas(); x.ism = is.dataset.emism === '1'; ismKezi = true; rajz(); return; }
        const el = ev.target.closest('[data-emelore]'); if(el){ olvas(); x.elore = +el.dataset.emelore; rajz(); return; }
        if(ev.target.closest('[data-emtorol]')){
            if(!confirm(`Törlöd: ${e.n}?`)) return;
            d.esem = lista.filter(y => y.id !== e.id); prvMent('emberek'); zar(); prvFrissit(); return;
        }
        const kesz = () => {
            olvas();
            const tip = emTip(x.t)[0];
            const n = String(x.n || '').trim() || (x.ki ? `${x.ki.trim()} – ${tip.toLowerCase()}` : tip);
            const evKell = x.t === 'szul' || x.t === 'evf';
            const evTart = x.ism === false || (evKell && !evIsmeretlen);
            return { id: e ? e.id : prvUjId(), n, t: x.t, h: x.h, nap: x.nap, ...(evTart && x.ev ? { ev: x.ev } : {}), ism: x.ism !== false,
                ...(x.ido ? { ido: x.ido } : {}), ...(String(x.ki || '').trim() ? { ki: x.ki.trim() } : {}), elore: +x.elore || 0, megj: String(x.megj || '').trim() };
        };
        if(ev.target.closest('[data-emics1]')){ emIcs([kesz()], e.n); return; }
        if(ev.target.closest('[data-emment]')){
            const uj = kesz();
            if(!uj.h || !uj.nap){ ov.querySelector('[data-emhiba]').textContent = 'Add meg a dátumot.'; return; }
            if(e) Object.assign(e, uj); else lista.push(uj);
            for(const k of ['ev', 'ido', 'ki']) if(e && !(k in uj)) delete e[k];
            prvMent('emberek'); zar(); prvFrissit();
        }
    });
    if(!e) setTimeout(() => { const i = ov.querySelector('[data-f="n"]'); if(i && pzFinom()) i.focus(); }, 30);
}
// .ics: évente ismétlődő vagy egyszeri esemény, a beállított nappal előtte és
// aznap reggel emlékeztetővel. A telefon naptára egy koppintással felveszi.
function emIcs(esemenyek, nev){
    const tiszt = s => String(s || '').replace(/[\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const most = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const p2 = n => String(n).padStart(2, '0');
    const sorok = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sikerfuzet//Esemenyek//HU', 'CALSCALE:GREGORIAN'];
    for(const ev of esemenyek){
        if(!ev.h || !ev.nap) continue;
        const k = emKov(ev);
        if(ev.ism === false && k.nap < 0) continue;              // elmúlt egyszeri esemény nem kell
        const datum = `${ev.ism === false ? k.d.getFullYear() : (ev.ev || k.d.getFullYear())}${p2(ev.h)}${p2(ev.nap)}`;
        const cim = ev.n + (ev.ki && !ev.n.includes(ev.ki) ? ` (${ev.ki})` : '');
        let kezd, veg = [];
        if(ev.ido){ const [hh, mm] = ev.ido.split(':').map(Number); kezd = `DTSTART:${datum}T${p2(hh)}${p2(mm)}00`;
            veg = [`DTEND:${datum}T${p2((hh + 1) % 24)}${p2(mm)}00`]; }
        else kezd = `DTSTART;VALUE=DATE:${datum}`;
        sorok.push('BEGIN:VEVENT', `UID:${ev.id}@sikerfuzet`, `DTSTAMP:${most}`, kezd, ...veg, ...(ev.ism === false ? [] : ['RRULE:FREQ=YEARLY']),
            `SUMMARY:${tiszt(cim)}`, ...(ev.megj ? [`DESCRIPTION:${tiszt(ev.megj)}`] : []));
        if(ev.elore > 0) sorok.push('BEGIN:VALARM', `TRIGGER:-P${ev.elore}D`, 'ACTION:DISPLAY', `DESCRIPTION:${tiszt(cim + ' – ' + ev.elore + ' nap múlva')}`, 'END:VALARM');
        sorok.push('BEGIN:VALARM', ev.ido ? 'TRIGGER:-PT30M' : 'TRIGGER:PT9H', 'ACTION:DISPLAY', `DESCRIPTION:${tiszt('Ma: ' + cim)}`, 'END:VALARM', 'END:VEVENT');
    }
    sorok.push('END:VCALENDAR');
    const blob = new Blob([sorok.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = (nev ? nev.replace(/[^\wÀ-ž]+/g, '-') : 'esemenyek') + '.ics';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
window.sfShowEmberek = function(){ renderEmberek(); };
// ===================== OLVASÁS =====================
// privat/{uid}_konyvek: { lista: [könyv], cel: { '2026': 20 } }
// Könyv: { id, c (cím), szerzo, st: 'olvas'|'kov'|'kesz'|'felb', oldal, most, kezd, vege, ert (1–5),
//          naplo: { '2026-10-01': aznap olvasott oldalak }, kiemel: [{ id, t, o }], jg (jegyzet-azonosító) }
const KV_ALL = { olvas: 'Olvasom', kov: 'Következő', kesz: 'Elolvastam', felb: 'Félbehagytam' };
const KV_SZIN = ['#7c3aed', '#db2777', '#2563eb', '#0d9488', '#ea580c', '#4f46e5', '#b45309', '#15803d'];
const kvSzin = k => KV_SZIN[[...String(k.c || k.id)].reduce((a, c) => a + c.charCodeAt(0), 0) % KV_SZIN.length];
const kvBorito = (k, cls) => `<span class="kv-bor${cls ? ' ' + cls : ''}" style="--c:${kvSzin(k)}" aria-hidden="true"><b>${esc(String(k.c || '?').slice(0, 28))}</b></span>`;
const kvPct = k => k.oldal ? Math.min(100, Math.round((k.most || 0) / k.oldal * 100)) : 0;
const kvCsillag = n => n ? '★'.repeat(n) + '☆'.repeat(5 - n) : '';
const kvLista = d => d.lista || (d.lista = []);
function kvOldalak(d, tol, ig){
    let n = 0;
    for(const k of kvLista(d)) for(const [s, o] of Object.entries(k.naplo || {})) if(s >= tol && s <= ig) n += o || 0;
    return n;
}
// Várható befejezés: az elmúlt 14 nap átlagtempójával.
function kvVarhato(k){
    if(!k.oldal || !(k.most < k.oldal)) return '';
    const ma = ezMa(), tol = ezPlusz(ma, -13);
    const o = Object.entries(k.naplo || {}).filter(([s]) => s >= tol).reduce((a, [, v]) => a + (v || 0), 0);
    if(!o) return '';
    const nap = Math.ceil((k.oldal - k.most) / (o / 14));
    return nap <= 1 ? 'holnapra kész lehet' : `~${nap} nap múlva kész (${prvDatumSzo(ezPlusz(ma, nap))})`;
}
function kvOldalRogzit(d, k, uj){
    uj = Math.max(0, Math.round(uj)); if(k.oldal) uj = Math.min(uj, k.oldal);
    const ma = ezMa(), kul = uj - (k.most || 0);
    if(kul > 0){ k.naplo = k.naplo || {}; k.naplo[ma] = (k.naplo[ma] || 0) + kul; }
    k.most = uj;
    if(k.st !== 'olvas'){ k.st = 'olvas'; if(!k.kezd) k.kezd = ma; }
    if(k.oldal && uj >= k.oldal && confirm(`Gratulálok! Befejezted: ${k.c}. Elolvasottnak jelölöd?`)){ k.st = 'kesz'; k.vege = ma; }
    prvMent('konyvek');
}
const kvGyorsHtml = k => `<label class="kv-gyors" title="Hányadik oldalnál tartasz?"><input type="number" inputmode="numeric" min="0"${k.oldal ? ` max="${k.oldal}"` : ''} placeholder="${k.most || 0}" data-kvoldi="${esc(k.id)}" aria-label="Jelenlegi oldal"><button type="button" class="pv-kapsz" data-kvold="${esc(k.id)}">Oldal mentése</button></label>`;
const kvOlvasKartya = k => `<div class="kv-olvas">${kvBorito(k)}
    <div class="kv-o-k"><button type="button" class="kv-cim" data-kvszerk="${esc(k.id)}"><b>${esc(k.c)}</b><span>${esc(k.szerzo || '')}</span></button>
        ${k.oldal ? `<span class="ma-csik"><i style="width:${kvPct(k)}%"></i></span><span class="kv-hal">${k.most || 0} / ${k.oldal} oldal · ${kvPct(k)}%${kvVarhato(k) ? ' · ' + esc(kvVarhato(k)) : ''}</span>`
            : `<span class="kv-hal">${k.most || 0}. oldal${k.oldal ? '' : ' · add meg az oldalszámot a haladáshoz'}</span>`}
        ${kvGyorsHtml(k)}</div></div>`;
async function renderKonyvek(){
    const host = document.getElementById('konyvekBody'); if(!host) return;
    if(ezMasNezet()){ host.innerHTML = `<div class="card pv-ures">Ez a lista privát – ránézés módban nem látszik.</div>`; return; }
    if(!host.innerHTML) host.innerHTML = sfVaz();
    const d = await prvBetolt('konyvek');
    const l = kvLista(d), ma = ezMa(), ev = ma.slice(0, 4);
    const olvas = l.filter(k => k.st === 'olvas'), kov = l.filter(k => k.st === 'kov');
    const kesz = l.filter(k => k.st === 'kesz').sort((a, b) => String(b.vege || '').localeCompare(String(a.vege || '')));
    const ideiKesz = kesz.filter(k => String(k.vege || '').startsWith(ev)), regi = kesz.filter(k => !String(k.vege || '').startsWith(ev));
    const felb = l.filter(k => k.st === 'felb');
    const cel = +((d.cel || {})[ev]) || 0;
    const hoOldal = kvOldalak(d, ma.slice(0, 7) + '-01', ma), hetOldal = kvOldalak(d, ezHetfo(ma), ma);
    // Éves cél: hol kellene most tartani (arányosan az évből eltelt idővel)?
    const evPct = (ezD(ma) - new Date(+ev, 0, 1)) / (new Date(+ev + 1, 0, 1) - new Date(+ev, 0, 1));
    const kellene = cel ? Math.floor(cel * evPct) : 0;
    const sor = k => `<button type="button" class="kv-sor" data-kvszerk="${esc(k.id)}">${kvBorito(k, 'kicsi')}
        <span class="t"><b>${esc(k.c)}</b><span>${esc([k.szerzo, k.st === 'kesz' && k.vege ? prvDatumSzo(k.vege) : '', k.oldal ? k.oldal + ' oldal' : '', k.st === 'felb' && k.oldal ? kvPct(k) + '%-nál' : ''].filter(Boolean).join(' · '))}</span></span>
        ${k.st === 'kesz' && k.ert ? `<span class="kv-csillag" aria-label="${k.ert} csillag">${kvCsillag(k.ert)}</span>` : ''}
        ${k.st === 'kov' ? `<span class="pv-kapsz kv-kezd" data-kvkezd="${esc(k.id)}" role="button">Kezdem</span>` : ''}</button>`;
    host.innerHTML = `
        <div class="sf-hos">${cel ? `<span class="c">Olvasási cél · ${ev}</span><b>${ideiKesz.length}<small> / ${cel} könyv</small></b>
            <span class="s">${ideiKesz.length >= cel ? 'Megvan az idei cél!' : ideiKesz.length >= kellene ? 'Jól állsz – tartod a tempót' : `${kellene - ideiKesz.length} könyvvel le vagy maradva a tervhez képest`} · ${hetOldal} oldal a héten · ${hoOldal} a hónapban</span>`
            : `<span class="c">Olvasás · ${ev}</span><b>${ideiKesz.length}<small> könyv</small></b><span class="s">${hetOldal} oldal a héten · ${hoOldal} a hónapban</span>`}
            <span class="sf-hos-gombok"><button type="button" class="sf-hos-gomb" data-kvuj><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Új könyv</button>
                <button type="button" class="sf-hos-gomb" data-kvimport><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>Notion-import</button>
                <button type="button" class="sf-hos-gomb" data-kvcel><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0"/></svg>${cel ? 'Éves cél: ' + cel : 'Éves cél'}</button></span></div>
        ${window.evTortenetGomb ? evTortenetGomb('olvas') : ''}
        ${cel ? `<div class="kv-cel-sav" role="img" aria-label="${ideiKesz.length} / ${cel} könyv">${Array.from({ length: Math.min(cel, 60) }, (_, i) => `<i class="${i < ideiKesz.length ? 'kesz' : i < kellene ? 'kell' : ''}"></i>`).join('')}</div>` : ''}
        ${olvas.length ? `<section class="card pv-kartya"><h4 class="pv-cim">Most olvasom</h4>${olvas.map(kvOlvasKartya).join('')}</section>` : ''}
        ${kov.length ? `<section class="card pv-kartya"><h4 class="pv-cim">Következő</h4>${kov.map(sor).join('')}</section>` : ''}
        ${ideiKesz.length ? `<section class="card pv-kartya"><h4 class="pv-cim">Elolvasva ${ev}-ben<span class="pv-szam">${ideiKesz.length}</span></h4>${ideiKesz.map(sor).join('')}</section>` : ''}
        ${felb.length ? `<section class="card pv-kartya kv-halv"><h4 class="pv-cim">Félbehagyott</h4>${felb.map(sor).join('')}</section>` : ''}
        ${regi.length ? `<section class="card pv-kartya kv-halv"><h4 class="pv-cim">Korábban elolvasott<span class="pv-szam">${regi.length}</span></h4>${regi.map(sor).join('')}</section>` : ''}
        ${!l.length ? `<section class="card pv-kartya pv-ures-k"><h4 class="pv-cim">Mit olvasol most?</h4><p>Vedd fel a könyvet, amit épp olvasol, és azokat, amiket szeretnél elolvasni. Az oldalszámból látod, hol tartasz és mikorra végzel, a kiemelt gondolatok pedig a Jegyzetek közé is bekerülnek. Az éves céllal azt is látod, tartod-e a tempót.</p></section>` : ''}`;
    kvRpRajz(d);
}
async function kvModal(id){
    const d = await prvBetolt('konyvek');
    const l = kvLista(d), e = id ? l.find(x => x.id === id) : null;
    const x = e ? JSON.parse(JSON.stringify(e)) : { c: '', szerzo: '', st: 'olvas', oldal: 0, most: 0, kiemel: [] };
    if(!Array.isArray(x.kiemel)) x.kiemel = [];
    let jegyzetbe = true;
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    const rajz = () => {
        ov.innerHTML = `<div class="modal pv-modal kv-modal">
            <div class="modal-head"><h3>${e ? 'Könyv' : 'Új könyv'}</h3><button class="modal-x" data-pvx aria-label="Bezárás">&times;</button></div>
            <div class="modal-body">
                <label class="pv-mezo"><span>Cím</span><input type="text" data-f="c" value="${esc(x.c)}" placeholder="Pl. Atomic Habits" maxlength="120"></label>
                <label class="pv-mezo"><span>Szerző <i>nem kötelező</i></span><input type="text" data-f="szerzo" value="${esc(x.szerzo || '')}" maxlength="80"></label>
                <div class="pv-mezo"><span>Állapot</span><div class="pv-chipek">${Object.entries(KV_ALL).map(([k, n]) => `<button type="button" class="${x.st === k ? 'on' : ''}" data-kvst="${k}">${n}</button>`).join('')}</div></div>
                <div class="em-2">
                    <label class="pv-mezo"><span>Oldalszám</span><input type="number" inputmode="numeric" min="0" data-f="oldal" value="${x.oldal || ''}" placeholder="pl. 320"></label>
                    ${x.st === 'olvas' || x.st === 'felb' ? `<label class="pv-mezo"><span>Hol tartasz?</span><input type="number" inputmode="numeric" min="0" data-f="most" value="${x.most || ''}" placeholder="oldal"></label>` : '<span></span>'}
                </div>
                ${x.st !== 'kov' ? `<div class="em-2">
                    <label class="pv-mezo"><span>Elkezdtem</span><input type="date" data-f="kezd" value="${esc(x.kezd || '')}"></label>
                    ${x.st === 'kesz' ? `<label class="pv-mezo"><span>Befejeztem</span><input type="date" data-f="vege" value="${esc(x.vege || ezMa())}"></label>` : '<span></span>'}</div>` : ''}
                ${x.st === 'kesz' ? `<div class="pv-mezo"><span>Értékelés</span><div class="kv-ert">${[1,2,3,4,5].map(n => `<button type="button" class="${(x.ert || 0) >= n ? 'on' : ''}" data-kvert="${n}" aria-label="${n} csillag">★</button>`).join('')}</div></div>` : ''}
                <div class="pv-mezo"><span>Kiemelt gondolatok${x.kiemel.length ? ` · ${x.kiemel.length}` : ''}</span>
                    <div class="kv-kiemel">${x.kiemel.map((q, i) => `<div class="kv-q"><p>${esc(q.t)}</p>${q.o ? `<em>${q.o}. oldal</em>` : ''}<button type="button" class="em-es-x" data-kvqdel="${i}" aria-label="Törlés">×</button></div>`).join('')}</div>
                    <textarea data-kvq rows="3" maxlength="1000" placeholder="Egy mondat, ami megfogott…"></textarea>
                    <div class="kv-q-add"><input type="number" inputmode="numeric" min="0" data-kvqo placeholder="oldal" aria-label="Oldal">
                        <label class="em-pipa"><input type="checkbox" data-kvjg${jegyzetbe ? ' checked' : ''}><span>Jegyzetbe is</span></label>
                        <button type="button" class="btn" data-kvqadd>+ Gondolat</button></div>
                    ${e && e.jg ? `<button type="button" class="pv-link" data-kvjgnyit>A könyv jegyzetének megnyitása ›</button>` : ''}
                </div>
                <div class="pz-hiba" data-kvhiba></div>
            </div>
            <div class="modal-foot">
                ${e ? '<button class="btn pv-torol" data-kvtorol>Törlés</button>' : ''}
                <button class="pv-ment" data-kvment>${e ? 'Mentés' : 'Hozzáadás'}</button>
            </div></div>`;
    };
    rajz();
    document.body.appendChild(ov);
    const zar = () => ov.remove();
    const olvas = () => {
        ov.querySelectorAll('[data-f]').forEach(i => { x[i.dataset.f] = i.type === 'number' ? (parseInt(i.value, 10) || 0) : i.value.trim(); });
        const j = ov.querySelector('[data-kvjg]'); if(j) jegyzetbe = j.checked;
    };
    const jegyzetSzinkron = k => {
        if(typeof window.sfKonyvJegyzet !== 'function') return;
        window.sfKonyvJegyzet(k).then(jid => { if(jid && k.jg !== jid){ k.jg = jid; prvMent('konyvek'); } })
            .catch(err => pzHibaJelzes('A gondolat a Jegyzetekbe nem került át', err));
    };
    ov.addEventListener('click', ev => {
        if(ev.target === ov || ev.target.closest('[data-pvx]')) return zar();
        const st = ev.target.closest('[data-kvst]');
        if(st){ olvas(); x.st = st.dataset.kvst; if(x.st === 'olvas' && !x.kezd) x.kezd = ezMa(); if(x.st === 'kesz'){ if(!x.vege) x.vege = ezMa(); if(x.oldal) x.most = x.oldal; } rajz(); return; }
        const er = ev.target.closest('[data-kvert]'); if(er){ olvas(); x.ert = +er.dataset.kvert === x.ert ? 0 : +er.dataset.kvert; rajz(); return; }
        // Meglévő könyvnél a gondolat azonnal mentődik – ne vesszen el, ha a × gombbal zárod az ablakot.
        const qMent = () => { if(!e) return; e.kiemel = JSON.parse(JSON.stringify(x.kiemel)); prvMent('konyvek'); if(jegyzetbe || e.jg) jegyzetSzinkron(e); x._qvalt = false; };
        const qd = ev.target.closest('[data-kvqdel]'); if(qd){ olvas(); x.kiemel.splice(+qd.dataset.kvqdel, 1); x._qvalt = true; qMent(); rajz(); return; }
        if(ev.target.closest('[data-kvqadd]')){
            olvas();
            const t = ov.querySelector('[data-kvq]').value.trim(); if(!t){ ov.querySelector('[data-kvq]').focus(); return; }
            x.kiemel.push({ id: prvUjId(), t, ...(parseInt(ov.querySelector('[data-kvqo]').value, 10) > 0 ? { o: parseInt(ov.querySelector('[data-kvqo]').value, 10) } : {}) });
            x._qvalt = true; qMent(); rajz(); return;
        }
        if(ev.target.closest('[data-kvjgnyit]')){ zar(); if(window.sfJegyzetNyit) window.sfJegyzetNyit(e.jg); prvMenj('jegyzetek'); return; }
        if(ev.target.closest('[data-kvtorol]')){
            if(!confirm(`Törlöd: ${e.c}?`)) return;
            d.lista = l.filter(y => y.id !== e.id); prvMent('konyvek'); zar(); prvFrissit(); return;
        }
        if(ev.target.closest('[data-kvment]')){
            olvas();
            if(!x.c){ ov.querySelector('[data-kvhiba]').textContent = 'Add meg a könyv címét.'; ov.querySelector('[data-f="c"]').focus(); return; }
            const qvalt = !!x._qvalt; delete x._qvalt;
            if(x.oldal && x.most > x.oldal) x.most = x.oldal;
            const k = e || { id: prvUjId() };
            // A "hol tartasz" átírása is számít olvasásnak (a napló a heti/havi oldalszámhoz kell).
            if(e && x.st === 'olvas' && (x.most || 0) > (e.most || 0)){ const ma = ezMa(); x.naplo = x.naplo || {}; x.naplo[ma] = (x.naplo[ma] || 0) + (x.most - (e.most || 0)); }
            Object.assign(k, x);
            for(const f of ['szerzo', 'kezd', 'vege', 'ert']) if(!k[f]) delete k[f];
            if(!e) l.push(k);
            prvMent('konyvek');
            if(qvalt && (jegyzetbe || k.jg) && (k.kiemel.length || k.jg)) jegyzetSzinkron(k);
            zar(); prvFrissit();
        }
    });
    if(!e) setTimeout(() => { const i = ov.querySelector('[data-f="c"]'); if(i && pzFinom()) i.focus(); }, 30);
}
// ---- Notion-import: a könyv-adatbázis "Markdown & CSV" exportja (ZIP) vagy maga a CSV ----
// Az oszlopokat a nevükből ismerjük fel (magyar és angol sablonok is), de az
// ablakban átállíthatók. Az oldalak tartalmából (jegyzetek, idézetek) kiemelt
// gondolat lesz. Ami cím alapján már megvan, azt csak kiegészítjük.
const KV_OSZ = [
    ['c', 'Cím', /^(name|title|cím|cim|könyv|konyv|book|könyv címe|könyvcím)$/],
    ['szerzo', 'Szerző', /(author|szerző|szerzo|író|iro|writer)/],
    ['st', 'Állapot', /(status|állapot|allapot|státusz|statusz|state)/],
    ['oldal', 'Oldalszám', /(pages|page count|total pages|oldalszám|oldalszam|oldalak|oldal$)/],
    ['most', 'Hol tartok', /(current page|aktuális oldal|aktualis oldal|hol tartok|progress|haladás|haladas|olvasott oldal)/],
    ['ert', 'Értékelés', /(rating|értékelés|ertekeles|stars|csillag|pontszám|pontszam|score)/],
    ['kezd', 'Kezdés', /(start|kezd|began)/],
    ['vege', 'Befejezés', /(finish|end|befejez|completed|done date|kész|kesz dátum|elolvasva)/],
];
const kvNorm = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
function kvAllapotTipp(v){
    const s = kvNorm(v);
    if(!s) return '';
    if(/(abandon|dropp|felbe|felhagy|nem fejez)/.test(s)) return 'felb';
    if(/(reading|olvasom|olvasas alatt|in progress|folyamat|current)/.test(s)) return 'olvas';
    if(/(done|^read$|finished|complete|elolvas|kesz|befejez|olvastam)/.test(s)) return 'kesz';
    if(/(to read|want|kovetkezo|olvasando|not started|tervez|kivansag|wishlist|later|kesobb|queue)/.test(s)) return 'kov';
    return '';
}
const KV_HO = { jan:1, january:1, januar:1, feb:2, febr:2, february:2, februar:2, mar:3, march:3, marc:3, marcius:3, apr:4, april:4, aprilis:4, may:5, maj:5, majus:5,
    jun:6, june:6, junius:6, jul:7, july:7, julius:7, aug:8, august:8, augusztus:8, sep:9, sept:9, szept:9, september:9, szeptember:9, oct:10, okt:10, october:10, oktober:10,
    nov:11, november:11, dec:12, december:12 };
// Notion-dátumok: "September 5, 2025", "2025/09/05", "2025-09-05", "2025. szeptember 5.", "05/09/2025"; tartománynál ("A → B") az első vagy az utolsó.
function kvDatum(v, utolso){
    let s = String(v || '').trim(); if(!s) return '';
    if(s.includes('→')){ const r = s.split('→').map(x => x.trim()); s = utolso ? r[r.length - 1] : r[0]; }
    s = s.replace(/\s+\d{1,2}:\d{2}.*$/, '').replace(/\(.*?\)/g, '').trim();
    const p2 = n => String(n).padStart(2, '0'), ok = (y, m, d) => y > 1900 && m >= 1 && m <= 12 && d >= 1 && d <= 31 ? `${y}-${p2(m)}-${p2(d)}` : '';
    let m;
    if((m = s.match(/^(\d{4})[-/.]\s*(\d{1,2})[-/.]\s*(\d{1,2})/))) return ok(+m[1], +m[2], +m[3]);
    if((m = s.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})/))) return +m[1] > 12 ? ok(+m[3], +m[2], +m[1]) : ok(+m[3], +m[1], +m[2]);
    const n = kvNorm(s).replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim().split(' ');
    const y = n.find(x => /^\d{4}$/.test(x)), mo = n.map(x => KV_HO[x]).find(Boolean), d = n.find(x => /^\d{1,2}$/.test(x));
    return y && mo ? ok(+y, mo, +(d || 1)) : '';
}
function kvErtTipp(v){
    const s = String(v || '').trim(); if(!s) return 0;
    const cs = (s.match(/[⭐★]/g) || []).length; if(cs) return Math.min(5, cs);
    const m = s.match(/(\d+(?:[.,]\d+)?)\s*(?:\/\s*(\d+))?/); if(!m) return 0;
    let x = parseFloat(m[1].replace(',', '.')), max = m[2] ? +m[2] : (x > 5 ? 10 : 5);
    return Math.max(0, Math.min(5, Math.round(x / max * 5)));
}
// Az oldal .md tartalmából a tulajdonság-sorok (Név: érték) utáni részt vesszük; bekezdésenként egy gondolat.
function kvMdGondolatok(md){
    const sorok = String(md || '').replace(/\r/g, '').split('\n');
    let i = 0;
    if(/^#\s/.test(sorok[0] || '')) i = 1;
    while(i < sorok.length && (/^\s*$/.test(sorok[i]) || /^[^:\n]{1,40}:\s/.test(sorok[i]))) i++;
    const blokk = sorok.slice(i).join('\n').split(/\n\s*\n/).map(b => b.split('\n').map(x => x.replace(/^\s*(?:>|[-*+]|\d+\.)\s?/, '').replace(/\*\*|__|`/g, '').trim()).filter(Boolean).join(' '))
        .map(x => x.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').trim()).filter(x => x.length > 2 && !/^#+\s/.test(x));
    return blokk.slice(0, 50).map(t => ({ id: prvUjId() + Math.random().toString(36).slice(2, 5), t: t.slice(0, 1000) }));
}
function kvImportModal(){
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    let fej = [], sorok = [], par = {}, mdk = new Map(), hiba = '';
    const ertek = (r, k) => par[k] >= 0 ? String(r[par[k]] ?? '').trim() : '';
    const konyvek = () => sorok.map(r => {
        const c = ertek(r, 'c').replace(/\s+[0-9a-f]{32}$/i, '').trim(); if(!c) return null;
        const oldal = parseInt(ertek(r, 'oldal').replace(/\D/g, ''), 10) || 0;
        // A "Progress" a Notion-sablonokban gyakran százalék (45% vagy 0.45) – ilyenkor az oldalszámból számolunk.
        const mv = ertek(r, 'most').replace(',', '.'), mf = parseFloat(mv);
        const most = /%/.test(mv) ? Math.round(oldal * (mf || 0) / 100) : (mf > 0 && mf <= 1 && /\./.test(mv)) ? Math.round(oldal * mf) : (parseInt(mv.replace(/\D/g, ''), 10) || 0);
        const kezd = kvDatum(ertek(r, 'kezd')), vege = kvDatum(ertek(r, 'vege'), true);
        let st = kvAllapotTipp(ertek(r, 'st')) || (vege ? 'kesz' : kezd ? 'olvas' : 'kov');
        return { c, szerzo: ertek(r, 'szerzo').replace(/\s*\(https?:[^)]*\)/g, ''), st, oldal, most: st === 'kesz' && oldal ? oldal : Math.min(most, oldal || most), kezd, vege: st === 'kesz' ? vege : '', ert: kvErtTipp(ertek(r, 'ert')) };
    }).filter(Boolean);
    const rajz = () => {
        const l = fej.length ? konyvek() : [];
        const db = st => l.filter(k => k.st === st).length;
        ov.innerHTML = `<div class="modal pv-modal nl-imp"><div class="modal-head"><h3>Könyvek importálása Notionből</h3><button class="modal-x" data-kvix>&times;</button></div>
            <div class="modal-body">
                <p class="pv-megj" style="margin-top:0">Notionben a könyv-adatbázis oldalán: <b>••• → Export → Markdown &amp; CSV</b>, az <b>Include content</b> legyen <b>Everything</b>, ha a könyvek oldalain lévő jegyzeteket is át szeretnéd hozni. A kapott ZIP-et (vagy csak a CSV-t) válaszd ki itt.</p>
                <label class="nl-imp-f"><input type="file" data-kvif accept=".zip,.csv,application/zip,text/csv"><span>${fej.length ? 'Másik fájl…' : 'Fájl kiválasztása…'}</span></label>
                ${hiba ? `<p class="pz-hibaszo">${esc(hiba)}</p>` : ''}
                ${fej.length ? `<div class="nl-imp-ossz"><b>${l.length} könyv</b> · olvasom: ${db('olvas')} · elolvasva: ${db('kesz')} · következő: ${db('kov')} · félbehagyva: ${db('felb')}${mdk.size ? ` · ${mdk.size} oldal jegyzetekkel` : ''}</div>
                    <div class="pv-mezo"><span>Oszlopok <i>ha valamit rosszul ismert fel, állítsd át</i></span>
                        ${KV_OSZ.map(([k, cim]) => `<label class="nl-imp-par"><b>${cim}</b><select data-kvipar="${k}"><option value="-1">— nincs —</option>${fej.map((h, i) => `<option value="${i}"${par[k] === i ? ' selected' : ''}>${esc(h)}</option>`).join('')}</select></label>`).join('')}</div>
                    <div class="kv-imp-elo">${l.slice(0, 6).map(k => `<div><b>${esc(k.c)}</b><span>${esc([k.szerzo, KV_ALL[k.st], k.oldal ? k.oldal + ' oldal' : '', k.ert ? '★'.repeat(k.ert) : '', k.vege || k.kezd].filter(Boolean).join(' · '))}</span></div>`).join('')}${l.length > 6 ? `<div><span>… és még ${l.length - 6}</span></div>` : ''}</div>
                    ${mdk.size ? `<label class="em-pipa"><input type="checkbox" data-kvimd checked><span>A könyvek oldalain lévő jegyzetek kiemelt gondolatként (Jegyzetekbe is)</span></label>` : ''}
                    <p class="pv-megj">Ami cím alapján már szerepel, azt nem duplázza – csak a hiányzó adatait (szerző, oldalszám, értékelés, dátumok) tölti ki.</p>` : ''}
            </div>
            <div class="modal-foot"><button class="btn" data-kvix>Mégse</button><button class="pv-ment" data-kvigo${fej.length && l.length ? '' : ' disabled'}>Importálás</button></div></div>`;
    };
    rajz(); document.body.appendChild(ov);
    ov.addEventListener('change', async e => {
        if(e.target.matches('[data-kvipar]')){ par[e.target.dataset.kvipar] = +e.target.value; rajz(); return; }
        if(!e.target.matches('[data-kvif]')) return;
        const f = e.target.files[0]; if(!f) return;
        hiba = ''; fej = []; sorok = []; mdk = new Map();
        try {
            let csv = '';
            const buf = await f.arrayBuffer(), u = new Uint8Array(buf);
            if(u[0] === 0x50 && u[1] === 0x4b){
                if(typeof window.sfUnzip !== 'function') throw new Error('A ZIP-kibontó nem érhető el.');
                let fajlok = await window.sfUnzip(buf);
                // A teljes munkaterület exportja ZIP-be csomagolt ZIP-eket tartalmaz.
                for(const z of fajlok.filter(x => /\.zip$/i.test(x.name))) fajlok = fajlok.concat(await window.sfUnzip(z.data.buffer.slice(z.data.byteOffset, z.data.byteOffset + z.data.byteLength)));
                const dec = new TextDecoder('utf-8');
                const csvk = fajlok.filter(x => /\.csv$/i.test(x.name));
                // A "_all.csv" a teljes adatbázis (a nézet szűrése nélkül); ha több adatbázis van, a könyv-szerűt választjuk.
                const pont = x => (/_all\.csv$/i.test(x.name) ? 2 : 0) + (/(k[oö]nyv|book|olvas|read)/i.test(x.name) ? 5 : 0) + (/(author|szerz|pages|oldal)/i.test(dec.decode(x.data.slice(0, 600))) ? 4 : 0);
                const legj = csvk.sort((a, b) => pont(b) - pont(a))[0];
                if(!legj) throw new Error('A ZIP-ben nincs CSV – a Notion-exportnál a "Markdown & CSV" formátumot válaszd.');
                csv = dec.decode(legj.data);
                for(const x of fajlok.filter(x => /\.md$/i.test(x.name))){
                    const nev = x.name.split('/').pop().replace(/\s+[0-9a-f]{32}\.md$/i, '').replace(/\.md$/i, '');
                    const g = kvMdGondolatok(dec.decode(x.data));
                    if(g.length) mdk.set(kvNorm(nev), g);
                }
            } else csv = new TextDecoder('utf-8').decode(u);
            const t = pzCsvSorok(csv).sorok.filter(r => r.some(x => String(x).trim()));
            if(t.length < 2) throw new Error('A CSV-ben nincs adatsor.');
            fej = t[0].map(h => String(h).replace(/^\ufeff/, '').trim()); sorok = t.slice(1);
            par = {};
            const nf = fej.map(kvNorm);
            for(const [k, , re] of KV_OSZ){ const i = nf.findIndex((h, j) => re.test(h) && !Object.values(par).includes(j)); par[k] = i; }
            if(par.c < 0) par.c = 0;
        } catch(err){ hiba = 'Nem sikerült beolvasni: ' + (err.message || err); }
        rajz();
    });
    ov.addEventListener('click', async e => {
        if(e.target === ov || e.target.closest('[data-kvix]')) return ov.remove();
        if(!e.target.closest('[data-kvigo]')) return;
        const d = await prvBetolt('konyvek'), lista = kvLista(d);
        if(prvHiba.has('konyvek') && !confirm('Az olvasási listát most nem sikerült a szerverről betölteni – csak ezen az eszközön mentem. Folytatod?')) return;
        const gondolat = !!ov.querySelector('[data-kvimd]:checked');
        let uj = 0, frissit = 0;
        const jegyzetre = [];
        for(const k of konyvek()){
            const g = gondolat ? (mdk.get(kvNorm(k.c)) || []) : [];
            const van = lista.find(x => kvNorm(x.c) === kvNorm(k.c));
            if(van){
                let v = false;
                for(const f of ['szerzo', 'oldal', 'ert', 'kezd', 'vege']) if(!van[f] && k[f]){ van[f] = k[f]; v = true; }
                if(g.length && !(van.kiemel || []).length){ van.kiemel = g; jegyzetre.push(van); v = true; }
                if(v) frissit++;
                continue;
            }
            const x = { id: prvUjId() + uj, c: k.c, st: k.st, ...(k.szerzo ? { szerzo: k.szerzo } : {}), ...(k.oldal ? { oldal: k.oldal } : {}), ...(k.most ? { most: k.most } : {}),
                ...(k.kezd ? { kezd: k.kezd } : {}), ...(k.vege ? { vege: k.vege } : {}), ...(k.ert ? { ert: k.ert } : {}), kiemel: g };
            lista.push(x); uj++;
            if(g.length) jegyzetre.push(x);
        }
        prvMent('konyvek');
        // A gondolatok a Jegyzetekbe is (könyvenként egy jegyzet), sorban, hogy a Firestore ne torlódjon.
        if(jegyzetre.length && typeof window.sfKonyvJegyzet === 'function'){
            const foot = ov.querySelector('.modal-foot'); foot.innerHTML = '<span class="pv-megj">Jegyzetek létrehozása…</span>';
            for(const [i, k] of jegyzetre.entries()){
                try { k.jg = await window.sfKonyvJegyzet(k); } catch(_){}
                foot.innerHTML = `<span class="pv-megj">Jegyzetek: ${i + 1} / ${jegyzetre.length}</span>`;
            }
            prvMent('konyvek');
        }
        ov.querySelector('.modal-body').innerHTML = `<div class="pz-im-kesz"><b>✓ Kész</b><span>${uj} új könyv${frissit ? `, ${frissit} meglévő kiegészítve` : ''}${jegyzetre.length ? `, ${jegyzetre.length} könyv jegyzete a Jegyzetekben` : ''}.</span></div>`;
        ov.querySelector('.modal-foot').innerHTML = '<button class="pv-ment" data-kvix>Bezárás</button>';
        prvFrissit();
    });
}
window.sfShowKonyvek = function(){ renderKonyvek(); };
// Oldal-mentés és "Kezdem" – a Könyvek és a Ma oldalról is.
document.addEventListener('click', async e => {
    const lap = e.target.closest('#page-konyvek, #page-privma'); if(!lap) return;
    const ob = e.target.closest('[data-kvold]');
    if(ob){
        const d = await prvBetolt('konyvek'), k = kvLista(d).find(x => x.id === ob.dataset.kvold); if(!k) return;
        const inp = (ob.parentElement && ob.parentElement.querySelector('[data-kvoldi]')) || lap.querySelector(`[data-kvoldi="${CSS.escape(k.id)}"]`), v = inp && parseInt(inp.value, 10);
        if(!(v >= 0)){ if(inp) inp.focus(); return; }
        kvOldalRogzit(d, k, v); prvFrissit(); return;
    }
    const kz = e.target.closest('[data-kvkezd]');
    if(kz){ e.stopPropagation(); const d = await prvBetolt('konyvek'), k = kvLista(d).find(x => x.id === kz.dataset.kvkezd); if(!k) return;
        k.st = 'olvas'; k.kezd = ezMa(); k.most = k.most || 0; prvMent('konyvek'); prvFrissit(); return; }
    if(lap.id !== 'page-konyvek') { const sz = e.target.closest('[data-kvszerk]'); if(sz){ kvModal(sz.dataset.kvszerk); } return; }
    if(e.target.closest('[data-kvuj]')){ kvModal(null); return; }
    if(e.target.closest('[data-kvimport]')){ kvImportModal(); return; }
    const sz = e.target.closest('[data-kvszerk]'); if(sz){ rpValaszt('konyvek', sz.dataset.kvszerk, kvModal); return; }
    if(e.target.closest('[data-kvcel]')){
        const d = await prvBetolt('konyvek'), ev = ezMa().slice(0, 4);
        const v = prompt(`Hány könyvet szeretnél elolvasni ${ev}-ben?`, String((d.cel || {})[ev] || 12));
        if(v == null) return;
        d.cel = d.cel || {}; const n = parseInt(v, 10);
        if(n > 0) d.cel[ev] = Math.min(365, n); else delete d.cel[ev];
        prvMent('konyvek'); renderKonyvek();
    }
});
document.addEventListener('keydown', e => {
    if(e.key !== 'Enter' || !e.target.matches('[data-kvoldi]')) return;
    e.preventDefault();
    const b = e.target.parentElement.querySelector('[data-kvold]'); if(b) b.click();
});

// ===================== NAPLÓ (hangulat, tevékenységek, célok – Daylio-szerűen) =====================
// privat/{uid}_naplo  – beállítások: { tev: [{ id, n, ik (emoji), cs }], csop: [{ id, n }], hang: ['', 1…5 neve], v: 2 }
// privat/{uid}_nl2026 – az év bejegyzései: { bej: [{ id, d, ido, h (1–5), tev: [id], cim, megj, kep: [képazonosító],
//                       e (energia 1–5), alv (perc), lep (lépés), jo, akadt, top: [{ t, k }] }] }
// Egy napra több bejegyzés is lehet. Évenként külön dokumentum, hogy egy sem
// közelítsen a Firestore 1 MB-os korlátjához (évekre visszamenő Daylio-import).
// A "Célok" a Szokások modul szokásai – ugyanazok a pipák, sorozatok.
const NL_HANG_ALAP = ['', 'szörnyű', 'vacak', 'meh', 'jó', 'király'];
const NL_SZ = ['', '#dc2626', '#ea580c', '#71717a', '#0ea5e9', '#0ea47a'];
const NL_HANG = ['', '😞', '😕', '😐', '🙂', '😄'];
let NL_HANG_SZO = NL_HANG_ALAP.slice();
const NL_CSOP_ALAP = [['munka', 'Munka'], ['en', 'Én'], ['mozgas', 'Mozgás'], ['alvas', 'Alvás'], ['otthon', 'Otthon'], ['szabad', 'Szabadidő'], ['etel', 'Étkezés']];
const NL_TEV_ALAP = [
    ['OVB', '🚗', 'munka'], ['Laza munka', '🕶️', 'munka'], ['Építő', '👷', 'munka'], ['korai kezdés', '⏰', 'munka'], ['Nap tervezés', '📋', 'munka'], ['összpontosítás', '🎯', 'munka'], ['halogatás', '⏳', 'munka'],
    ['Semleges', '😐', 'en'], ['Motivált', '💪', 'en'], ['kedves', '🤝', 'en'], ['Önismeret', '🪞', 'en'], ['Önuralom', '🧠', 'en'],
    ['Futás', '🏃', 'mozgas'], ['Kondi', '🏋️', 'mozgas'], ['Sport', '⛹️', 'mozgas'],
    ['pihentető alvás', '😴', 'alvas'], ['közepes alvás', '🛏️', 'alvas'],
    ['takarítás', '🧹', 'otthon'], ['főzés', '🍳', 'otthon'], ['mosás', '🧺', 'otthon'], ['házi koszt', '🏠', 'otthon'],
    ['Filmezés', '🎬', 'szabad'], ['pihenés', '⛱️', 'szabad'], ['család', '👨‍👩‍👧', 'szabad'],
    ['Junk Food', '🍔', 'etel'],
];
// Emoji a tevékenység nevéből (import, gyors felvétel).
const NL_IK_SZO = [[/fut/, '🏃'], [/kondi|edz|gym|súly/, '🏋️'], [/sport|foci|kosár/, '⛹️'], [/úsz/, '🏊'], [/bring|bicikl/, '🚴'], [/sét|gyalog/, '🚶'], [/jóga|medit/, '🧘'],
    [/alvás|aludt|alv/, '😴'], [/család/, '👨‍👩‍👧'], [/barát/, '🧑‍🤝‍🧑'], [/randi|szerelem|pár/, '❤️'], [/buli|parti/, '🎉'], [/takarít/, '🧹'], [/főz/, '🍳'], [/mos/, '🧺'],
    [/film|sorozat|tv/, '🎬'], [/pihen/, '⛱️'], [/olvas|könyv/, '📚'], [/játék|gam/, '🎮'], [/vásárl|shop/, '🛒'], [/egészséges|saláta/, '🥗'], [/junk|gyorsétel|fast/, '🍔'],
    [/víz/, '💧'], [/munka|ovb|iroda/, '💼'], [/halogat/, '⏳'], [/tervez/, '📋'], [/motiv/, '💪'], [/kedves|segít/, '🤝'], [/összpont|fókusz/, '🎯'], [/korai|reggel/, '⏰'],
    [/laza/, '🕶️'], [/építő/, '👷'], [/semleges/, '😐'], [/önismeret/, '🪞'], [/önuralom/, '🧠'], [/házi/, '🏠'], [/zene/, '🎵'], [/utaz/, '✈️'], [/tanul/, '🎓']];
// Megjelenítéskor az ismert emojik saját ikonra fordulnak (a tárolt érték marad, a kézzel beírt saját emoji is).
const NL_EMOJI_IK = { '🚗':'aktataska', '🕶️':'szemuveg', '👷':'sisak', '⏰':'ebreszto', '📋':'lista', '🎯':'celkereszt', '⏳':'homokora', '😐':'arc3', '💪':'trend',
    '🤝':'sziv', '🪞':'tukor', '🧠':'kormany', '🏃':'futo', '🏃‍♂️':'futo', '🏃‍♀️':'futo', '🏋️':'sulyzo', '🏋️‍♂️':'sulyzo', '⛹️':'labda', '🏊':'csepp', '🚴':'bicikli', '🚶':'labnyom',
    '🧘':'level', '😴':'hold', '🛏️':'agy', '👨‍👩‍👧':'csalad', '🧑‍🤝‍🧑':'csalad', '❤️':'sziv', '🎉':'csillogas', '🧹':'sepru', '🍳':'serpenyo', '🧺':'ruha', '🏠':'otthon',
    '🎬':'film', '⛱️':'napernyo', '📚':'konyv', '🎮':'kontroller', '🛒':'kosar', '🥗':'level', '🍔':'burger', '💧':'csepp', '💼':'aktataska', '🎵':'zene', '✈️':'repulo',
    '🎓':'kalap', '🏷️':'cimke', '': 'cimke' };
const NL_CSOP_SZIN = { munka:'#2563eb', en:'#0d9488', mozgas:'#ea580c', alvas:'#4361ee', otthon:'#b7791f', szabad:'#0e7490', etel:'#dc2626' };
const nlTevIk = t => { const k = NL_EMOJI_IK[String((t && t.ik) || '').trim()] || NL_EMOJI_IK[String((t && t.ik) || '').replace(/\uFE0F/g, '').trim()];
    return k ? `<i class="nl-tevi" style="color:${NL_CSOP_SZIN[t.cs] || '#475569'}">${sfIkon(k)}</i>` : `<i>${esc((t && t.ik) || '')}</i>`; };
const nlIkTipp = n => { const s = String(n || '').toLowerCase(); const t = NL_IK_SZO.find(([re]) => re.test(s)); return t ? t[1] : '🏷️'; };
// Csoport a tevékenység nevéből (import, és a régi „Importált” csoport szétosztása) – minden tevékenység kap valódi csoportot
const NL_CSOP_SZO = [
    ['alvas', /alv|aludt|szundi|ágy|álmos|fáradt|kipihen|ébred|insomn/],
    ['mozgas', /fut|kondi|edz|gym|súly|sport|foci|kosár|úsz|bring|bicikl|biciklz|sét|gyalog|túr|jóga|nyújt|stretch|crossfit|tenisz|squash|padel|röpi|kardi|mozg|lépcs|hike|tánc|box|bokszo|harcm|síel|korcsoly/],
    ['etel', /étel|evés|ebéd|vacsor|reggeli|nasi|édes|junk|gyorsétel|fast|pizza|burger|egészséges|saláta|diéta|kalória|böjt|alkohol|sör|bor|kávé|koffein|cukor|fehérje|étterem|rendel/],
    ['otthon', /takarít|főz|mos|vasal|bevásárl|vásárl|házi|otthon|kert|szerel|rendrak|pakol|költöz|mosogat|szemét|lakás|ház|kutya|macska|állat|növény|ügyintéz|számla/],
    ['munka', /munka|ovb|iroda|meeting|megbesz|ügyfél|tárgyal|hívás|telefon|email|e-mail|projekt|halogat|tervez|összpont|fókusz|produktív|határidő|korai|kezdés|laza munka|építő|prezent|üzlet|értékesít|toborz|képzés|tréning|coaching|mentor|szakmai|bedolgoz|csapat|vezet/],
    ['szabad', /film|sorozat|tv|netflix|youtube|pihen|olvas|könyv|játék|gam|zene|koncert|színház|mozi|buli|parti|barát|család|randi|szerelem|pár|utaz|kirándul|nyaral|hétvég|program|hobbi|kreatív|rajz|fotó|gitár|zongor|hangszer|énekl|festés|társas|szórakoz|kikapcsol|közösség|vendég|szülinap|ünnep/],
    ['en', /semleges|motiv|kedves|önismeret|önuralom|medit|hála|napló|tanul|fejlőd|olvas|ima|imádk|lelki|stressz|szorong|boldog|szomorú|dühös|ideges|nyugodt|elégedett|magány|egészség|orvos|beteg|gyógy|vitamin|terápia|pszich|cél|szokás|reggeli rutin|esti rutin|telefonmentes|képernyő|digitális/]];
const nlCsopTipp = n => { const x = String(n || '').toLowerCase(); const t = NL_CSOP_SZO.find(([, re]) => re.test(x)); return t ? t[0] : 'en'; };
// a csoport azonosítója (ha az alapcsoport hiányzik, létrehozza)
function nlCsopBiztos(B, kulcs){
    const alap = NL_CSOP_ALAP.find(([id]) => id === kulcs) || [kulcs, kulcs];
    let c = B.csop.find(x => x.id === kulcs) || B.csop.find(x => nlNorm(x.n) === nlNorm(alap[1]));
    if(!c){ c = { id: kulcs, n: alap[1] }; B.csop.push(c); }
    return c.id;
}
const nlNorm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
let nlNezet = 'bej', nlHo = null, nlKer = '', nlKerNyit = false, nlStatTev = '', nlStatHang = 5, nlGrafTip = 'vonal', nlEvPix = null, nlTevMind = false;

// Arcocska a hangulathoz: színes, lekerekített négyzet, fehér arccal.
function nlArc(h, cls){
    const szaj = { 5: 'M7 13.5c1.4 3 8.6 3 10 0', 4: 'M8 14c1.4 1.8 6.6 1.8 8 0', 3: 'M8.5 15h7', 2: 'M8 16.5c1.4-1.8 6.6-1.8 8 0', 1: 'M7.5 17.5c1.4-3.2 7.6-3.2 9 0' }[h] || 'M9 15h6';
    const szem = h === 5 ? '<path d="M7.3 10c.8-1.3 2.4-1.3 3.2 0M13.5 10c.8-1.3 2.4-1.3 3.2 0"/>' : h === 1 ? '<path d="M7.5 8.3l2.6 1.3M16.5 8.3l-2.6 1.3"/><circle cx="9" cy="11.3" r="1.2"/><circle cx="15" cy="11.3" r="1.2"/>' : '<circle cx="9" cy="10" r="1.3"/><circle cx="15" cy="10" r="1.3"/>';
    return `<span class="nl-arc${cls ? ' ' + cls : ''}" style="--c:${NL_SZ[h] || '#cbd5e1'}"><svg viewBox="0 0 24 24" aria-hidden="true">${szem}<path d="${szaj}"/></svg></span>`;
}
// ---- adatok ----
const nlEvKulcs = y => 'nl' + y;
async function nlEv(y){ const d = await prvBetolt(nlEvKulcs(y)); if(!Array.isArray(d.bej)) d.bej = []; return d; }
const nlEvBej = y => ((PRV[nlEvKulcs(y)] || {}).bej) || [];
// Naplóbejegyzés mentése után: a napló-szokás („Naplóírás”) és a kiválasztott tevékenységekhez illő szokások
// („Olvasás” → „Olvasás 20 perc”, „Edzés” → „Sport”) kipipálása azon a napon. Visszaadja az új pipák azonosítóit.
const NL_SZ_SPORT = /sport|fut[aá]s|edz[eé]s|bicikl|ker[eé]kp|[uú]sz[aá]s|gym|kondi|j[oó]ga|s[eé]ta|t[uú]ra|mozg[aá]s/i;
async function nlSzokPipa(bej){
    try {
        const [B, sz] = await Promise.all([nlBeall(), prvBetolt('szokasok')]), nap = bej.d;
        const tl = (B.tev || []).filter(t => (bej.tev || []).includes(t.id)), l = szAktiv(sz).filter(h => szEsedekes(h, nap));
        const kozv = (t, h) => { const tn = nlNorm(t.n || ''), hn = nlNorm(h.n || '');
            const fo = hn.split(' ').filter(w => w.length >= 4 && !/^(perc|napi|heti|liter|minden|legalabb|darab|oldal|lepes)$/.test(w));
            return tn.length >= 3 && (hn === tn || (fo.length > 0 && fo.every(w => tn.includes(w.slice(0, Math.max(4, w.length - 3)))))); };
        const ids = l.filter(h => /napl[oó]|journal|[ií]r[aá]s|h[aá]la/i.test(h.n || '')
            || tl.some(t => kozv(t, h) || (NL_SZ_SPORT.test(t.n || '') && NL_SZ_SPORT.test(h.n || '') && !l.some(x => kozv(t, x))))).map(h => h.id);
        const napok = sz.napok || (sz.napok = {}), most = napok[nap] || [], uj = ids.filter(id => !most.includes(id));
        if(!uj.length) return [];
        napok[nap] = [...most, ...uj]; prvMent('szokasok');
        if(typeof sfToast === 'function') sfToast('Szokás is kipipálva: ' + l.filter(h => uj.includes(h.id)).map(h => h.n).join(', '));
        return uj;
    } catch(e){ console.warn('Napló → szokás', e); return []; }
}
function nlSzokVissza(nap, uj){
    if(!uj || !uj.length) return; const sz = PRV.szokasok; if(!sz || !sz.napok) return;
    const l = (sz.napok[nap] || []).filter(id => !uj.includes(id)); if(l.length) sz.napok[nap] = l; else delete sz.napok[nap]; prvMent('szokasok');
}
const nlNapBej = s => nlEvBej(s.slice(0, 4)).filter(b => b.d === s).sort((a, b) => String(a.ido || '').localeCompare(String(b.ido || '')));
const nlNapH = s => { const l = nlNapBej(s).map(b => b.h).filter(Boolean); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0; };
const nlAtlag = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
const nlSzam = x => String(Math.round(x * 10) / 10).replace('.', ',');
// Napi egészség-adat (a Ma oldal egészség-sorából): nlYYYY.eg[nap] = { alv: perc, viz: pohár (2,5 dl) }
const NL_VIZ_CEL = 8, NL_POHAR_DL = 2.5;
const nlEg = s => (((PRV[nlEvKulcs(s.slice(0, 4))] || {}).eg) || {})[s] || {};
const nlNapAlv = s => nlEg(s).alv || Math.max(0, ...nlNapBej(s).map(b => b.alv || 0));
// Alvásminőség százalékban (nlYYYY.eg[nap].alvM, 0–100); a lefekvés / ébredés (le / fel, "HH:MM") nem kötelező.
const nlNapAlvM = s => { const q = nlEg(s).alvM; return typeof q === 'number' && q >= 0 && q <= 100 ? q : null; };
const nlAlvMOszt = q => q >= 75 ? 'jo' : q >= 50 ? 'kozep' : 'gyenge';
const nlAlvMSzo = q => q >= 85 ? 'kiváló' : q >= 75 ? 'jó' : q >= 50 ? 'közepes' : q >= 30 ? 'gyenge' : 'rossz';
const nlNapViz = s => nlEg(s).viz || 0;
// Apple Egészségből (Parancsok): állási idő (perc) vagy állási órák, aktív kalória (kcal), VO2 max (ml/kg/perc)
const nlNapLep = s => nlEg(s).lep || 0;
const nlNapAll = s => nlEg(s).all || 0, nlNapAllO = s => nlEg(s).allO || 0, nlNapKcal = s => nlEg(s).kcal || 0;
const nlNapVo2 = s => { const v = nlEg(s).vo2; return typeof v === 'number' && v > 0 ? v : null; };
const nlOraSzo = m => m ? nlSzam(m / 60) + ' ó' : '—';
const nlLiter = p => nlSzam(p * NL_POHAR_DL / 10) + ' l';
const nlIdo = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
async function nlBeall(){
    const d = await prvBetolt('naplo');
    let valt = false;
    if(!Array.isArray(d.csop) || !Array.isArray(d.tev)){
        d.csop = NL_CSOP_ALAP.map(([id, n]) => ({ id, n }));
        d.tev = NL_TEV_ALAP.map(([n, ik, cs], i) => ({ id: 't' + i, n, ik, cs }));
        valt = true;
    }
    if(!Array.isArray(d.hang) || d.hang.length !== 6) { d.hang = NL_HANG_ALAP.slice(); valt = true; }
    // az „Importált” csoport megszűnik: a tevékenységei a nevük alapján a valódi csoportokba kerülnek (a csoport nélküliek is)
    { const imp = new Set(d.csop.filter(c => nlNorm(c.n) === 'importalt').map(c => c.id)), van = new Set(d.csop.map(c => c.id));
      const kell = d.tev.filter(t => imp.has(t.cs) || !van.has(t.cs));
      if(kell.length || imp.size){ for(const t of kell) t.cs = nlCsopBiztos(d, nlCsopTipp(t.n)); d.csop = d.csop.filter(c => !imp.has(c.id)); valt = true; } }
    NL_HANG_SZO = d.hang.map((x, i) => x || NL_HANG_ALAP[i]);
    // A tegnapi (napi egy bejegyzéses) napló átköltöztetése az évenkénti dokumentumokba.
    if(d.napok && Object.keys(d.napok).length && !d.v){
        const evek = [...new Set(Object.keys(d.napok).map(s => s.slice(0, 4)))];
        const docs = await Promise.all(evek.map(nlEv));
        if(!evek.some(y => prvNemFriss(nlEvKulcs(y))) && !prvNemFriss('naplo')){
            for(const [s, n] of Object.entries(d.napok)){
                const doc = docs[evek.indexOf(s.slice(0, 4))];
                if(doc.bej.some(b => b.id === 'r_' + s)) continue;
                doc.bej.push({ id: 'r_' + s, d: s, ido: '21:00', ...(n.h ? { h: n.h } : {}), tev: [], ...(n.e ? { e: n.e } : {}), ...(n.jo ? { jo: n.jo } : {}), ...(n.akadt ? { akadt: n.akadt } : {}), ...(n.top ? { top: n.top } : {}) });
            }
            evek.forEach(y => prvMent(nlEvKulcs(y)));
            delete d.napok; d.v = 2; valt = true;
        }
    } else if(!d.v){ d.v = 2; valt = true; }
    if(valt) prvMent('naplo');
    return d;
}
const nlTevOf = (B, id) => (B.tev || []).find(t => t.id === id) || null;
// Az utolsó bejegyzés óta eltelt napok és a sorozat a betöltött évekből.
function nlNapokBejjel(){
    const s = new Set();
    for(const k in PRV) if(/^nl\d{4}$/.test(k)) for(const b of PRV[k].bej || []) s.add(b.d);
    return s;
}
function nlSorozat(napok){
    const ma = ezMa();
    let s = napok.has(ma) ? ma : ezPlusz(ma, -1), n = 0;
    while(napok.has(s)){ n++; s = ezPlusz(s, -1); }
    const l = [...napok].sort(); let leg = 0, akt = 0, elo = null;
    for(const x of l){ akt = elo && ezPlusz(elo, 1) === x ? akt + 1 : 1; leg = Math.max(leg, akt); elo = x; }
    return { most: n, leg };
}
// ---- képek a bejegyzésekhez (a jegyzet-képek tárában, ugyanúgy tömörítve) ----
const nlKepCache = new Map();
async function nlKepAdat(id){
    if(nlKepCache.has(id)) return nlKepCache.get(id);
    const d = window.sfNlKep ? await window.sfNlKep.get(id).catch(() => null) : null;
    if(d) nlKepCache.set(id, d);
    return d;
}
function nlKepTolt(gyoker){
    gyoker.querySelectorAll('img[data-nlkep]').forEach(im => {
        if(im.dataset.kesz) return; im.dataset.kesz = '1';
        nlKepAdat(im.dataset.nlkep).then(d => { if(d && d.data) im.src = d.data; else im.closest('.nl-kep')?.classList.add('hiba'); });
    });
}
function nlKepNez(id){
    const ov = document.createElement('div'); ov.className = 'modal-overlay pz-sz-nezo';
    ov.innerHTML = `<div class="modal pz-modal" style="max-width:760px;"><div class="modal-head"><h3>Fotó</h3><button class="modal-x" data-nlkx>&times;</button></div>
        <div class="modal-body"><img class="pz-sz-kep" data-nlkep="${esc(id)}" alt=""></div></div>`;
    document.body.appendChild(ov); nlKepTolt(ov);
    ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('[data-nlkx]')) ov.remove(); });
}
// ---- bejegyzés-szerkesztő ----
async function nlSzerk(id, alap){
    // Stoa: új mai bejegyzés a fél képernyős rögzítő panelben (a választott arc már bejelölve, a tevékenységeknél folytatódik)
    if(!id && window.stoaAktiv && window.stoaAktiv() && typeof stRogNyit === 'function' && (!alap || !alap.d || alap.d === ezMa())) return stRogNyit('naplo', alap && alap.h ? { h: +alap.h, lep: 1 } : null);
    const B = await nlBeall();
    const a = alap || {};
    const s0 = a.d || ezMa();
    await nlEv(s0.slice(0, 4));
    let e = null;
    if(id){ for(const k in PRV) if(/^nl\d{4}$/.test(k)){ const t = (PRV[k].bej || []).find(b => b.id === id); if(t){ e = t; break; } } }
    const x = e ? JSON.parse(JSON.stringify(e)) : { d: s0, ido: a.ido || (s0 === ezMa() ? nlIdo() : '21:00'), h: a.h || 0, tev: [], cim: '', megj: '', kep: [] };
    if(!Array.isArray(x.tev)) x.tev = []; if(!Array.isArray(x.kep)) x.kep = [];
    // a Quickből (vagy régebben) mentett bejegyzésnek hiányozhat a címe / jegyzete – üres szövegként kezeljük, különben a mentés elakad
    ['cim', 'megj', 'jo', 'akadt'].forEach(k => { if(typeof x[k] !== 'string') x[k] = x[k] == null ? '' : String(x[k]); });
    const top = Array.isArray(x.top) ? x.top.map(t => ({ ...t })) : []; while(top.length < 3) top.push({ t: '' });
    const ujKep = [], levettKep = [];
    let kepTolt = 0, esti = !!(x.jo || x.akadt || (x.top || []).length) || (!e && new Date().getHours() >= 17);
    // lépésenkénti rögzítés: 1. hangulat → 2. tevékenységek → 3. jegyzet és fotó (új bejegyzésnél; szerkesztésnél bármelyik lépés elérhető)
    let lep = e ? 3 : (x.h ? 2 : 1), utLep = lep;
    const nyitott = new Set();
    const ov = document.createElement('div');
    ov.className = 'nlw-ov';
    const csopok = () => [...B.csop, ...(B.tev.some(t => !B.csop.some(c => c.id === t.cs)) ? [{ id: '', n: 'Egyéb' }] : [])];
    // a leggyakrabban jelölt tevékenységek (a betöltött évek bejegyzéseiből)
    const gyakori = (() => { const db = {}; for(const k in PRV) if(/^nl\d{4}$/.test(k)) (PRV[k].bej || []).forEach(b => (b.tev || []).forEach(t => { db[t] = (db[t] || 0) + 1; }));
        return B.tev.filter(t => db[t.id]).sort((p, q) => db[q.id] - db[p.id]).slice(0, 8).map(t => t.id); })();
    const KERDES = ['Mi ment ma jól?', 'Miért vagy hálás?', 'Mi volt a nap legjobb pillanata?', 'Mit csinálnál másképp?'];
    const chip = t => `<button type="button" class="nlw-ch${x.tev.includes(t.id) ? ' on' : ''}" data-nltev="${esc(t.id)}">${nlTevIk(t)}${esc(t.n)}</button>`;
    const rajz = () => {
        const fo = ov.querySelector('.nlw-test'); const gorg = fo ? fo.scrollTop : 0;
        const szin = NL_SZ[x.h] || '#8b5cf6';
        let tart = '', lab = '';
        if(lep === 1){
            tart = `<h3>${e ? 'Milyen napod volt?' : 'Hogy vagy?'}</h3>
                <div class="nlw-dtk"><label class="nlw-dt"><input type="date" data-f="d" value="${esc(x.d)}" max="${ezMa()}" aria-label="Nap"><input type="time" data-f="ido" value="${esc(x.ido || '')}" aria-label="Időpont"></label></div>
                <div class="nlw-nagy">${nlArc(x.h || 0, 'nlw-arc')}<b${x.h ? '' : ' class="ures"'}>${x.h ? esc(NL_HANG_SZO[x.h]) : 'Válassz hangulatot'}</b></div>
                <div class="nlw-hang">${[1,2,3,4,5].map(n => `<button type="button" class="${x.h === n ? 'on' : ''}" data-nlh="${n}" aria-label="${esc(NL_HANG_SZO[n])}">${nlArc(n)}<span>${esc(NL_HANG_SZO[n])}</span></button>`).join('')}</div>`;
            lab = e ? '<button type="button" class="nlw-ki" data-nltov>Tovább →</button><button type="button" class="nlw-ment" data-nlment>Mentés</button>'
                : `<button type="button" class="nlw-ment${x.h ? '' : ' halk'}" data-nltov>${x.h ? 'Tovább' : 'Kihagyom'} →</button>`;
        } else if(lep === 2){
            const gy = gyakori.map(id => B.tev.find(t => t.id === id)).filter(Boolean);
            const elso = !gy.length && !nyitott.size ? (csopok()[0] || {}).id : null;
            tart = `<h3>Mit csináltál?</h3><p class="nlw-al">${x.tev.length ? x.tev.length + ' kiválasztva' : 'Válassz bármennyit – vagy hagyd ki.'}</p>
                <div class="nlw-kar">${gy.length ? `<div class="nlw-gycim">${sfIkon('csillag')} Gyakori</div><div class="nlw-felho">${gy.map(chip).join('')}</div>` : ''}
                ${csopok().map(c => { const l = B.tev.filter(t => ((t.cs || '') === c.id || (!c.id && !B.csop.some(g => g.id === t.cs))) && !gyakori.includes(t.id)); if(!l.length && c.id === '') return '';
                    const db = l.filter(t => x.tev.includes(t.id)).length, ny = nyitott.has(c.id) || c.id === elso;
                    return `<div class="nlw-csop${ny ? ' ny' : ''}"><button type="button" class="nlw-csf" data-nlcsny="${esc(c.id)}">${esc(c.n)}<span>${db ? db + ' kiválasztva · ' : ''}${l.length} ${ny ? '▴' : '▾'}</span></button>
                        ${ny ? `<div class="nlw-felho">${l.map(chip).join('')}<button type="button" class="nlw-ch uj" data-nltevuj="${esc(c.id)}">＋ Új</button></div>` : ''}</div>`; }).join('')}</div>`;
            lab = `${x.tev.length ? '' : '<button type="button" class="nlw-ki" data-nltov>Kihagyom</button>'}<button type="button" class="nlw-ment" data-nltov>Tovább${x.tev.length ? ` (${x.tev.length})` : ''}</button>`;
        } else {
            const tv = x.tev.map(id => B.tev.find(t => t.id === id)).filter(Boolean);
            tart = `<div class="nlw-ossz" data-nllep="1">${nlArc(x.h || 0)}<div><b>${x.h ? esc(NL_HANG_SZO[x.h]) + ' nap' : 'Nincs hangulat'}</b><small>${tv.length ? tv.length + ' tevékenység' : 'nincs tevékenység'} · módosítás ›</small></div></div>
                ${tv.length ? `<div class="nlw-felho kicsi" data-nllep="2">${tv.map(t => `<span>${nlTevIk(t)} ${esc(t.n)}</span>`).join('')}</div>` : ''}
                <div class="nlw-kar"><div class="nlw-kc"><b>Jegyzet</b><small>nem kötelező</small></div>
                    <div class="nlw-kerd">${KERDES.map((k, i) => `<button type="button" data-nlkerd="${i}">${esc(k)}</button>`).join('')}</div>
                    <textarea data-f="megj" rows="5" maxlength="5000" placeholder="Mi történt ma?">${esc(x.megj || '')}</textarea></div>
                <div class="nlw-kar"><div class="nlw-kc"><b>Fotók</b></div><div class="nlw-kepek">${x.kep.map((k, i) => `<span class="nl-kep"><img data-nlkep="${esc(k)}" alt=""><button type="button" data-nlkepx="${i}" aria-label="Fotó eltávolítása">×</button></span>`).join('')}
                    ${kepTolt ? '<span class="nl-kep tolt">Feltöltés…</span>' : ''}<label class="nlw-kep-add"><input type="file" accept="image/*" multiple hidden data-nlkepf><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/></svg>Fotó</label></div></div>
                <details class="nlw-kar nl-esti"${esti ? ' open' : ''}><summary>Esti zárás <em>mi ment jól, mi akadt el, holnapi top 3</em></summary>
                    <label class="pv-mezo"><span>Mi ment jól?</span><textarea data-f="jo" rows="2" maxlength="500">${esc(x.jo || '')}</textarea></label>
                    <label class="pv-mezo"><span>Mi akadt el?</span><textarea data-f="akadt" rows="2" maxlength="500">${esc(x.akadt || '')}</textarea></label>
                    <div class="pv-mezo"><span>Holnapi top 3 <i>másnap a Ma oldalon pipálhatod</i></span>${top.slice(0, 3).map((t, i) => `<input type="text" class="nl-top" data-nltop="${i}" value="${esc(t.t || '')}" placeholder="${i + 1}." maxlength="80">`).join('')}</div>
                </details>
                <div class="pz-hiba" data-nlhiba></div>${e ? '<button type="button" class="nlw-torol" data-nltorol>Bejegyzés törlése</button>' : ''}`;
            lab = `<button type="button" class="nlw-ment" data-nlment>Mentés ✓</button>`;
        }
        ov.innerHTML = `<div class="nlw" role="dialog" aria-label="Napló-bejegyzés" style="--mc:${szin}"><div class="nlw-bg"></div>
            <div class="nlw-fej"><div class="nlw-pr">${[1,2,3].map(n => `<button type="button" class="${n <= lep ? 't' : ''}" data-nllep="${n}" aria-label="${n}. lépés"></button>`).join('')}</div></div>
            <div class="nlw-test l${lep}">${tart}</div><div class="nlw-lab"><button type="button" class="nlw-kor" data-nlx aria-label="Bezárás">×</button>${lep > 1 ? '<button type="button" class="nlw-kor" data-nlvissza aria-label="Vissza">‹</button>' : ''}<span class="nlw-hely"></span>${lab}</div></div>`;
        nlKepTolt(ov);
        const ujfo = ov.querySelector('.nlw-test'); if(ujfo){ if(lep !== utLep) ujfo.classList.add(lep > utLep ? 'elore' : 'hatra'); else ujfo.scrollTop = gorg; } utLep = lep;
        ov.querySelector('[data-nlkepf]')?.addEventListener('change', kepFel);
    };
    const olvas = () => {
        ov.querySelectorAll('[data-f]').forEach(i => { x[i.dataset.f] = i.value; });
        x.lep = parseInt(x.lep, 10) || 0;
        ov.querySelectorAll('[data-nltop]').forEach(i => { const t = top[+i.dataset.nltop]; if(t.t !== i.value.trim()){ t.t = i.value.trim(); delete t.k; } });
        const det = ov.querySelector('.nl-esti'); if(det) esti = det.open;
    };
    async function kepFel(ev){
        const fajlok = [...ev.target.files]; ev.target.value = '';
        olvas();
        for(const f of fajlok){
            kepTolt++; rajz();
            try {
                const d = await pzSzamlaFajlbol(f);
                if(d.mime !== 'image/jpeg') throw new Error('Csak kép csatolható.');
                if(!window.sfNlKep) throw new Error('A tárhely nem érhető el.');
                const kid = await window.sfNlKep.add({ mime: d.mime, data: d.data, nev: d.nev });
                nlKepCache.set(kid, d); ujKep.push(kid);
                if(ov.isConnected) x.kep.push(kid); else window.sfNlKep.del(kid);
            } catch(err){ const h = ov.querySelector('[data-nlhiba]'); if(h) h.textContent = 'A fotó feltöltése nem sikerült: ' + (err.message || err); }
            kepTolt--; if(ov.isConnected){ olvas(); rajz(); }
        }
    }
    rajz();
    // gépen, ha a jobb oldali részletek-panel látszik, a szerkesztő annak a helyén nyílik (mint a Szokásoknál), nem középen
    const panel = window.innerWidth >= 1061 ? document.querySelector('#enaploBody .nl-ket-p') : null;
    const dokk = !!(panel && panel.offsetParent && panel.getBoundingClientRect().width > 200);
    let dokkIgazit = null;
    if(dokk){
        document.querySelectorAll('.nlw-ov.nlw-dokk').forEach(o => o.remove());   // egyszerre egy szerkesztő a panel helyén
        ov.classList.add('nlw-dokk');
        dokkIgazit = () => { const p = document.querySelector('#enaploBody .nl-ket-p'); if(!p || !ov.isConnected) return; const r = p.getBoundingClientRect();
            ov.style.setProperty('--dx', r.left + 'px'); ov.style.setProperty('--dy', r.top + 'px'); ov.style.setProperty('--dw', r.width + 'px'); ov.style.setProperty('--dh', r.height + 'px'); };
        window.addEventListener('resize', dokkIgazit);
    }
    document.body.appendChild(ov); if(dokkIgazit) dokkIgazit(); if(!dokk) document.body.classList.add('nlw-nyitva');
    new MutationObserver((_, m) => { if(!ov.isConnected){ document.body.classList.remove('nlw-nyitva'); if(dokkIgazit) window.removeEventListener('resize', dokkIgazit); m.disconnect(); } }).observe(document.body, { childList: true });
    const megse = () => { ujKep.forEach(k => window.sfNlKep && window.sfNlKep.del(k)); ov.remove(); };
    ov.addEventListener('click', async ev => {
        if(ev.target === ov || ev.target.closest('[data-nlx]')) return megse();
        if(ev.target.closest('[data-nlvissza]')){ olvas(); lep = Math.max(1, lep - 1); rajz(); return; }
        const lp = ev.target.closest('[data-nllep]'); if(lp){ olvas(); lep = +lp.dataset.nllep; rajz(); return; }
        if(ev.target.closest('[data-nltov]')){ olvas(); lep = Math.min(3, lep + 1); rajz(); return; }
        const cn = ev.target.closest('[data-nlcsny]'); if(cn){ olvas(); const k = cn.dataset.nlcsny; if(nyitott.has(k)) nyitott.delete(k); else nyitott.add(k); rajz(); return; }
        const kq = ev.target.closest('[data-nlkerd]'); if(kq){ const ta = ov.querySelector('textarea[data-f="megj"]'); if(ta){ const q = kq.textContent; ta.value = (ta.value.trim() ? ta.value.replace(/\s*$/, '\n\n') : '') + q + '\n'; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } return; }
        // hangulat: koppintásra kiválaszt és (új bejegyzésnél) továbblép
        const h = ev.target.closest('[data-nlh]'); if(h){ olvas(); x.h = +h.dataset.nlh; rajz(); if(!e) setTimeout(() => { if(ov.isConnected && lep === 1){ lep = 2; rajz(); } }, 260); return; }
        const t = ev.target.closest('[data-nltev]'); if(t){ olvas(); const i = x.tev.indexOf(t.dataset.nltev); if(i >= 0) x.tev.splice(i, 1); else x.tev.push(t.dataset.nltev); rajz(); return; }
        const tu = ev.target.closest('[data-nltevuj]');
        if(tu){ olvas(); const n = (prompt('Új tevékenység neve:') || '').trim(); if(!n) return;
            let tv = B.tev.find(y => nlNorm(y.n) === nlNorm(n));
            if(!tv){ tv = { id: prvUjId(), n, ik: nlIkTipp(n), cs: tu.dataset.nltevuj || '' }; B.tev.push(tv); prvMent('naplo'); }
            if(!x.tev.includes(tv.id)) x.tev.push(tv.id); rajz(); return; }
        const en = ev.target.closest('[data-nle]'); if(en){ olvas(); x.e = +en.dataset.nle === x.e ? 0 : +en.dataset.nle; rajz(); return; }
        const kx = ev.target.closest('[data-nlkepx]');
        if(kx){ olvas(); const k = x.kep.splice(+kx.dataset.nlkepx, 1)[0]; if(k){ if(ujKep.includes(k)){ ujKep.splice(ujKep.indexOf(k), 1); window.sfNlKep && window.sfNlKep.del(k); } else levettKep.push(k); } rajz(); return; }
        const kn = ev.target.closest('.nl-kep img'); if(kn){ nlKepNez(kn.dataset.nlkep); return; }
        if(ev.target.closest('[data-nltorol]')){
            if(!confirm('Törlöd ezt a bejegyzést?')) return;
            const doc = PRV[nlEvKulcs(e.d.slice(0, 4))]; doc.bej = doc.bej.filter(b => b !== e);
            [...(e.kep || []), ...ujKep].forEach(k => window.sfNlKep && window.sfNlKep.del(k));
            prvMent(nlEvKulcs(e.d.slice(0, 4))); ov.remove(); prvFrissit(); return;
        }
        if(ev.target.closest('[data-nlment]')){
            olvas();
            const hiba = ov.querySelector('[data-nlhiba]');
            if(kepTolt){ hiba.textContent = 'Várj, amíg a fotó feltöltődik.'; return; }
            if(!/^\d{4}-\d{2}-\d{2}$/.test(x.d || '')){ hiba.textContent = 'Add meg a napot.'; return; }
            if(!x.h && !x.tev.length && !x.megj.trim() && !x.cim.trim() && !x.kep.length){ hiba.textContent = 'Válassz hangulatot, vagy írj valamit.'; return; }
            const uj = { id: e ? e.id : prvUjId(), d: x.d, ido: x.ido || '', ...(x.h ? { h: x.h } : {}), tev: x.tev.slice(),
                ...(x.cim.trim() ? { cim: x.cim.trim() } : {}), ...(x.megj.trim() ? { megj: x.megj.trim() } : {}), ...(x.kep.length ? { kep: x.kep.slice() } : {}),
                ...(x.e ? { e: x.e } : {}), ...(x.alv ? { alv: x.alv } : {}), ...(x.lep ? { lep: x.lep } : {}),
                ...(String(x.jo || '').trim() ? { jo: x.jo.trim() } : {}), ...(String(x.akadt || '').trim() ? { akadt: x.akadt.trim() } : {}) };
            const tp = top.filter(t => t.t).map(t => ({ t: t.t, ...(t.k ? { k: true } : {}) })); if(tp.length) uj.top = tp;
            const yUj = uj.d.slice(0, 4), docUj = await nlEv(yUj);
            if(prvHiba.has(nlEvKulcs(yUj)) && !confirm('Az év naplóját most nem sikerült a szerverről betölteni – csak ezen az eszközön mentem. Folytatod?')) return;
            if(e){ const yR = e.d.slice(0, 4); const docR = PRV[nlEvKulcs(yR)]; docR.bej = docR.bej.filter(b => b !== e); if(yR !== yUj) prvMent(nlEvKulcs(yR)); }
            docUj.bej.push(uj); prvMent(nlEvKulcs(yUj));
            nlSzokPipa(uj);
            levettKep.forEach(k => window.sfNlKep && window.sfNlKep.del(k));
            ov.remove(); prvFrissit();
        }
    });
}
// ---- bejegyzés-kártya ----
// Bejegyzés kártyája (idővonalas lista és a napi felugró): fejléc arccal, tevékenység-chipek, a szöveg színes vonallal
const nlNapSzo = h => { const n = NL_HANG_SZO[h] || ''; return n ? n.charAt(0).toUpperCase() + n.slice(1) + (n.split(' ').length > 1 ? '' : ' nap') : 'Bejegyzés'; };
const nlOraP = m => `${Math.floor(m / 60)} ó ${String(m % 60).padStart(2, '0')} p`;
function nlKartya(b, B, sz, napElso){
    const tev = (b.tev || []).map(id => nlTevOf(B, id)).filter(Boolean);
    const cel = napElso && sz ? szAktiv(sz).filter(h => szKesz(sz, h, b.d)) : [];
    const c = NL_SZ[b.h] || '#cbd5e1';
    return `<div class="card nl-k nl-k2${b.id === nlKiv ? ' nl-kiv' : ''}" style="--c:${c}"><button type="button" class="nl-k-fo" data-nlszerk="${esc(b.id)}">
        <span class="nl-k2-f">${b.h ? nlArc(b.h) : '<span class="nl-arc ures"></span>'}<b>${b.h ? esc(nlNapSzo(b.h)) : 'Bejegyzés'}</b>${cel.length ? `<em>· ${cel.length} cél ✓</em>` : ''}${b.ido ? `<small>${esc(b.ido)}</small>` : ''}</span>
        ${tev.length ? `<span class="nl-chipek">${tev.map(t => `<span class="nl-chip">${nlTevIk(t)}${esc(t.n)}</span>`).join('')}</span>` : ''}
        ${b.cim ? `<strong class="nl-k-cim">${esc(b.cim)}</strong>` : ''}${b.megj ? `<span class="nl-szov">${esc(b.megj)}</span>` : ''}
        ${b.jo || b.akadt ? `<span class="nl-k-esti">${b.jo ? `<span><em>Jól ment:</em> ${esc(b.jo)}</span>` : ''}${b.akadt ? `<span><em>Elakadt:</em> ${esc(b.akadt)}</span>` : ''}</span>` : ''}
        ${(b.kep || []).length ? `<span class="nl-k-kepek">${b.kep.map(k => `<span class="nl-kep"><img data-nlkep="${esc(k)}" alt=""></span>`).join('')}</span>` : ''}
        ${b.alv || b.lep || b.e ? `<span class="nl-k-eg">${b.lep ? `<span>🚶 ${Number(b.lep).toLocaleString('hu-HU')}</span>` : ''}${b.alv ? `<span>🌙 ${nlOraP(b.alv)}</span>` : ''}${b.e ? `<span>⚡ ${b.e}/5</span>` : ''}</span>` : ''}
    </button></div>`;
}
// ---- fő nézet ----
const NL_NEZET = [['bej', 'Bejegyzések', 'jegyzet'], ['stat', 'Statisztika', 'attek'], ['naptar', 'Naptár', 'naptar'], ['tev', 'Tevékenységek', 'cimke']];
// Napló és önismeret: a Napló fülsora az Önismeret két fülével (Életkerék, Szabályaim) – ezek az Önismeret oldalt nyitják,
// az Önismeret oldalon pedig ugyanez a fülsor látszik, így oda-vissza lehet lépni.
const NL_OI_FUL = [['oi-kerek', 'Életkerék'], ['oi-szab', 'Szabályaim']];
function nlFulHtml(akt){
    return `<div class="pz-seg2 nl-tabok">${NL_NEZET.filter(([k]) => k !== 'tev' && k !== 'naptar').concat(NL_OI_FUL).map(([k, n]) => `<button type="button" data-nlnez="${k}"${akt === k ? ' class="on"' : ''}>${n}</button>`).join('')}</div>`;
}
document.addEventListener('click', e => {
    const nz = e.target.closest('#page-enaplo [data-nlnez], #page-onismeret [data-nlnez]'); if(!nz) return;
    const k = nz.dataset.nlnez, oiOldal = !!nz.closest('#page-onismeret');
    if(k.startsWith('oi-')){
        oiTab = k.slice(3); store.save('sf_oi_tab', oiTab);
        if(oiOldal) renderOnismeret(); else if(typeof prvMenj === 'function') prvMenj('onismeret');
        return;
    }
    if(!oiOldal) return;   // a Napló saját fülei: a Napló oldal kezelője intézi
    nlNezet = k;
    const a = document.querySelector('.nav a[data-page="enaplo"]'); if(a) a.classList.remove('active');   // különben a menü „már itt vagy”-nak venné
    if(typeof prvMenj === 'function') prvMenj('enaplo');
});
async function renderNaplo(){
    const host = document.getElementById('enaploBody'); if(!host) return;
    if(ezMasNezet()){ host.innerHTML = `<div class="card pv-ures">A napló privát – ránézés módban nem látszik.</div>`; return; }
    if(!host.innerHTML) host.innerHTML = sfVaz();
    if(nlNezet === 'naptar') nlNezet = 'stat';   // a naptár a Statisztika csempéje lett
    const ma = ezMa(); nlHo = nlHo || ma.slice(0, 7);
    const ev = +nlHo.slice(0, 4);
    const [B, sz] = await Promise.all([nlBeall(), prvBetolt('szokasok').catch(() => null)]);
    await Promise.all([nlEv(ev), nlEv(ev - 1), nlEv(+ma.slice(0, 4))]);
    if(!prvLap('enaplo')) return;
    const fej = `<div class="nl-fej"><button type="button" class="nl-lep" data-nlho="-1" aria-label="Előző hónap">‹</button><b>${nlHo.slice(0, 4)}. ${PRV_HO[+nlHo.slice(5, 7) - 1]}</b>
            <button type="button" class="nl-lep" data-nlho="1" aria-label="Következő hónap"${nlHo >= ma.slice(0, 7) ? ' disabled' : ''}>›</button>
            <button type="button" class="nl-ker-g${nlKerNyit ? ' on' : ''}" data-nlkerg aria-label="Keresés"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 11m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M21 21l-5-5"/></svg></button></div>
        ${nlKerNyit ? `<input type="search" class="nl-ker" data-nlker value="${esc(nlKer)}" placeholder="Keresés a jegyzetekben, tevékenységekben…" autocomplete="off">` : ''}`;
    const tabok = nlFulHtml(nlNezet) + `<div class="nl-gombsor"><button type="button" id="nlTevG" class="nl-tev-g${nlNezet === 'tev' ? ' on' : ''}" data-nlnez="${nlNezet === 'tev' ? 'bej' : 'tev'}" title="${nlNezet === 'tev' ? 'Vissza a naplóhoz' : 'Tevékenységek és hangulatnevek'}" aria-label="Tevékenységek"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button><button type="button" id="nlUjG" class="nl-uj-g" data-nluj>+ Új bejegyzés</button></div>`;
    let tart = '';
    if(nlNezet === 'stat') tart = fej + nlStatHtml(B, sz);
    else if(nlNezet === 'naptar') tart = fej + nlNaptarHtml(B);
    else if(nlNezet === 'tev') tart = nlTevHtml(B);
    // Bejegyzések: gépen jobbra állandó panel – a kiválasztott bejegyzés részletei, vagy a hónap összesítője
    else tart = fej + `<div class="nl-ket"><div class="nl-ket-b">${nlBejHtml(B, sz)}</div>${nlPanelHtml(B, sz)}</div>`;
    const gorg = host.querySelector('.nl-ket-b'), gorgT = gorg ? gorg.scrollTop : 0, pGorg = host.querySelector('.nl-p-b'), pGorgT = pGorg ? pGorg.scrollTop : 0;
    host.innerHTML = tabok + tart + sfAlsoHtml({ id: 'nlTobb', cim: 'Napló nézetei', tobbOn: nlNezet === 'tev',
        bal: [['data-nlnez="bej"', 'Bejegyzések', 'jegyzet', nlNezet === 'bej'], ['data-nlnez="stat"', 'Statisztika', 'attek', nlNezet === 'stat']],
        jobb: ['data-nlnez="tev"', 'Tevékenységek', 'cimke', nlNezet === 'tev'], plusz: { attr: 'data-nluj', cim: 'Új bejegyzés' },
        tobb: [['Önismeret', [['data-nlnez="oi-kerek"', 'Életkerék', 'attek', 'és Hawkins-skála', false], ['data-nlnez="oi-szab"', 'Szabályaim', 'jegyzet', 'a hat terület szabályai', false]]],
            ['Továbbiak', [['data-nlimport', 'Daylio-import', 'import', 'mentés vagy CSV'], ['data-nlexport', 'Export', 'jegyzet', 'CSV-be']]]] });
    nlKepTolt(host);
    const g2 = host.querySelector('.nl-ket-b'); if(g2 && gorgT) g2.scrollTop = gorgT;
    const p2 = host.querySelector('.nl-p-b'); if(p2 && pGorgT && nlKivElozo === nlKiv) p2.scrollTop = pGorgT;
    nlKivElozo = nlKiv;
    const ki = host.querySelector('[data-nlker]'); if(ki && nlKerNyit && document.activeElement !== ki && !nlKer) ki.focus();
}
// ---- gépen: jobb oldali panel a Bejegyzések mellett ----
let nlKiv = null, nlKivElozo = null;
const nlPanelAktiv = () => { const p = document.querySelector('#enaploBody .nl-ket-p'); return !!(p && p.getClientRects().length); };
function nlBejId(id){
    for(const k in PRV) if(/^nl\d{4}$/.test(k)){ const b = (PRV[k].bej || []).find(x => x.id === id); if(b) return b; }
    return null;
}
function nlPanelHtml(B, sz){
    const b = nlKiv ? nlBejId(nlKiv) : null; if(nlKiv && !b) nlKiv = null;
    const ora = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    if(!b){
        // a hónap összesítője
        const l = nlEvBej(nlHo.slice(0, 4)).filter(x => x.d.startsWith(nlHo));
        const napok = new Set(l.map(x => x.d)), hl = l.filter(x => x.h), atl = hl.length ? hl.reduce((a, x) => a + x.h, 0) / hl.length : 0;
        const hDb = [0, 0, 0, 0, 0, 0]; hl.forEach(x => hDb[x.h]++);
        const maxH = Math.max(1, ...hDb);
        const tevDb = new Map(); l.forEach(x => (x.tev || []).forEach(id => tevDb.set(id, (tevDb.get(id) || 0) + 1)));
        const top = [...tevDb.entries()].sort((a, b2) => b2[1] - a[1]).slice(0, 6).map(([id, n]) => [nlTevOf(B, id), n]).filter(x => x[0]);
        const cs = (n, v) => `<div class="nl-p-cs"><b>${v}</b><span>${n}</span></div>`;
        return `<aside class="nl-ket-p" aria-label="A hónap összesítője"><div class="nl-p-f"><span class="nl-p-k">${nlHo.slice(0, 4)}. ${PRV_HO[+nlHo.slice(5, 7) - 1]}</span><b>Áttekintés</b>
                <span class="nl-p-tipp">Kattints egy bejegyzésre a részleteihez</span></div>
            <div class="nl-p-b">
                <div class="nl-p-csempek">${cs('Bejegyzés', l.length)}${cs('Kitöltött nap', napok.size)}</div>
                ${hl.length ? `<div class="nl-p-atl">${nlArc(Math.round(atl))}<span><b>${esc(NL_HANG_SZO[Math.round(atl)])}</b><em>átlagos hangulat · ${atl.toFixed(1).replace('.', ',')}</em></span></div>
                <h4 class="nl-p-c">Hangulatok</h4>
                <div class="nl-p-hl">${[5, 4, 3, 2, 1].map(h => `<div>${nlArc(h, 'kicsi')}<span class="sav"><i style="width:${Math.round(hDb[h] / maxH * 100)}%;background:${NL_SZ[h]}"></i></span><em>${hDb[h]}</em></div>`).join('')}</div>` : ''}
                ${top.length ? `<h4 class="nl-p-c">Leggyakoribb tevékenységek</h4><div class="nl-p-tev">${top.map(([t, n]) => `<span>${nlTevIk(t)}${esc(t.n)}<em>${n}</em></span>`).join('')}</div>` : ''}
                ${l.length ? '' : '<p class="nl-p-ures">Ebben a hónapban még nincs bejegyzés.</p>'}
                <button type="button" class="btn primary nl-p-uj" data-nluj>+ Új bejegyzés</button>
            </div></aside>`;
    }
    const dt = ezD(b.d), tev = (b.tev || []).map(id => nlTevOf(B, id)).filter(Boolean);
    const cel = sz ? szAktiv(sz).filter(h => szKesz(sz, h, b.d)) : [];
    const c = NL_SZ[b.h] || '#94a3b8';
    const blokk = (cim, html) => `<section class="nl-p-blokk"><h4 class="nl-p-c">${cim}</h4>${html}</section>`;
    const eg = [b.lep ? `<span>🚶 <b>${Number(b.lep).toLocaleString('hu-HU')}</b></span>` : '', b.alv ? `<span>🌙 <b>${nlOraP(b.alv)}</b></span>` : '', b.e ? `<span>⚡ <b>${b.e}/5</b></span>` : ''].filter(Boolean);
    return `<aside class="nl-ket-p nl-p2" style="--c:${c}" aria-label="A bejegyzés részletei"><div class="nl-p2-fej">${b.h ? nlArc(b.h) : '<span class="nl-arc ures"></span>'}
            <span class="nl-p-cim"><small>${dt.getFullYear()}. ${PZ_HO_ROV[dt.getMonth()]} ${dt.getDate()}., ${PRV_NAP[dt.getDay()]}${b.ido ? ' · ' + esc(b.ido) : ''}</small>
                <b>${b.h ? esc(String(NL_HANG_SZO[b.h] || '').replace(/^./, x => x.toUpperCase())) : 'Bejegyzés'}</b></span>
            <button type="button" class="nl-p-x" data-nlkivx aria-label="Bezárás">×</button></div>
        <div class="nl-p-b">
            ${tev.length ? `<div class="nl-chipek">${tev.map(t => `<span class="nl-chip">${nlTevIk(t)}${esc(t.n)}</span>`).join('')}</div>` : ''}
            ${b.cim ? `<h3 class="nl-p-h">${esc(b.cim)}</h3>` : ''}
            ${b.megj ? `<p class="nl-szov">${esc(b.megj)}</p>` : ''}
            ${b.jo ? blokk('Jól ment', `<p class="nl-p-megj">${esc(b.jo)}</p>`) : ''}
            ${b.akadt ? blokk('Elakadt', `<p class="nl-p-megj">${esc(b.akadt)}</p>`) : ''}
            ${(b.kep || []).length ? `<div class="nl-k-kepek nl-p-kepek">${b.kep.map(k => `<span class="nl-kep"><img data-nlkep="${esc(k)}" alt=""></span>`).join('')}</div>` : ''}
            ${eg.length ? `<div class="nl-p2-eg">❤️ ${eg.join('<i>·</i>')}</div>` : ''}
            ${cel.length ? `<details class="nl-p2-cel" open><summary>${sfIkon('kupa')}<b>${cel.length} cél teljesítve</b><span class="nl-p2-ikk">${cel.slice(0, 4).map(h => `<i>${szIkon(h)}</i>`).join('')}</span></summary>
                <div class="nl-p2-cl">${cel.map(h => `<div><i>${szIkon(h)}</i><span>${esc(h.n)}</span><b>✓</b></div>`).join('')}</div></details>` : ''}
            ${!b.cim && !b.megj && !b.jo && !b.akadt && !tev.length ? '<p class="nl-p-ures">Ehhez a bejegyzéshez nincs szöveg.</p>' : ''}
        </div>
        <div class="nl-p-l"><button type="button" class="btn" data-nlszerk="${esc(b.id)}">Szerkesztés</button><span class="nl-p-tipp2">↑↓ lépkedés</span></div></aside>`;
}
// ↑↓: lépkedés a bejegyzések között, ha a panel látszik
document.addEventListener('keydown', e => {
    if((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || !nlKiv || e.altKey || e.metaKey || e.ctrlKey) return;
    const pg = document.getElementById('page-enaplo'); if(!pg || pg.hidden || !nlPanelAktiv()) return;
    if(e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if([...document.querySelectorAll('.modal-overlay')].some(o => o.getClientRects().length)) return;
    const ids = [...document.querySelectorAll('#enaploBody .nl-ket-b .nl-k-fo[data-nlszerk]')].map(x => x.dataset.nlszerk);
    const i = ids.indexOf(nlKiv), j = i + (e.key === 'ArrowDown' ? 1 : -1); if(i < 0 || j < 0 || j >= ids.length) return;
    e.preventDefault(); nlKiv = ids[j]; renderNaplo().then(() => document.querySelector('#enaploBody .nl-kiv')?.scrollIntoView({ block: 'nearest' }));
});
function nlBejHtml(B, sz){
    const ma = ezMa();
    let lista;
    if(nlKer.trim()){
        const q = nlNorm(nlKer);
        lista = [];
        for(const k in PRV) if(/^nl\d{4}$/.test(k)) for(const b of PRV[k].bej || []){
            const sz2 = nlNorm([b.cim, b.megj, b.jo, b.akadt, NL_HANG_SZO[b.h] || '', ...(b.tev || []).map(id => (nlTevOf(B, id) || {}).n || '')].join(' '));
            if(sz2.includes(q)) lista.push(b);
        }
    } else lista = nlEvBej(nlHo.slice(0, 4)).filter(b => b.d.startsWith(nlHo));
    lista = lista.slice().sort((a, b) => (b.d + (b.ido || '')).localeCompare(a.d + (a.ido || '')));
    const napok = nlNapokBejjel(), utolso = [...napok].sort().pop();
    const ota = utolso ? Math.round((ezD(ma) - ezD(utolso)) / 864e5) : null;
    // idővonal: bal oldalt a nap, egy függőleges vonal a hangulat színű ponttal, mellette a nap bejegyzései
    const napLista = []; lista.forEach(b => { const u = napLista[napLista.length - 1]; if(u && u.d === b.d) u.l.push(b); else napLista.push({ d: b.d, l: [b] }); });
    const maMost = !nlKer.trim() && nlHo === ma.slice(0, 7) && !napok.has(ma);
    let hoUtolso = '';
    const sorok = napLista.map(n => {
        const dt = ezD(n.d), ho = n.d.slice(0, 7), hoFej = ho !== hoUtolso && (nlKer.trim() || hoUtolso); hoUtolso = ho;
        const h = Math.round(nlNapH(n.d));
        return `${hoFej ? `<div class="nl-tv-ho">${ho.slice(0, 4)}. ${PRV_HO[+ho.slice(5, 7) - 1]}</div>` : ''}<div class="nl-tv-sor${n.d === ma ? ' ma' : ''}"><div class="nl-tv-d"><b>${dt.getDate()}</b><small>${n.d === ma ? 'MA' : PRV_NAP[dt.getDay()].slice(0, 3).toUpperCase()}</small></div>
            <div class="nl-tv-v"><i style="background:${NL_SZ[h] || '#cbd5e1'}"></i></div><div class="nl-tv-k">${n.l.map((b, k) => nlKartya(b, B, sz, k === 0)).join('')}</div></div>`;
    }).join('');
    return `${nlKer.trim() ? '' : `<p class="nl-ota">${ota == null ? 'Még nincs bejegyzésed.' : ota === 0 ? 'Ma már írtál – szép! ✓' : `${ota} nap a legutóbbi bejegyzés óta`}</p>`}
        <div class="nl-tv">${maMost ? `<div class="nl-tv-sor ma"><div class="nl-tv-d"><b>${+ma.slice(8)}</b><small>MA</small></div><div class="nl-tv-v"><i class="ures"></i></div>
            <div class="nl-tv-k"><button type="button" class="nl-tv-uj" data-nluj><span>+</span><b>Milyen napod volt?</b><em>Ma még nem írtál</em></button></div></div>` : ''}${sorok}</div>
        ${lista.length ? '' : `<div class="card pv-ures">${nlKer.trim() ? 'Nincs találat.' : 'Ebben a hónapban még nincs bejegyzés.'}</div>`}`;
}
// ---- naptár ----
function nlNaptarHtml(B){
    const ma = ezMa(), [y, m] = nlHo.split('-').map(Number), hossz = new Date(y, m, 0).getDate();
    const honap = Array.from({ length: hossz }, (_, i) => `${nlHo}-${String(i + 1).padStart(2, '0')}`);
    const elso = ezNapIdx(honap[0]);
    const cellak = Array.from({ length: elso }, () => '<span class="nl-c ures"></span>').join('') + honap.map(s => {
        const h = Math.round(nlNapH(s)), db = nlNapBej(s).length;
        return `<button type="button" class="nl-c${s === ma ? ' ma' : ''}${s > ma ? ' jovo' : ''}" data-nlnap="${s}"${s > ma ? ' disabled' : ''}>${h ? nlArc(h, 'kicsi') : db ? '<span class="nl-arc kicsi ures"></span>' : '<span class="nl-ures-kor"></span>'}<b>${+s.slice(8)}</b></button>`;
    }).join('');
    const db = honap.filter(s => nlNapBej(s).length).length;
    return `<section class="card pv-kartya nl-naptar"><div class="nl-racs">${EZ_NAP_R.map(x => `<span class="nl-nap">${x}</span>`).join('')}${cellak}</div>
        <p class="pv-megj" style="text-align:center">${db} kitöltött nap ebben a hónapban · egy napra koppintva megnyílik vagy újat írhatsz</p></section>`;
}
function nlNapLap(s){
    const l = nlNapBej(s);
    if(!l.length) return nlSzerk(null, { d: s });
    if(l.length === 1) return nlSzerk(l[0].id);
    prvBetolt('naplo').then(B => {
        const ov = document.createElement('div'); ov.className = 'modal-overlay';
        ov.innerHTML = `<div class="modal pv-modal"><div class="modal-head"><h3>${esc(prvDatumSzo(s))}</h3><button class="modal-x" data-nlx>&times;</button></div>
            <div class="modal-body">${l.map(b => nlKartya(b, B, null, false)).join('')}</div>
            <div class="modal-foot"><button class="pv-ment" data-nlujnap>+ Új bejegyzés erre a napra</button></div></div>`;
        document.body.appendChild(ov); nlKepTolt(ov);
        ov.addEventListener('click', e => {
            if(e.target === ov || e.target.closest('[data-nlx]')) return ov.remove();
            const k = e.target.closest('[data-nlszerk]'); if(k){ ov.remove(); nlSzerk(k.dataset.nlszerk); return; }
            if(e.target.closest('[data-nlujnap]')){ ov.remove(); nlSzerk(null, { d: s }); }
        });
    });
}
// ---- statisztika ----
// Mi tesz jót? Az elmúlt 90 nap (a veg napig) hangulata tényezőnként: vele és nélküle (átlag és a jó/király napok aránya).
function nlHatasok(B, sz, veg){
    const tol = ezPlusz(veg, -89);
    const minta = []; for(let s = tol; s <= veg; s = ezPlusz(s, 1)){ const h = nlNapH(s); if(h) minta.push(s); }
    const napTev = s => new Set(nlNapBej(s).flatMap(b => b.tev || []));
    const edzett = s => { const sv = typeof ezSvNap === 'function' ? ezSvNap(s) : null; if(sv && (sv.extra.length || [...sv.par.values()].some(p => p.akt.length))) return true;
        return ezNapLista(s).some(e => e.sport !== 'pih' && (ezAll(e, s) === 'ok' || ezAll(e, s) === 'resz')); };
    const szokArany = s => { if(!sz) return null; const a = szNapiAllas(sz, s); return a.es ? a.kesz / a.es : null; };
    const kv = PRV.konyvek;
    const alvas = s => { const a = nlNapAlv(s); return a ? a >= 420 : null; };
    const vizes = s => { const v = nlNapViz(s); return v ? v >= NL_VIZ_CEL : null; };
    const TENY = [
        ...B.tev.map(t => [`${t.ik || ''} ${t.n}`, s => napTev(s).has(t.id)]),
        // az egyes szokások: csak azokon a napokon számít, amikor esedékes volt
        ...(sz ? szAktiv(sz).map(h => [`✓ ${h.n}`, s => szEsedekes(h, s) ? szKesz(sz, h, s) : null, h.n]) : []),
        ['Edzés (Strava / napló)', edzett],
        ['Célok legalább 80%-a', s => { const a = szokArany(s); return a == null ? null : a >= 0.8; }],
        ['Olvasás', s => !!kv && kvLista(kv).some(k => (k.naplo || {})[s] > 0)],
        ['Legalább 7 óra alvás', alvas],
        [`Legalább ${NL_VIZ_CEL} pohár víz`, vizes],
    ];
    const jo = l => l.length ? l.filter(h => h >= 4).length / l.length : 0;
    const ki = TENY.map(([nev, f, szokas]) => { const a = [], b = []; for(const s of minta){ const v = f(s); if(v === true) a.push(nlNapH(s)); else if(v === false) b.push(nlNapH(s)); }
        return a.length >= 3 && b.length >= 3 ? { nev, szokas, a: nlAtlag(a), b: nlAtlag(b), n: a.length, joA: jo(a), joB: jo(b) } : null; }).filter(Boolean).sort((p, q) => (q.a - q.b) - (p.a - p.b));
    ki.napok = minta.length; return ki;
}
// „Amikor sportoltál, a napjaid 78%-a jó vagy király volt (nélküle 41%).”
function nlHatasMondat(r){
    const nev = r.nev.replace(/^[^\p{L}\d]+/u, '').trim();
    return `Amikor <b>${esc(nev)}</b> ${r.szokas ? 'megvolt' : 'szerepelt a napodban'}, a napjaid <b>${Math.round(r.joA * 100)}%</b>-a jó vagy király volt <span>(nélküle ${Math.round(r.joB * 100)}%)</span>.`;
}
function nlStatHtml(B, sz){
    const ma = ezMa(), [y, m] = nlHo.split('-').map(Number), hossz = new Date(y, m, 0).getDate();
    const honap = Array.from({ length: hossz }, (_, i) => `${nlHo}-${String(i + 1).padStart(2, '0')}`);
    const hoBej = nlEvBej(nlHo.slice(0, 4)).filter(b => b.d.startsWith(nlHo));
    const kartya = (cim, al, belso, cls) => `<section class="card pv-kartya nl-st ${cls || ''}"><h4 class="pv-cim">${cim}</h4>${al ? `<p class="nl-st-al">${al}</p>` : ''}${belso}</section>`;
    // 1. sorozat
    const napok = nlNapokBejjel(), sor = nlSorozat(napok);
    const ot = [4,3,2,1,0].map(i => ezPlusz(ma, -i));
    const sorHtml = `<div class="nl-sor">${ot.map(s => `<span class="${napok.has(s) ? 'on' : ''}"><i>${napok.has(s) ? '✓' : s === ma ? '?' : '+'}</i><em>${s === ma ? 'Ma' : EZ_NAP_R[ezNapIdx(s)]}</em></span>`).join('')}
        <b class="nl-sor-sz">${sor.most}</b></div><p class="nl-sor-leg">${sfIkon('kupa')} Leghosszabb sorozat: <b>${sor.leg} nap</b></p>`;
    // 2. hangulatgrafikon
    const W = 340, H = 170, BAL = 26, ALUL = 22, FENT = 8;
    const xp = i => BAL + (W - BAL - 6) * (hossz > 1 ? i / (hossz - 1) : 0.5), yp = h => FENT + (H - FENT - ALUL) * (5 - h) / 4;
    const pontok = honap.map((s, i) => ({ s, i, h: nlNapH(s) })).filter(p => p.h);
    const tevNapok = nlStatTev ? new Set(hoBej.filter(b => (b.tev || []).includes(nlStatTev)).map(b => b.d)) : null;
    const graf = `<svg class="nl-graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Hangulat a hónap napjain">
        ${[5,4,3,2,1].map(h => `<line x1="${BAL}" x2="${W - 4}" y1="${yp(h)}" y2="${yp(h)}" class="nl-graf-r"/><circle cx="10" cy="${yp(h)}" r="7" fill="${NL_SZ[h]}"/>`).join('')}
        ${nlGrafTip === 'oszlop' ? pontok.map(p => { const bw = Math.max(3, (W - BAL - 6) / hossz - 3); return `<rect x="${xp(p.i) - bw / 2}" y="${yp(p.h)}" width="${bw}" height="${H - ALUL - yp(p.h)}" rx="2" fill="${NL_SZ[Math.round(p.h)]}"><title>${esc(prvDatumSzo(p.s))}: ${nlSzam(p.h)}</title></rect>`; }).join('')
            : `${pontok.length > 1 ? `<path d="${pontok.map((p, j) => (j ? 'L' : 'M') + xp(p.i).toFixed(1) + ',' + yp(p.h).toFixed(1)).join(' ')}" class="nl-graf-v"/>` : ''}
               ${pontok.map(p => `<circle cx="${xp(p.i).toFixed(1)}" cy="${yp(p.h).toFixed(1)}" r="4" fill="${NL_SZ[Math.round(p.h)]}" stroke="#fff" stroke-width="1.5"><title>${esc(prvDatumSzo(p.s))}: ${esc(NL_HANG_SZO[Math.round(p.h)])} (${nlSzam(p.h)})</title></circle>`).join('')}`}
        ${tevNapok ? honap.map((s, i) => tevNapok.has(s) ? `<circle cx="${xp(i).toFixed(1)}" cy="${H - ALUL + 6}" r="3" fill="#7c3aed"/>` : '').join('') : ''}
        ${honap.map((s, i) => (i % 2 === 0 || hossz < 16) ? `<text x="${xp(i).toFixed(1)}" y="${H - 2}" class="nl-graf-x" text-anchor="middle">${i + 1}</text>` : '').join('')}
    </svg>
    <div class="nl-graf-ve"><span class="pz-seg2"><button type="button" data-nlgraf="vonal"${nlGrafTip === 'vonal' ? ' class="on"' : ''}>Vonal</button><button type="button" data-nlgraf="oszlop"${nlGrafTip === 'oszlop' ? ' class="on"' : ''}>Oszlop</button></span>
        <select data-nlstattev aria-label="Tevékenység kiemelése"><option value="">Tevékenység kiemelése…</option>${B.tev.map(t => `<option value="${esc(t.id)}"${nlStatTev === t.id ? ' selected' : ''}>${esc((t.ik || '') + ' ' + t.n)}</option>`).join('')}</select></div>
    ${tevNapok ? `<p class="nl-st-al">A lila pontok: azok a napok, amikor ${esc((nlTevOf(B, nlStatTev) || {}).n || '')} volt.</p>` : ''}`;
    // 3. hangulatszámláló
    const db = [0, 0, 0, 0, 0, 0]; hoBej.forEach(b => { if(b.h) db[b.h]++; });
    const ossz = db.reduce((a, b) => a + b, 0);
    let szog = 0;
    const R = 70, CX = 90, CY = 86;
    const ivek = ossz ? [5,4,3,2,1].map(h => { if(!db[h]) return ''; const a0 = Math.PI * (1 - szog / ossz), a1 = Math.PI * (1 - (szog + db[h]) / ossz); szog += db[h];
        const p = a => [CX + R * Math.cos(a), CY - R * Math.sin(a)];
        const [x0, y0] = p(a0), [x1, y1] = p(a1);
        return `<path d="M${x0.toFixed(1)},${y0.toFixed(1)} A${R},${R} 0 0 1 ${x1.toFixed(1)},${y1.toFixed(1)}" stroke="${NL_SZ[h]}" stroke-width="22" fill="none"><title>${esc(NL_HANG_SZO[h])}: ${db[h]}</title></path>`; }).join('') : '';
    const szamlalo = `<div class="nl-szaml"><svg viewBox="0 0 180 100" class="nl-szaml-iv"><path d="M20,86 A70,70 0 0 1 160,86" stroke="#eef0f3" stroke-width="22" fill="none"/>${ivek}<text x="90" y="84" text-anchor="middle" class="nl-szaml-n">${ossz}</text></svg>
        <div class="nl-szaml-l">${[5,4,3,2,1].map(h => `<span>${nlArc(h, 'kicsi')}<b>${db[h]}</b><em>${esc(NL_HANG_SZO[h])}</em></span>`).join('')}</div></div>`;
    // 4. tevékenységek a hónapban
    const tdb = new Map(); hoBej.forEach(b => (b.tev || []).forEach(id => tdb.set(id, (tdb.get(id) || 0) + 1)));
    const tl = [...tdb.entries()].map(([id, n]) => [nlTevOf(B, id), n]).filter(([t]) => t).sort((a, b) => b[1] - a[1]);
    const tevHtml = tl.length ? `<div class="nl-tevdb">${(nlTevMind ? tl : tl.slice(0, 15)).map(([t, n]) => `<span>${nlTevIk(t).replace('</i>', `<b>${n}</b></i>`)}<em>${esc(t.n)}</em></span>`).join('')}</div>
        ${tl.length > 15 ? `<button type="button" class="pv-link" data-nltevmind>${nlTevMind ? 'Kevesebb' : `Mind a ${tl.length} megjelenítése`}</button>` : ''}` : '<p class="pv-megj">Ebben a hónapban még nem jelöltél tevékenységet.</p>';
    // 5. átlagos napi hangulat a hét napjain
    const hetL = [[], [], [], [], [], [], []];
    honap.forEach(s => { const h = nlNapH(s); if(h) hetL[ezNapIdx(s)].push(h); });
    const hetHtml = `<div class="nl-het">${hetL.map((l, i) => { const a = nlAtlag(l); return `<span><i style="height:${a ? Math.max(8, a / 5 * 100) : 0}%;background:${a ? NL_SZ[Math.round(a)] : 'transparent'}" title="${a ? nlSzam(a) : 'nincs adat'}"></i><b>${a ? nlSzam(a) : '–'}</b><em>${EZ_NAP_R[i]}</em></span>`; }).join('')}</div>`;
    // 6. gyakran együtt
    const gy = new Map(); hoBej.filter(b => b.h === nlStatHang).forEach(b => (b.tev || []).forEach(id => gy.set(id, (gy.get(id) || 0) + 1)));
    const gyl = [...gy.entries()].map(([id, n]) => [nlTevOf(B, id), n]).filter(([t]) => t).sort((a, b) => b[1] - a[1]).slice(0, 10);
    const gyHtml = `<div class="nl-gy-hang">${[5,4,3,2,1].map(h => `<button type="button" data-nlstathang="${h}" class="${nlStatHang === h ? 'on' : ''}" style="--c:${NL_SZ[h]}">${nlArc(h, 'kicsi')}<span>${esc(NL_HANG_SZO[h])} (${db[h]}×)</span></button>`).join('')}</div>
        ${gyl.length ? `<div class="nl-tevdb">${gyl.map(([t, n]) => `<span>${nlTevIk(t).replace('</i>', `<b>${n}</b></i>`)}<em>${esc(t.n)}</em></span>`).join('')}</div>` : `<p class="pv-megj">Ilyen hangulatú bejegyzés ebben a hónapban nincs tevékenységgel.</p>`}`;
    // 7. mi tesz jót? (90 nap, a hónap végéig)
    const veg = honap[hossz - 1] < ma ? honap[hossz - 1] : ma;
    const eredm = nlHatasok(B, sz, veg);
    const mutat = eredm.length > 10 ? [...eredm.slice(0, 6), ...eredm.slice(-4)] : eredm;
    const jotHtml = mutat.length ? `${eredm[0] && eredm[0].a - eredm[0].b >= 0.3 ? `<p class="nl-tipp">${nlHatasMondat(eredm[0])}</p>` : ''}
        <div class="nl-teny">${mutat.map(r => { const k = r.a - r.b; return `<div class="nl-t-sor"><span class="n">${esc(r.nev.trim())}<em>${r.n} nap · ${Math.round(r.joA * 100)}% jó nap (nélküle ${Math.round(r.joB * 100)}%)</em></span>
            <span class="nl-hatas"><i class="${k >= 0 ? 'poz' : 'neg'}" style="width:${Math.min(50, Math.abs(k) / 2 * 50)}%"></i></span><b class="${k >= 0 ? 'poz' : 'neg'}">${k >= 0 ? '+' : '−'}${nlSzam(Math.abs(k))}</b></div>`; }).join('')}</div>`
        : `<p class="pv-megj">Pár hét kitöltés után itt látod, mi emeli és mi húzza le a hangulatodat (tevékenységek, edzés, célok, olvasás, alvás). Egy tényezőhöz legalább 3–3 nap kell vele és nélküle.</p>`;
    // 8. hangulatstabilitás
    const napiH = honap.map(nlNapH).filter(Boolean);
    const kul = napiH.slice(1).map((h, i) => Math.abs(h - napiH[i]));
    const stab = kul.length ? Math.round(100 * (1 - nlAtlag(kul) / 4)) : null;
    const stabHtml = stab == null ? '<p class="pv-megj">Legalább két kitöltött nap kell hozzá.</p>'
        : `<div class="nl-stab"><span><b>${stab}</b><em>100</em></span><div class="nl-stab-sav">${kul.map(k => `<i style="height:${Math.max(6, k / 4 * 100)}%"></i>`).join('')}</div></div>`;
    // 9. év pixelekben
    const ep = nlEvPix || +ma.slice(0, 4), epBej = nlEvBej(String(ep));
    const epNap = new Map(); epBej.forEach(b => { if(b.h){ const l = epNap.get(b.d) || []; l.push(b.h); epNap.set(b.d, l); } });
    const pix = Array.from({ length: 12 }, (_, mi) => `<div class="nl-pix-sor"><em>${PZ_HO_ROV[mi].replace('.', '')}</em>${Array.from({ length: 31 }, (_, di) => {
        const s = `${ep}-${String(mi + 1).padStart(2, '0')}-${String(di + 1).padStart(2, '0')}`, ok = di < new Date(ep, mi + 1, 0).getDate(), l = epNap.get(s);
        return `<i class="${ok ? '' : 'nincs'}"${l ? ` style="background:${NL_SZ[Math.round(nlAtlag(l))]}" title="${s}: ${esc(NL_HANG_SZO[Math.round(nlAtlag(l))])}"` : ''}></i>`; }).join('')}</div>`).join('');
    const pixHtml = `<div class="nl-pix-fej"><button type="button" class="nl-lep" data-nlpix="-1">‹</button><b>${ep}</b><button type="button" class="nl-lep" data-nlpix="1"${ep >= +ma.slice(0, 4) ? ' disabled' : ''}>›</button></div><div class="nl-pix">${pix}</div>`;
    // 10. alvás és víz a hónapban
    const alvL = honap.map(nlNapAlv), vizL = honap.map(nlNapViz), lepL = honap.map(s => Math.max(nlEg(s).lep || 0, ...nlNapBej(s).map(b => b.lep || 0)));
    const alvV = alvL.filter(Boolean), vizV = vizL.filter(Boolean), lepV = lepL.filter(Boolean);
    const egHtml = !alvV.length && !vizV.length && !lepV.length ? '<p class="pv-megj">A Ma oldal Egészség kártyáján rögzítheted az alvást és a megivott vizet – itt látod majd a havi képet és a hangulattal való kapcsolatát.</p>' : (() => {
        const GW = 340, GH = 120, GB = 6, GA = 18, maxA = Math.max(600, ...alvV), bw = (GW - GB * 2) / hossz;
        const gy = v => GH - GA - (GH - GA - 6) * v / maxA;
        const oszl = alvL.map((v, i) => v ? `<rect x="${(GB + i * bw + 1).toFixed(1)}" y="${gy(v).toFixed(1)}" width="${Math.max(2, bw - 2).toFixed(1)}" height="${(GH - GA - gy(v)).toFixed(1)}" rx="2" class="${v >= 420 ? 'ok' : 'keves'}"><title>${esc(prvDatumSzo(honap[i]))}: ${nlOraSzo(v)}${vizL[i] ? ' · ' + vizL[i] + ' pohár víz' : ''}</title></rect>` : '').join('');
        const vizP = vizL.map((v, i) => v ? `<circle cx="${(GB + i * bw + bw / 2).toFixed(1)}" cy="${GH - 6}" r="${v >= NL_VIZ_CEL ? 3.2 : 2.2}" class="viz${v >= NL_VIZ_CEL ? ' meg' : ''}"><title>${esc(prvDatumSzo(honap[i]))}: ${v} pohár víz</title></circle>` : '').join('');
        const hA = [], hB = []; honap.forEach((s, i) => { const h = nlNapH(s); if(h && alvL[i]) (alvL[i] >= 420 ? hA : hB).push(h); });
        return `<div class="nl-eg-kpi"><span><b>${alvV.length ? nlOraSzo(nlAtlag(alvV)) : '—'}</b><em>átlag alvás · ${alvV.length} nap</em></span>
                <span><b>${vizV.length ? nlSzam(nlAtlag(vizV)) : '—'}</b><em>pohár víz naponta · ${vizV.filter(v => v >= NL_VIZ_CEL).length} napon megvolt</em></span>
                ${lepV.length ? `<span><b>${Math.round(nlAtlag(lepV)).toLocaleString('hu-HU')}</b><em>lépés naponta</em></span>` : ''}</div>
            ${alvV.length ? `<svg class="nl-eg-graf" viewBox="0 0 ${GW} ${GH}" role="img" aria-label="Alvás a hónap napjain"><line x1="${GB}" x2="${GW - GB}" y1="${gy(420).toFixed(1)}" y2="${gy(420).toFixed(1)}" class="h7"/>
                <text x="${GW - GB}" y="${(gy(420) - 4).toFixed(1)}" text-anchor="end" class="h7t">7 óra</text>${oszl}${vizP}</svg>` : ''}
            ${hA.length && hB.length ? `<p class="nl-tipp">Hangulat 7+ óra alvás után: <b>${nlSzam(nlAtlag(hA))}</b> · kevesebb után: <b>${nlSzam(nlAtlag(hB))}</b></p>` : ''}`;
    })();
    // felső számsor, mint a Pénzügyek áttekintésénél: bejegyzések, átlagos hangulat, sorozat, stabilitás
    const eloHo = pzHoLep(nlHo, -1), eloBej = nlEvBej(eloHo.slice(0, 4)).filter(x => x.d.startsWith(eloHo));
    const hAtl = l => nlAtlag(l.filter(x => x.h).map(x => x.h)), atlMost = hAtl(hoBej), atlElo = hAtl(eloBej);
    const kpiV = (d, szo) => `<em class="${d > 0 ? 'nl-kpi-jo' : d < 0 ? 'nl-kpi-rossz' : 'nl-kpi-sz'}">${d > 0 ? '▲' : d < 0 ? '▼' : '='} ${szo}</em>`;
    const kpi = (cim, ertek, al) => `<section class="nl-kpi"><span>${cim}</span><b>${ertek}</b>${al}</section>`;
    const kpiSor = `<div class="nl-kpik">
        ${kpi('Bejegyzések', hoBej.length, eloBej.length ? kpiV(hoBej.length - eloBej.length, `${Math.abs(hoBej.length - eloBej.length)} az előző hónaphoz`) : '<em class="nl-kpi-sz">ebben a hónapban</em>')}
        ${kpi('Átlagos hangulat', atlMost ? `${nlArc(Math.round(atlMost), 'kicsi')} ${nlSzam(atlMost)}` : '—', atlMost && atlElo ? kpiV(Math.round((atlMost - atlElo) * 10), `${nlSzam(Math.abs(atlMost - atlElo))} az előzőhöz`) : `<em class="nl-kpi-sz">${atlMost ? esc(NL_HANG_SZO[Math.round(atlMost)]) : 'nincs adat'}</em>`)}
        ${kpi('Sorozat', `${sor.most} nap`, `<em class="nl-kpi-sz">leghosszabb: ${sor.leg} nap</em>`)}
        ${kpi('Stabilitás', stab == null ? '—' : `${stab}<small>/100</small>`, `<em class="nl-kpi-sz">${stab == null ? 'két kitöltött nap kell' : stab >= 75 ? 'kiegyensúlyozott' : stab >= 55 ? 'hullámzó' : 'nagyon hullámzó'}</em>`)}
    </div>`;
    return `${window.evTortenetGomb ? `<div class="et-indito-sor">${evTortenetGomb('naplo')}${evTortenetGomb('mind').replace('<b>Az éved: ', '<b>Minden modul: ')}</div>` : ''}${kpiSor}<div class="nl-st-racs">
        ${nlNaptarHtml(B).replace('class="card pv-kartya nl-naptar">', 'class="card pv-kartya nl-st nl-naptar"><h4 class="pv-cim">Naptár</h4>')}
        ${kartya('Hangulatgrafikon', 'A nap átlagos hangulata a hónapban', graf, 'szeles')}
        ${kartya('Hangulatszámláló', `${ossz} bejegyzés a hónapban`, szamlalo)}
        ${kartya('Tevékenységek', 'Hányszor jelölted a hónapban', tevHtml)}
        ${kartya('Átlagos napi hangulat', 'A hét napjain, ebben a hónapban', hetHtml)}
        ${kartya('Gyakran együtt', 'Melyik hangulatnál mit csináltál a legtöbbször', gyHtml)}
        ${kartya('Mi tesz jót?', `Átlagos hangulat vele és nélküle · az elmúlt 90 nap (${eredm.napok} nap)`, jotHtml, 'szeles teljes')}
        ${kartya('Alvás és víz', 'Oszlop: alvás (lila = legalább 7 óra) · pont: víz (kék = megvolt a napi cél)', egHtml, 'szeles')}
        ${kartya('Év pixelekben', 'Minden nap egy kocka a hangulata színével', pixHtml, 'szeles teljes')}
    </div>`;
}
// ---- tevékenységek és hangulatnevek kezelése ----
function nlTevHtml(B){
    const csop = [...B.csop, { id: '', n: 'Csoport nélkül' }];
    return `<section class="card pv-kartya"><h4 class="pv-cim">Hangulatok nevei</h4>
            <div class="nl-hnev">${[5,4,3,2,1].map(h => `<label>${nlArc(h, 'kicsi')}<input type="text" data-nlhnev="${h}" value="${esc(NL_HANG_SZO[h])}" maxlength="20"></label>`).join('')}</div></section>
        ${csop.map(c => { const l = B.tev.filter(t => (t.cs || '') === c.id || (!c.id && !B.csop.some(g => g.id === t.cs))); if(!c.id && !l.length) return '';
            return `<section class="card pv-kartya nl-tcs"><h4 class="pv-cim">${c.id ? `<input type="text" class="nl-csnev" data-nlcsnev="${esc(c.id)}" value="${esc(c.n)}" maxlength="30" aria-label="Csoport neve">` : esc(c.n)}
                ${c.id ? `<button type="button" class="pv-link nl-csdel" data-nlcsdel="${esc(c.id)}">Csoport törlése</button>` : ''}</h4>
                ${l.map(t => `<div class="nl-tsor"><input type="text" class="nl-tik" data-nltik="${esc(t.id)}" value="${esc(t.ik || '')}" maxlength="4" aria-label="Ikon (emoji)">
                    <input type="text" class="nl-tnev" data-nltnev="${esc(t.id)}" value="${esc(t.n)}" maxlength="30" aria-label="Név">
                    <select data-nltcs="${esc(t.id)}" aria-label="Csoport">${B.csop.map(g => `<option value="${esc(g.id)}"${g.id === t.cs ? ' selected' : ''}>${esc(g.n)}</option>`).join('')}<option value=""${!B.csop.some(g => g.id === t.cs) ? ' selected' : ''}>—</option></select>
                    <button type="button" class="em-es-x" data-nltdel="${esc(t.id)}" aria-label="Törlés">×</button></div>`).join('')}
                <button type="button" class="pv-link" data-nltevuj2="${esc(c.id)}">+ Tevékenység ide</button></section>`; }).join('')}
        <div class="nl-tev-gombok"><button type="button" class="btn" data-nlcsuj>+ Új csoport</button><button type="button" class="btn" data-nlimport>Daylio-import</button><button type="button" class="btn" data-nlexport>Export CSV-be</button></div>`;
}
// ---- export ----
async function nlExport(){
    const B = await nlBeall(), ma = ezMa();
    const evek = []; for(let y = +ma.slice(0, 4); y >= +ma.slice(0, 4) - 10; y--) evek.push(y);
    await Promise.all(evek.map(nlEv));
    const sorok = [['datum', 'ido', 'hangulat', 'hangulat_szint', 'tevekenysegek', 'cim', 'jegyzet', 'alvas_perc', 'lepes', 'energia', 'jol_ment', 'elakadt']];
    const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    evek.flatMap(y => nlEvBej(String(y))).sort((a, b) => (a.d + a.ido).localeCompare(b.d + b.ido)).forEach(b => sorok.push([b.d, b.ido || '', b.h ? NL_HANG_SZO[b.h] : '', b.h || '',
        (b.tev || []).map(id => (nlTevOf(B, id) || {}).n || '').filter(Boolean).join(' | '), b.cim || '', b.megj || '', b.alv || '', b.lep || '', b.e || '', b.jo || '', b.akadt || '']));
    const blob = new Blob(['﻿' + sorok.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `naplo-${ma}.csv`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
// ---- Daylio-import ----
// Két forrás: a Daylio biztonsági mentése (.daylio – ZIP, benne base64-es JSON,
// fotókkal), vagy a CSV-export. A mentésben a célok és a teljesítéseik is benne
// vannak – ezek a Szokásokba kerülnek. A hónapok a Daylio-ban 0-tól számozódnak;
// ezt a "createdAt"/"datetime" időbélyegekből ellenőrizzük.
const NL_DAYLIO_HANG = { 1: 5, 2: 4, 3: 3, 4: 2, 5: 1 };            // mood_group_id → szint
const NL_HANG_TIPP = n => { const s = nlNorm(n); return /kiraly|rad|szuper|nagyszer|fantaszt/.test(s) ? 5 : /^jo|good|^ok/.test(s) ? 4 : /meh|semleges|kozepes|atlag/.test(s) ? 3 : /vacak|bad|rossz/.test(s) ? 2 : /szorny|awful|borzaszt|pocsek/.test(s) ? 1 : 0; };
const nlB64Szoveg = b64 => { const bin = atob(String(b64).replace(/\s+/g, '')); const u = new Uint8Array(bin.length); for(let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder('utf-8').decode(u); };
const nlHtmlSzoveg = s => String(s || '').replace(/<li[^>]*>/gi, '\n• ').replace(/<\/li>/gi, '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|ul|ol|h\d)>/gi, '\n').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .split('\n').map(x => x.trim()).filter(x => x !== '•').join('\n').replace(/\n{3,}/g, '\n\n').trim();
const nlDs = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function nlHonapAlap(l){
    // l: [{ month, ts }] – eldönti, hogy a hónap 0-tól vagy 1-től számozódik.
    let n0 = 0, n1 = 0;
    for(const x of l){ if(x.ts){ const m = new Date(x.ts).getMonth(); if(m === x.month) n0++; else if(m === x.month - 1) n1++; } if(x.month === 0) n0 += 5; if(x.month === 12) n1 += 5; }
    return n1 > n0 ? 1 : 0;
}
async function nlDaylioBont(f){
    const buf = await f.arrayBuffer(), u = new Uint8Array(buf);
    const nev = String(f.name || '').toLowerCase();
    // CSV
    if(/\.csv$/.test(nev) || (u[0] !== 0x50 && /full_date|mood/.test(new TextDecoder('utf-8').decode(u.slice(0, 400))))){
        let szoveg = new TextDecoder('utf-8').decode(u);
        const { sorok } = pzCsvSorok(szoveg);
        const fej = (sorok[0] || []).map(h => nlNorm(h));
        const o = k => fej.indexOf(k);
        const iD = o('full_date') >= 0 ? o('full_date') : o('date'), iT = o('time'), iM = o('mood'), iA = o('activities'), iC = o('note_title'), iN = o('note');
        if(iD < 0 || iM < 0) throw new Error('Ez nem Daylio CSV (hiányzik a dátum vagy a hangulat oszlop).');
        const bej = [];
        for(const r of sorok.slice(1)){
            const d = String(r[iD] || '').trim(); if(!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
            let t = String(iT >= 0 ? r[iT] || '' : '').trim();
            const pm = /pm/i.test(t), am = /am/i.test(t); t = t.replace(/\s*[ap]\.?m\.?/i, '');
            let [hh, mm] = t.split(':').map(x => parseInt(x, 10)); if(isNaN(hh)) hh = 21; if(isNaN(mm)) mm = 0;
            if(pm && hh < 12) hh += 12; if(am && hh === 12) hh = 0;
            bej.push({ d, ido: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, hNev: String(r[iM] || '').trim(),
                tev: String(iA >= 0 ? r[iA] || '' : '').split('|').map(x => x.trim()).filter(Boolean), cim: iC >= 0 ? nlHtmlSzoveg(r[iC]) : '', megj: iN >= 0 ? nlHtmlSzoveg(r[iN]) : '', kep: [] });
        }
        return { tipus: 'csv', bej, celok: [], tevCsop: {}, hangNevek: {}, fotok: null };
    }
    // .daylio mentés: ZIP (benne "backup.daylio"), vagy régi változatban maga a base64.
    let json = null, fajlok = [];
    if(u[0] === 0x50 && u[1] === 0x4b){
        if(typeof window.sfUnzip !== 'function') throw new Error('A ZIP-kibontó nem érhető el.');
        fajlok = await window.sfUnzip(buf);
        const fo = fajlok.find(x => /backup\.daylio$/i.test(x.name)) || fajlok.find(x => !/\.(jpe?g|png|webp|heic)$/i.test(x.name) && x.data.length > 100);
        if(!fo) throw new Error('A ZIP-ben nincs Daylio-mentés.');
        const sz = new TextDecoder('utf-8').decode(fo.data).trim();
        json = JSON.parse(sz.startsWith('{') ? sz : nlB64Szoveg(sz));
    } else {
        const sz = new TextDecoder('utf-8').decode(u).trim();
        json = JSON.parse(sz.startsWith('{') ? sz : nlB64Szoveg(sz));
    }
    const moods = new Map((json.customMoods || []).map(m => [m.id, { h: NL_DAYLIO_HANG[m.mood_group_id] || NL_HANG_TIPP(m.custom_name) || 3, n: m.custom_name || '' }]));
    const csopNev = new Map((json.tag_groups || json.tagGroups || []).map(g => [g.id, g.name || '']));
    const tagok = new Map((json.tags || []).map(t => [t.id, { n: t.name || '', cs: csopNev.get(t.id_tag_group) || '' }]));
    const tevCsop = {}; for(const t of tagok.values()) if(t.n) tevCsop[t.n] = t.cs;
    const hangNevek = {}; for(const m of moods.values()) if(m.n && !hangNevek[m.h]) hangNevek[m.h] = m.n;
    const de = json.dayEntries || [];
    const alapB = nlHonapAlap(de.map(e => ({ month: e.month, ts: e.datetime })));
    const assetek = new Map((json.assets || []).map(a => [a.id, a]));
    const bej = de.map(e => {
        let d;
        if(e.year != null && e.month != null && e.day != null) d = `${e.year}-${String(e.month + 1 - alapB).padStart(2, '0')}-${String(e.day).padStart(2, '0')}`;
        else d = nlDs(new Date(e.datetime));
        const m = moods.get(e.mood);
        return { d, ido: `${String(e.hour ?? 21).padStart(2, '0')}:${String(e.minute ?? 0).padStart(2, '0')}`, h: m ? m.h : NL_DAYLIO_HANG[e.mood] || 0,
            tev: (e.tags || []).map(id => (tagok.get(id) || {}).n).filter(Boolean), cim: nlHtmlSzoveg(e.note_title), megj: nlHtmlSzoveg(e.note),
            kep: (e.assets || []).map(id => assetek.get(id)).filter(Boolean) };
    }).filter(b => /^\d{4}-\d{2}-\d{2}$/.test(b.d));
    const ge = json.goalEntries || [];
    const alapG = nlHonapAlap(ge.map(e => ({ month: e.month, ts: e.createdAt || e.created_at })));
    const celok = (json.goals || []).map(g => {
        const n = g.name || (tagok.get(g.id_tag) || {}).n || 'Cél';
        const napok = new Set(ge.filter(e => (e.goalId ?? e.goal_id) === (g.goal_id ?? g.id) || (e.goalId ?? e.goal_id) === g.id)
            .map(e => e.year != null ? `${e.year}-${String(e.month + 1 - alapG).padStart(2, '0')}-${String(e.day).padStart(2, '0')}` : nlDs(new Date(e.createdAt))));
        const kezd = g.created_at || g.createdAt ? nlDs(new Date(g.created_at || g.createdAt)) : [...napok].sort()[0];
        // A Daylio-ban a 0 az aktív cél, az 1 a lezárt (befejezett, archivált).
        // repeat_type 2 = heti X alkalom (repeat_value), 1 = a hét kijelölt napjain (127 = minden nap)
        const het = g.repeat_type === 2 && g.repeat_value > 0 && g.repeat_value < 7 ? g.repeat_value : 0;
        return { n, napok, kezd, aktiv: g.state == null || g.state === 0, het };
    });
    return { tipus: 'daylio', bej, celok, tevCsop, hangNevek, fotok: fajlok.filter(x => /\.(jpe?g|png|webp)$/i.test(x.name) || /assets\//i.test(x.name)) };
}
// Cél-név kulcsa az összevonáshoz: ékezet, emoji és írásjel nélkül ("Sport 🏃‍♂️" = "Sport", "Kerüld az alkoholt ‼️‼️" = "Kerüld az alkoholt").
const nlCelKulcs = n => nlNorm(n).replace(/[^a-z0-9]+/g, ' ').trim();
const nlCelIk = n => { const s = nlNorm(n); return /alkohol|ital|sor\b|bor\b/.test(s) ? 'alkohol' : /dohany|cigi/.test(s) ? 'cigi' : /ejjel|ejszak|alvas|lefekv/.test(s) ? 'ejjel' : /fekvo|guggol|huzodzk/.test(s) ? 'fekvo'
    : /sport|edz|fut|kondi/.test(s) ? 'zaszlo' : /olvas|konyv/.test(s) ? 'konyv' : /viz/.test(s) ? 'viz' : /medit/.test(s) ? 'medit' : /seta/.test(s) ? 'seta' : 'pipa'; };
function nlImportModal(){
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    let adat = null, hangPar = {}, szokL = [], celTev = {};
    // CSV-nél a célok nincsenek benne: a meglévő szokások a tevékenységekből tölthetők vissza.
    const celTipp = (h, tevek) => {
        const n = nlNorm(h.n), van = re => tevek.filter(t => re.test(nlNorm(t)));
        if(/alkohol|ital/.test(n)) return { tev: van(/alkohol|ital|buli/).filter(t => /alkohol/.test(nlNorm(t))), ford: true };
        if(/dohany|cigi/.test(n)) return { tev: van(/cigi|dohany/), ford: true };
        if(/sport|edz|mozg/.test(n)) return { tev: van(/^(sport|futas|kondi|uszas|bicikli|edzes|joga|seta)$/), ford: false };
        if(/ejjelez|lefekv|alvas/.test(n)) return { tev: (van(/korai lefekves/).length ? van(/korai lefekves/) : van(/pihentet/)).slice(0, 1), ford: false };
        return { tev: tevek.filter(t => nlNorm(t) === n), ford: false };
    };
    const rajz = (allapot) => {
        ov.innerHTML = `<div class="modal pv-modal nl-imp"><div class="modal-head"><h3>Daylio-import</h3><button class="modal-x" data-nlx>&times;</button></div>
            <div class="modal-body">
                <p class="pv-megj" style="margin-top:0">A Daylio-ban: <b>Több → Biztonsági mentés és visszaállítás → Biztonsági mentés</b> (.daylio fájl – a célok, a teljesítéseik és a fotók is benne vannak), vagy <b>Több → Bejegyzések exportálása → CSV</b>. A kapott fájlt válaszd ki itt.</p>
                <label class="nl-imp-f"><input type="file" data-nlimpf accept=".daylio,.csv,.zip,.txt,text/csv,application/octet-stream"><span>${adat ? 'Másik fájl…' : 'Fájl kiválasztása…'}</span></label>
                ${allapot || ''}
                ${adat ? (() => {
                    const evek = {}; adat.bej.forEach(b => { const y = b.d.slice(0, 4); evek[y] = (evek[y] || 0) + 1; });
                    const tevek = new Set(adat.bej.flatMap(b => b.tev));
                    const hnevek = adat.tipus === 'csv' ? [...new Set(adat.bej.map(b => b.hNev))].filter(Boolean) : [];
                    return `<div class="nl-imp-ossz"><b>${adat.bej.length} bejegyzés</b> (${Object.entries(evek).sort().map(([y, n]) => `${y}: ${n}`).join(', ')}) · ${tevek.size} tevékenység
                        ${adat.celok.length ? ` · <b>${adat.celok.length} cél</b> ${adat.celok.reduce((a, c) => a + c.napok.size, 0)} teljesítéssel` : ''}${adat.fotok && adat.fotok.length ? ` · ${adat.fotok.length} fotó` : ''}</div>
                    ${hnevek.length ? `<div class="pv-mezo"><span>Hangulatok párosítása</span>${hnevek.map(n => `<label class="nl-imp-par"><b>${esc(n)}</b><select data-nlhpar="${esc(n)}">${[5,4,3,2,1].map(h => `<option value="${h}"${(hangPar[n] || NL_HANG_TIPP(n) || 3) === h ? ' selected' : ''}>${esc(NL_HANG_SZO[h])}</option>`).join('')}</select></label>`).join('')}</div>` : ''}
                    ${adat.tipus === 'csv' && szokL.length ? (() => {
                        const tevek = [...new Set(adat.bej.flatMap(b => b.tev))].sort((a, b) => a.localeCompare(b, 'hu'));
                        return `<div class="pv-mezo nl-imp-celok"><span>Célok visszatöltése a tevékenységekből <i>a CSV-ben nincsenek célok – ha egy célhoz tartozik tevékenység, a napjaiból visszaépíthető</i></span>
                            ${szokL.map(h => { const c = celTev[h.id] || { tev: [], ford: false }; return `<div class="nl-imp-cel"><b>${esc(h.n)}</b>
                                <div class="nl-tchip">${c.tev.map(t => `<button type="button" class="on" data-nlcelx="${esc(h.id)}|${esc(t)}">${esc(t)} ×</button>`).join('')}
                                    <select data-nlceladd="${esc(h.id)}" aria-label="Tevékenység hozzáadása"><option value="">+ tevékenység…</option>${tevek.filter(t => !c.tev.includes(t)).map(t => `<option>${esc(t)}</option>`).join('')}</select></div>
                                ${c.tev.length ? `<label class="em-pipa"><input type="checkbox" data-nlcelford="${esc(h.id)}"${c.ford ? ' checked' : ''}><span>${c.ford ? 'Teljesült azokon a napokon, amikor <b>nem</b> jelölted (csak a kitöltött napok)' : 'Teljesült, ha aznap jelölted – pipáld be, ha fordítva: akkor teljesült, ha nem'}</span></label>` : ''}</div>`; }).join('')}</div>`;
                    })() : ''}
                    ${adat.celok.length ? (() => {
                        const cs = new Map(); for(const c of adat.celok){ const k = nlCelKulcs(c.n); const x = cs.get(k) || { n: [], db: 0, aktiv: false }; x.n.push(c.n); x.db += c.napok.size; x.aktiv = x.aktiv || c.aktiv; cs.set(k, x); }
                        return `<label class="em-pipa"><input type="checkbox" data-nlimpcel checked><span>A célok felvétele a Szokásokba, a teljesítésekkel együtt:</span></label>
                        <div class="nl-imp-cellista">${[...cs.values()].sort((a, b) => b.aktiv - a.aktiv || b.db - a.db).map(x => `<span class="${x.aktiv ? '' : 'lez'}"><b>${esc(x.n[x.n.length - 1])}</b>${x.n.length > 1 ? ` <i>(${x.n.length} időszak összevonva)</i>` : ''} · ${x.db} teljesítés${x.aktiv ? '' : ' · lezárt'}</span>`).join('')}</div>
                        <label class="em-pipa"><input type="checkbox" data-nlimpcsere checked><span>A meglévő szokások korábbi pipáit (pl. a tevékenységekből visszatöltötteket) a mentés pontos adataira cserélem – a mentés napja utáni pipák megmaradnak.</span></label>`;
                    })() : ''}
                    ${adat.fotok && adat.fotok.length ? `<label class="em-pipa"><input type="checkbox" data-nlimpfoto><span>A fotók átvétele is (lassabb – képenként tömörítve töltődik fel)</span></label>` : ''}
                    <p class="pv-megj">Ami már bent van (ugyanaz a nap, időpont és hangulat), azt kihagyja – az import nyugodtan megismételhető.</p>`;
                })() : ''}
            </div>
            <div class="modal-foot"><button class="btn" data-nlx>Mégse</button><button class="pv-ment" data-nlimpgo${adat ? '' : ' disabled'}>Importálás</button></div></div>`;
    };
    rajz(); document.body.appendChild(ov);
    ov.addEventListener('change', async e => {
        if(e.target.matches('[data-nlhpar]')){ hangPar[e.target.dataset.nlhpar] = +e.target.value; return; }
        if(e.target.matches('[data-nlceladd]')){ const c = celTev[e.target.dataset.nlceladd] || (celTev[e.target.dataset.nlceladd] = { tev: [], ford: false }); if(e.target.value) c.tev.push(e.target.value); rajz(); return; }
        if(e.target.matches('[data-nlcelford]')){ celTev[e.target.dataset.nlcelford].ford = e.target.checked; rajz(); return; }
        if(!e.target.matches('[data-nlimpf]')) return;
        const f = e.target.files[0]; if(!f) return;
        rajz('<p class="pv-megj">Beolvasás…</p>');
        try {
            adat = await nlDaylioBont(f); if(!adat.bej.length && !adat.celok.length) throw new Error('A fájlban nem találtam bejegyzést.');
            if(adat.tipus === 'csv'){
                const sz = await prvBetolt('szokasok').catch(() => null);
                szokL = sz ? szAktiv(sz) : [];
                const tevek = [...new Set(adat.bej.flatMap(b => b.tev))];
                celTev = {}; for(const h of szokL) celTev[h.id] = celTipp(h, tevek);
            }
            rajz();
        }
        catch(err){ adat = null; rajz(`<p class="pz-hibaszo">Nem sikerült beolvasni: ${esc(err.message || String(err))}</p>`); }
    });
    ov.addEventListener('click', async e => {
        if(e.target === ov || e.target.closest('[data-nlx]')) return ov.remove();
        const cx = e.target.closest('[data-nlcelx]');
        if(cx){ const [hid, t] = cx.dataset.nlcelx.split('|'); const c = celTev[hid]; if(c) c.tev = c.tev.filter(x => x !== t); rajz(); return; }
        const go = e.target.closest('[data-nlimpgo]'); if(!go || !adat) return;
        go.disabled = true;
        const celok = !!ov.querySelector('[data-nlimpcel]:checked'), fotok = !!ov.querySelector('[data-nlimpfoto]:checked'), csere = !!ov.querySelector('[data-nlimpcsere]:checked');
        const all = t => { const p = ov.querySelector('.nl-imp-all') || (() => { const x = document.createElement('p'); x.className = 'nl-imp-all pv-megj'; ov.querySelector('.modal-body').appendChild(x); return x; })(); p.textContent = t; };
        try {
            const B = await nlBeall();
            // hangulatnevek a Daylio-ból (ha még az alapértelmezettek vannak)
            if(Object.keys(adat.hangNevek).length && B.hang.every((x, i) => !i || x === NL_HANG_ALAP[i])){ for(const [h, n] of Object.entries(adat.hangNevek)) B.hang[h] = n; NL_HANG_SZO = B.hang.slice(); }
            // tevékenységek
            const tevId = new Map(B.tev.map(t => [nlNorm(t.n), t.id]));
            const csopId = new Map(B.csop.map(c => [nlNorm(c.n), c.id]));
            for(const n of new Set(adat.bej.flatMap(b => b.tev))){
                if(tevId.has(nlNorm(n))) continue;
                const csn = adat.tevCsop[n] && nlNorm(adat.tevCsop[n]) !== 'importalt' ? adat.tevCsop[n] : '';
                let cs = csn ? csopId.get(nlNorm(csn)) : nlCsopBiztos(B, nlCsopTipp(n)); if(!cs){ cs = prvUjId(); B.csop.push({ id: cs, n: csn }); csopId.set(nlNorm(csn), cs); }
                const id = prvUjId() + tevId.size; B.tev.push({ id, n, ik: nlIkTipp(n), cs }); tevId.set(nlNorm(n), id);
            }
            prvMent('naplo');
            // bejegyzések évenként
            const evek = [...new Set(adat.bej.map(b => b.d.slice(0, 4)))];
            all('A meglévő évek betöltése…');
            const docs = {}; for(const y of evek) docs[y] = await nlEv(y);
            if(evek.some(y => prvNemFriss(nlEvKulcs(y)))) throw new Error('Az évek egy részét most nem sikerült a szerverről betölteni – próbáld újra később, hogy ne írjunk felül semmit.');
            let uj = 0, kihagy = 0, kepDb = 0, frissit = 0;
            const fotoTalal = a => adat.fotok && adat.fotok.find(x => a.checksum && x.name.includes(a.checksum));
            for(const [i, b] of adat.bej.entries()){
                const h = adat.tipus === 'csv' ? (hangPar[b.hNev] || NL_HANG_TIPP(b.hNev) || 3) : b.h;
                const doc = docs[b.d.slice(0, 4)];
                // Egyezés: nap, időpont, hangulat és a jegyzet eleje – szóköz, sortörés, írásjel nélkül
                // (a CSV a sortöréseket szóközre cseréli, a mentés megtartja őket).
                const jk = t => nlNorm(t).replace(/[^a-z0-9]+/g, '').slice(0, 40);
                const meglevo = doc.bej.find(x => x.d === b.d && (x.ido || '') === b.ido && (x.h || 0) === (h || 0) && jk(x.megj) === jk(b.megj));
                const kep = [];
                // Ha a bejegyzés már bent van (pl. a CSV-ből), a mentésből a sortöréses jegyzetet és a fotókat kapja meg.
                if(meglevo && (adat.tipus === 'csv' || (meglevo.kep || []).length || !(fotok && b.kep.length))){
                    if(adat.tipus !== 'csv' && b.megj && meglevo.megj !== b.megj){ meglevo.megj = b.megj; frissit++; }
                    kihagy++; continue;
                }
                if(fotok && window.sfNlKep) for(const a of b.kep){
                    const fa = fotoTalal(a); if(!fa) continue;
                    try { const d = await pzSzamlaFajlbol(new File([fa.data], 'daylio.jpg', { type: 'image/jpeg' })); kep.push(await window.sfNlKep.add({ mime: d.mime, data: d.data, nev: d.nev })); kepDb++; } catch(_){ }
                    if(kepDb % 5 === 0) all(`Fotók feltöltése… ${kepDb}`);
                }
                if(meglevo){ if(kep.length) meglevo.kep = kep; if(b.megj) meglevo.megj = b.megj; frissit++; kihagy++; continue; }
                doc.bej.push({ id: prvUjId() + i.toString(36), d: b.d, ido: b.ido, ...(h ? { h } : {}), tev: b.tev.map(n => tevId.get(nlNorm(n))).filter(Boolean),
                    ...(b.cim ? { cim: b.cim } : {}), ...(b.megj ? { megj: b.megj } : {}), ...(kep.length ? { kep } : {}) });
                uj++;
            }
            for(const y of evek){
                if(JSON.stringify(docs[y]).length > 950000) throw new Error(`A ${y}. év naplója túl nagy lenne egy dokumentumnak – szólj, és kettébontom.`);
                prvMent(nlEvKulcs(y));
            }
            // célok → Szokások
            let celUj = 0, pipa = 0;
            const csvCel = adat.tipus === 'csv' ? Object.entries(celTev).filter(([, c]) => c.tev.length) : [];
            if(csvCel.length){
                const sz = await prvBetolt('szokasok'); sz.napok = sz.napok || {};
                const napTev = new Map();
                for(const b of adat.bej){ const l = napTev.get(b.d) || new Set(); b.tev.forEach(t => l.add(t)); napTev.set(b.d, l); }
                for(const [hid, c] of csvCel){
                    const h = (sz.lista || []).find(x => x.id === hid); if(!h) continue;
                    let elso = null;
                    for(const [d, l] of napTev){
                        const van = c.tev.some(t => l.has(t));
                        if(van === c.ford) continue;
                        const x = sz.napok[d] || (sz.napok[d] = []);
                        if(!x.includes(h.id)){ x.push(h.id); pipa++; }
                        if(!elso || d < elso) elso = d;
                    }
                    if(elso && (!h.uj || elso < h.uj)) h.uj = elso;
                }
                prvMent('szokasok');
            }
            if(celok && adat.celok.length){
                const sz = await prvBetolt('szokasok');
                if(prvNemFriss('szokasok')) throw new Error('A szokásokat most nem sikerült a szerverről betölteni – próbáld újra később.');
                sz.lista = sz.lista || []; sz.napok = sz.napok || {};
                // Ugyanaz a cél több időszakban (pl. "Sport" 2023–25 és "Sport 🏃‍♂️" 2025-től) egy szokás lesz.
                const csop = new Map();
                for(const c of adat.celok){
                    const k = nlCelKulcs(c.n), x = csop.get(k) || { nevek: [], napok: new Set(), kezd: '', aktiv: false, aktivNev: '', het: 0 };
                    x.nevek.push(c.n); c.napok.forEach(s => x.napok.add(s));
                    if(c.aktiv || !x.aktiv) x.het = c.het || 0;
                    const elso = [c.kezd, ...c.napok].filter(Boolean).sort()[0];
                    if(elso && (!x.kezd || elso < x.kezd)) x.kezd = elso;
                    if(c.aktiv){ x.aktiv = true; x.aktivNev = c.n; }
                    csop.set(k, x);
                }
                const utolsoNap = [...csop.values()].flatMap(x => [...x.napok]).sort().pop() || ezMa();
                for(const [k, x] of csop){
                    let h = sz.lista.find(y => nlCelKulcs(y.n) === k);
                    const nev = x.aktivNev || x.nevek[x.nevek.length - 1];
                    if(!h){ h = { id: prvUjId() + celUj, n: nev, ik: nlCelIk(nev), ter: 'eg', cel: '', napok: [], uj: x.kezd || ezMa(), ...(x.het ? { het: x.het } : {}), ...(x.aktiv ? {} : { arch: true }) }; sz.lista.push(h); celUj++; }
                    else if(x.het){ h.het = x.het; h.napok = []; }
                    // Cserénél a mentés valódi kezdőnapja számít (a közelítő pipák korábbra húzhatták).
                    else { if(x.kezd && (csere || !h.uj || x.kezd < h.uj)) h.uj = x.kezd; if(x.aktiv && h.arch) delete h.arch; }
                    if(csere) for(const s of Object.keys(sz.napok)){
                        if(s > utolsoNap || x.napok.has(s)) continue;
                        const l = sz.napok[s]; const i = l.indexOf(h.id); if(i >= 0){ l.splice(i, 1); if(!l.length) delete sz.napok[s]; }
                    }
                    for(const s of x.napok){ const l = sz.napok[s] || (sz.napok[s] = []); if(!l.includes(h.id)){ l.push(h.id); pipa++; } }
                }
                prvMent('szokasok');
            }
            ov.querySelector('.modal-body').innerHTML = `<div class="pz-im-kesz"><b>✓ Kész</b><span>${uj} új bejegyzés${kihagy ? `, ${kihagy} már bent volt` : ''}${frissit ? ` (ebből ${frissit} kiegészítve: jegyzet sortörésekkel${kepDb ? ', fotók' : ''})` : ''}${kepDb ? `, ${kepDb} fotó` : ''}.</span>
                ${(celok && adat.celok.length) || pipa ? `<span>${celUj ? celUj + ' új cél a Szokásokban, ' : ''}${pipa} teljesítés került a célokhoz.</span>` : ''}</div>`;
            ov.querySelector('.modal-foot').innerHTML = '<button class="pv-ment" data-nlx>Bezárás</button>';
            nlHo = ezMa().slice(0, 7); prvFrissit();
        } catch(err){ go.disabled = false; all('Az import megszakadt: ' + (err.message || err)); }
    });
}
// ---- a Ma oldal kártyái: mai fókusz (a tegnap esti top 3) és a mai bejegyzés ----
async function nlMaAdat(){
    const ma = ezMa(), tegnap = ezPlusz(ma, -1);
    await nlBeall();
    await Promise.all([nlEv(ma.slice(0, 4)), nlEv(tegnap.slice(0, 4))]);
    const fokusz = nlNapBej(tegnap).flatMap(b => (b.top || []).map((t, i) => ({ t, b, i })));
    const fokuszHtml = fokusz.length ? `<div class="nl-fokusz">${fokusz.map(({ t, b, i }) => `<button type="button" class="nl-f-sor${t.k ? ' kesz' : ''}" data-nlfok="${esc(b.id)}|${i}"><i>${t.k ? '✓' : ''}</i><span>${esc(t.t)}</span></button>`).join('')}</div>` : '';
    const mai = nlNapBej(ma), utolso = mai[mai.length - 1];
    const zaras = utolso ? `<div class="nl-mai">${utolso.h ? nlArc(utolso.h) : '<span class="nl-arc ures"></span>'}
            <span class="t"><b>${utolso.h ? esc(NL_HANG_SZO[utolso.h]) : 'Bejegyzés'}${mai.length > 1 ? ` · ${mai.length} bejegyzés` : ''}</b><span>${esc(utolso.cim || utolso.megj || utolso.jo || '')}</span>
            ${(utolso.top || []).length ? `<span class="nl-holnap">Holnap: ${utolso.top.map(t => esc(t.t)).join(' · ')}</span>` : ''}</span>
            <button type="button" class="pv-link" data-nlszerk="${esc(utolso.id)}">Szerkesztés</button></div>`
        : `<p class="pv-megj">2 perc: hogy telt a napod? Koppints egy arcra, jelöld a tevékenységeket, és írd le, mi történt.</p>
           <div class="nl-hang5 kicsi">${[5,4,3,2,1].map(n => `<button type="button" data-nlgyors="${n}" aria-label="${esc(NL_HANG_SZO[n])}">${nlArc(n)}<span>${esc(NL_HANG_SZO[n])}</span></button>`).join('')}</div>`;
    return { fokuszHtml, zaras, kesz: !!utolso };
}
// ---- "Ezen a napon": az 1, 2, 3… évvel korábbi bejegyzések ugyanerről a napról (max. 5 év) ----
async function nlEmlekHtml(){
    const ma = ezMa(), y = +ma.slice(0, 4), md = ma.slice(5);
    const evek = [1, 2, 3, 4, 5].map(k => y - k);
    await nlBeall();
    await Promise.all(evek.map(e => nlEv(e).catch(() => null)));
    const talal = evek.map(e => ({ k: y - e, l: nlNapBej(`${e}-${md}`) })).filter(x => x.l.length);
    if(!talal.length) return '';
    const sor = (b, k) => { const kep = (b.kep || []).slice(0, 4), szoveg = b.cim || b.megj || b.jo || '';
        return `<div class="nl-emlek"><button type="button" class="nl-emlek-fo" data-nlszerk="${esc(b.id)}">${b.h ? nlArc(b.h) : '<span class="nl-arc ures"></span>'}
            <span class="t"><em>${k === 1 ? 'Egy éve' : k + ' éve'} · ${b.d.slice(0, 4)}${b.ido ? ', ' + esc(b.ido) : ''}</em><b>${b.h ? esc(NL_HANG_SZO[b.h]) : 'Bejegyzés'}</b>
                ${szoveg ? `<span class="nl-emlek-sz">${esc(szoveg)}</span>` : ''}</span></button>
            ${kep.length ? `<span class="nl-k-kepek">${kep.map(id => `<span class="nl-kep"><img data-nlkep="${esc(id)}" alt=""></span>`).join('')}</span>` : ''}</div>`; };
    // évente a legtartalmasabb bejegyzés (fotó, jegyzet), legfeljebb 3 év
    const pont = b => (b.kep || []).length * 3 + (b.megj ? 2 : 0) + (b.cim ? 1 : 0) + (b.h ? 1 : 0);
    return talal.slice(0, 3).map(x => sor(x.l.slice().sort((a, b) => pont(b) - pont(a))[0], x.k)).join('');
}
window.sfShowNaplo = function(){ nlHo = ezMa().slice(0, 7); nlKer = ''; nlKerNyit = false; renderNaplo(); };
// ---- kattintások ----
document.addEventListener('click', async e => {
    const lap = e.target.closest('#page-enaplo, #page-privma'); if(!lap) return;
    const ki = e.target.closest('.nl-k-kepek img'); if(ki){ nlKepNez(ki.dataset.nlkep); return; }
    if(e.target.closest('[data-nlkivx]')){ nlKiv = null; renderNaplo(); return; }
    const sz1 = e.target.closest('[data-nlszerk]');
    // gépen a listában kattintva a bejegyzés a jobb panelbe kerül (a panel Szerkesztés gombja nyitja a szerkesztőt)
    if(sz1 && sz1.closest('#enaploBody .nl-ket-b') && nlPanelAktiv()){ nlKiv = sz1.dataset.nlszerk; renderNaplo(); return; }
    if(sz1){ nlSzerk(sz1.dataset.nlszerk); return; }
    if(e.target.closest('[data-nluj]')){ nlSzerk(null, { d: nlHo && nlHo !== ezMa().slice(0, 7) && lap.id === 'page-enaplo' ? nlHo + '-01' : ezMa() }); return; }
    const gy = e.target.closest('[data-nlgyors]'); if(gy){ nlSzerk(null, { d: ezMa(), h: +gy.dataset.nlgyors }); return; }
    const fk = e.target.closest('[data-nlfok]');
    if(fk){
        const [bid, i] = fk.dataset.nlfok.split('|'), teg = ezPlusz(ezMa(), -1);
        const b = nlNapBej(teg).find(x => x.id === bid), t = b && (b.top || [])[+i]; if(!t) return;
        if(t.k) delete t.k; else t.k = true;
        prvMent(nlEvKulcs(teg.slice(0, 4))); prvFrissit(); return;
    }
    if(lap.id !== 'page-enaplo') return;
    const nz = e.target.closest('[data-nlnez]'); if(nz){ if(nz.dataset.nlnez.startsWith('oi-')) return; nlNezet = nz.dataset.nlnez; renderNaplo(); return; }
    const hl = e.target.closest('[data-nlho]'); if(hl){ nlHo = pzHoLep(nlHo, +hl.dataset.nlho); renderNaplo(); return; }
    if(e.target.closest('[data-nlkerg]')){ nlKerNyit = !nlKerNyit; if(!nlKerNyit) nlKer = ''; renderNaplo(); return; }
    const nn = e.target.closest('[data-nlnap]'); if(nn && !nn.disabled){ nlNapLap(nn.dataset.nlnap); return; }
    const sr = e.target.closest('[data-szreszl]'); if(sr){ szReszlet(sr.dataset.szreszl); return; }
    const sp = e.target.closest('[data-szpipa]'); if(sp){ const d = await prvBetolt('szokasok'); szValt(d, sp.dataset.szpipa, sp.dataset.sznap); renderNaplo(); return; }
    const sj = e.target.closest('[data-szjav]'); if(sj){ szModal(null, SZ_JAVASLAT[+sj.dataset.szjav]); return; }
    const gt = e.target.closest('[data-nlgraf]'); if(gt){ nlGrafTip = gt.dataset.nlgraf; renderNaplo(); return; }
    const sh = e.target.closest('[data-nlstathang]'); if(sh){ nlStatHang = +sh.dataset.nlstathang; renderNaplo(); return; }
    if(e.target.closest('[data-nltevmind]')){ nlTevMind = !nlTevMind; renderNaplo(); return; }
    const px = e.target.closest('[data-nlpix]'); if(px){ nlEvPix = (nlEvPix || +ezMa().slice(0, 4)) + +px.dataset.nlpix; await nlEv(nlEvPix); renderNaplo(); return; }
    if(e.target.closest('[data-nlimport]')){ nlImportModal(); return; }
    if(e.target.closest('[data-nlexport]')){ nlExport(); return; }
    // tevékenységek kezelése
    const B = PRV.naplo; if(!B) return;
    const td = e.target.closest('[data-nltdel]');
    if(td){ const t = nlTevOf(B, td.dataset.nltdel); if(!t || !confirm(`Törlöd: ${t.n}? A régi bejegyzésekből is eltűnik.`)) return; B.tev = B.tev.filter(x => x !== t); prvMent('naplo'); renderNaplo(); return; }
    const tu = e.target.closest('[data-nltevuj2]');
    if(tu){ const n = (prompt('Új tevékenység neve:') || '').trim(); if(!n) return; B.tev.push({ id: prvUjId(), n, ik: nlIkTipp(n), cs: tu.dataset.nltevuj2 }); prvMent('naplo'); renderNaplo(); return; }
    if(e.target.closest('[data-nlcsuj]')){ const n = (prompt('Új csoport neve:') || '').trim(); if(!n) return; B.csop.push({ id: prvUjId(), n }); prvMent('naplo'); renderNaplo(); return; }
    const cd = e.target.closest('[data-nlcsdel]');
    if(cd){ const c = B.csop.find(x => x.id === cd.dataset.nlcsdel); if(!c || !confirm(`Törlöd a(z) „${c.n}” csoportot? A tevékenységei megmaradnak, csoport nélkül.`)) return;
        B.csop = B.csop.filter(x => x !== c); B.tev.forEach(t => { if(t.cs === c.id) t.cs = ''; }); prvMent('naplo'); renderNaplo(); }
});
document.addEventListener('input', e => {
    if(e.target.matches('#page-enaplo [data-nlker]')){ nlKer = e.target.value; clearTimeout(window._nlKerT); window._nlKerT = setTimeout(() => { const p = e.target.selectionStart; renderNaplo().then(() => { const i = document.querySelector('#page-enaplo [data-nlker]'); if(i){ i.focus(); try { i.setSelectionRange(p, p); } catch(_){} } }); }, 250); }
});
document.addEventListener('change', e => {
    if(!e.target.closest('#page-enaplo')) return;
    const B = PRV.naplo; if(!B) return;
    const t = e.target;
    if(t.matches('[data-nlstattev]')){ nlStatTev = t.value; renderNaplo(); return; }
    if(t.matches('[data-nlhnev]')){ B.hang[+t.dataset.nlhnev] = t.value.trim() || NL_HANG_ALAP[+t.dataset.nlhnev]; NL_HANG_SZO = B.hang.slice(); prvMent('naplo'); return; }
    if(t.matches('[data-nltik]')){ const x = nlTevOf(B, t.dataset.nltik); if(x){ x.ik = t.value.trim() || '🏷️'; prvMent('naplo'); } return; }
    if(t.matches('[data-nltnev]')){ const x = nlTevOf(B, t.dataset.nltnev); if(x && t.value.trim()){ x.n = t.value.trim(); prvMent('naplo'); } return; }
    if(t.matches('[data-nltcs]')){ const x = nlTevOf(B, t.dataset.nltcs); if(x){ x.cs = t.value; prvMent('naplo'); renderNaplo(); } return; }
    if(t.matches('[data-nlcsnev]')){ const c = B.csop.find(y => y.id === t.dataset.nlcsnev); if(c && t.value.trim()){ c.n = t.value.trim(); prvMent('naplo'); } }
});

// ===================== CÉL (SZOKÁS) RÉSZLETEI – naptár, sikeresség, teljesítések =====================
let szRHo = null;
function szAranyIdo(d, h, veg, n){
    if(szHeti(h)) return szHetiArany(d, h, veg, n);
    let es = 0, k = 0;
    for(let i = 0; i < n; i++){ const s = ezPlusz(veg, -i); if(s < (h.uj || '2000-01-01') || !szEsedekes(h, s)) continue; if(s === ezMa() && !szKesz(d, h, s)) continue; es++; if(szKesz(d, h, s)) k++; }
    return es ? Math.round(k / es * 100) : null;
}
function szLeghosszabb(d, h){
    const napok = Object.keys(d.napok || {}).filter(s => (d.napok[s] || []).includes(h.id)).sort();
    if(!napok.length) return 0;
    if(szHeti(h)){
        let leg = 0, akt = 0;
        for(let e = szHetEleje(napok[0]); e <= ezMa(); e = ezPlusz(e, 7)){
            if(szHetDb(d, h, e) >= h.het){ akt++; leg = Math.max(leg, akt); } else if(ezPlusz(e, 6) < ezMa()) akt = 0;
        }
        return leg;
    }
    let leg = 0, akt = 0, s = napok[0];
    const ma = ezMa();
    while(s <= ma){
        if(szEsedekes(h, s)){ if(szKesz(d, h, s)){ akt++; leg = Math.max(leg, akt); } else if(s !== ma) akt = 0; }
        s = ezPlusz(s, 1);
    }
    return leg;
}
// ---- Gépen: állandó Részletek-sáv a lista mellett (mint a Céloknál, a Feladatoknál és a Tranzakcióknál) ----
let szKiv = null;
function szPanel(){
    const pg = document.getElementById('page-szokasok'), w = pg && (pg.querySelector(':scope > .page-wrap') || pg); if(!w) return null;
    let p = w.querySelector(':scope > #szReszlet');
    if(!p){ p = document.createElement('aside'); p.id = 'szReszlet'; p.className = 'sz-p'; p.setAttribute('aria-label', 'A szokás részletei'); w.appendChild(p); p.addEventListener('click', szPanelKatt); }
    return p;
}
const szPanelAktiv = () => { const p = szPanel(); return !!(p && getComputedStyle(p).display !== 'none' && p.getClientRects().length); };
function szPanelRajz(d){
    const p = szPanel(); if(!p || !d) return;
    const h = szKiv ? szAktiv(d).find(x => x.id === szKiv) : null; if(szKiv && !h) szKiv = null;
    if(!szRHo) szRHo = ezMa().slice(0, 7);
    document.querySelectorAll('#szokasokBody [data-szreszl]').forEach(b => { const s = (b.closest('.nl-cel') || b); s.classList.toggle('sz-kiv', !!h && b.dataset.szreszl === h.id); });
    const fel = (p.querySelector('.sz-p-b') || {}).scrollTop || 0;
    if(!h){
        const ma = ezMa(), lista = szAktiv(d), all = szNapiAllas(d, ma);
        const legj = lista.filter(x => !szHeti(x)).reduce((m, x) => Math.max(m, szSorozat(d, x)), 0);
        const ar = lista.map(x => szArany(d, x)).filter(x => x != null), atl = ar.length ? Math.round(ar.reduce((a, b) => a + b, 0) / ar.length) : null;
        const mk = lista.reduce((a, x) => a + szMkMeg(d, x).length, 0);
        const sor = (n, v) => `<div class="sz-p-sor"><span>${n}</span><b>${v}</b></div>`;
        // áttekintő: négy szám csempékben, alatta a havi hőtérkép, a mérföldkövek és az ajánlások
        const csempe = (n, v, al) => `<div class="sz-p-cs"><b>${v}</b><span>${n}</span>${al ? `<em>${al}</em>` : ''}</div>`;
        p.innerHTML = `<div class="sz-p-f"><b>Áttekintés</b><span class="sz-p-tipp2">Kattints egy szokásra a részleteihez</span></div><div class="sz-p-b sz-p-ures sz-p-attek">
            <div class="sz-p-csempek">${csempe('Ma kész', `${all.kesz}<small>/${all.es}</small>`)}${csempe('Leghosszabb sorozat', legj ? legj + '<small> nap</small>' : '—')}${csempe('Teljesülés (30 nap)', atl == null ? '—' : atl + '<small>%</small>')}${csempe('Mérföldkő', mk)}</div>
            ${szPanelExtra}</div>`;
        szKifer(); return;
    }
    const t = prvTer(h.ter);
    p.innerHTML = `<div class="sz-p-f"><span class="sz-p-ik" style="color:${t.c};background:${t.b}">${szIkSvg(h.ik)}</span><span class="sz-p-cim"><b>${esc(h.n)}</b><small>${esc(szGyakSzo(h))}</small></span>
            <button type="button" class="sz-p-x" data-szpzar aria-label="Bezárás">×</button></div>
        <div class="sz-p-b sz-r">${szReszletBelso(d, h)}</div>
        <div class="sz-p-l"><button type="button" class="btn" data-szrszerk>Szerkesztés</button><span class="sz-p-tipp">↑↓ lépkedés</span></div>`;
    const b = p.querySelector('.sz-p-b'); if(b && fel) b.scrollTop = fel;
    szKifer();
}
async function szPanelKatt(e){
    const c = s => e.target.closest(s); let b;
    if(c('[data-szpuj]')){ document.querySelector('#page-szokasok [data-szuj]')?.click(); return; }
    if(c('[data-szpzar]')){ szKiv = null; szPanelRajz(await prvBetolt('szokasok')); return; }
    if(!szKiv) return;
    const d = await prvBetolt('szokasok');
    if((b = c('[data-szrnap]')) && !b.disabled){ szValt(d, szKiv, b.dataset.szrnap); renderSzokasok(); return; }
    if((b = c('[data-szrho]'))){ szRHo = pzHoLep(szRHo, +b.dataset.szrho); szPanelRajz(d); return; }
    if(c('[data-szrszerk]')) szModal(szKiv);
}
// ↑↓: lépkedés a szokások között (a lista sorrendjében), ha nem mezőben gépelünk
document.addEventListener('keydown', async e => {
    if((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || !szKiv || e.altKey || e.metaKey || e.ctrlKey) return;
    const pg = document.getElementById('page-szokasok'); if(!pg || pg.hidden || !szPanelAktiv()) return;
    if(e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if([...document.querySelectorAll('.modal-overlay')].some(o => o.getClientRects().length)) return;
    const ids = [...new Set([...document.querySelectorAll('#szokasokBody .sz-ter-racs [data-szreszl]')].map(x => x.dataset.szreszl))];
    const i = ids.indexOf(szKiv), j = i + (e.key === 'ArrowDown' ? 1 : -1); if(i < 0 || j < 0 || j >= ids.length) return;
    e.preventDefault(); szKiv = ids[j]; szRHo = ezMa().slice(0, 7); szPanelRajz(await prvBetolt('szokasok'));
    document.querySelector(`#szokasokBody .sz-ter-racs [data-szreszl="${CSS.escape(szKiv)}"]`)?.scrollIntoView({ block: 'nearest' });
});
// A részletek tartalma: havi naptár (pipálható), sorozat, sikeresség, teljesítések, mérföldkövek – a sávban és az ablakban is ez
function szReszletBelso(d, h){
    const ma = ezMa(), NAPNEV = ['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'];
    const t = prvTer(h.ter), [y, m] = szRHo.split('-').map(Number), hossz = new Date(y, m, 0).getDate(), elso = (new Date(y, m - 1, 1).getDay() + 6) % 7;
    const cell = Array.from({ length: elso }, () => '<span></span>').join('') + Array.from({ length: hossz }, (_, i) => {
        const s = `${szRHo}-${String(i + 1).padStart(2, '0')}`, on = szKesz(d, h, s), es = szEsedekes(h, s), jovo = s > ma;
        return `<button type="button" class="sz-r-nap${on ? ' on' : ''}${s === ma ? ' ma' : ''}${es ? '' : ' szunet'}" data-szrnap="${s}"${jovo ? ' disabled' : ''} style="--c:${t.c};--b:${t.b}"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></i><b>${i + 1}</b></button>`;
    }).join('');
    const hh = szHeti(h), r1 = hh ? 28 : 7, r2 = hh ? 84 : 30;
    const a7 = szAranyIdo(d, h, ma, r1), a7e = szAranyIdo(d, h, ezPlusz(ma, -r1), r1), a30 = szAranyIdo(d, h, ma, r2), a30e = szAranyIdo(d, h, ezPlusz(ma, -r2), r2);
    const egys = hh ? 'hét' : 'nap';
    const valt = (a, b) => a == null || b == null ? '' : `<em class="${a - b >= 0 ? 'poz' : 'neg'}">${a - b >= 0 ? '+' : '−'}${Math.abs(a - b)}%</em>`;
    const osszes = Object.values(d.napok || {}).filter(l => l.includes(h.id)).length;
    const hoDb = ho => Object.entries(d.napok || {}).filter(([s, l]) => s.startsWith(ho) && l.includes(h.id)).length;
    const ho0 = ma.slice(0, 7), ho1 = pzHoLep(ho0, -1);
    return `<div class="sz-r-fej"><button type="button" class="nl-lep" data-szrho="-1">‹</button><b>${y}. ${PRV_HO[m - 1]}</b><button type="button" class="nl-lep" data-szrho="1"${szRHo >= ma.slice(0, 7) ? ' disabled' : ''}>›</button></div>
        <div class="sz-r-racs">${NAPNEV.map(n => `<span class="f">${n}</span>`).join('')}${cell}</div>
        <h4 class="sz-r-cim">Sorozat</h4>
        ${hh ? `<p class="sz-r-het">Ezen a héten: <b class="sz-hetdb${szHetDb(d, h, ma) >= h.het ? ' meg' : ''}">${szHetDb(d, h, ma)}/${h.het}</b></p>` : ''}
        <div class="sz-r-kpi"><span><b>${szSorozat(d, h)}</b> ${egys}<em>jelenlegi</em></span><span><b>${szLeghosszabb(d, h)}</b> ${egys}<em>leghosszabb</em></span></div>
        <h4 class="sz-r-cim">Sikeresség</h4>
        <div class="sz-r-kpi"><span><b>${a7 ?? '—'}%</b>${valt(a7, a7e)}<em>${hh ? 'elmúlt 4 hét' : 'elmúlt 7 nap'}</em></span><span><b>${a30 ?? '—'}%</b>${valt(a30, a30e)}<em>${hh ? 'elmúlt 12 hét' : 'elmúlt 30 nap'}</em></span></div>
        <h4 class="sz-r-cim">Teljesítések</h4>
        <div class="sz-r-kpi har"><span class="fo"><b>${osszes}×</b><em>összesen</em></span><span><b>${hoDb(ho0)}×</b><em>${PRV_HO[+ho0.slice(5) - 1]}</em></span><span><b>${hoDb(ho1)}×</b><em>${PRV_HO[+ho1.slice(5) - 1]}</em></span></div>
        <h4 class="sz-r-cim">Mérföldkövek</h4>
        ${szMkReszletHtml(d, h)}`;
}
async function szReszlet(id){
    const d = await prvBetolt('szokasok');
    const h = (d.lista || []).find(x => x.id === id); if(!h) return;
    const ma = ezMa(); szRHo = ma.slice(0, 7);
    if(szPanelAktiv()){ szKiv = h.id; szPanelRajz(d); return; }   // gépen a jobb oldali sávban
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    const NAPNEV = ['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'];
    const rajz = () => {
        const t = prvTer(h.ter), [y, m] = szRHo.split('-').map(Number), hossz = new Date(y, m, 0).getDate(), elso = (new Date(y, m - 1, 1).getDay() + 6) % 7;
        const cell = Array.from({ length: elso }, () => '<span></span>').join('') + Array.from({ length: hossz }, (_, i) => {
            const s = `${szRHo}-${String(i + 1).padStart(2, '0')}`, on = szKesz(d, h, s), es = szEsedekes(h, s), jovo = s > ma;
            return `<button type="button" class="sz-r-nap${on ? ' on' : ''}${s === ma ? ' ma' : ''}${es ? '' : ' szunet'}" data-szrnap="${s}"${jovo ? ' disabled' : ''} style="--c:${t.c};--b:${t.b}"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></i><b>${i + 1}</b></button>`;
        }).join('');
        const hh = szHeti(h), r1 = hh ? 28 : 7, r2 = hh ? 84 : 30;
        const a7 = szAranyIdo(d, h, ma, r1), a7e = szAranyIdo(d, h, ezPlusz(ma, -r1), r1), a30 = szAranyIdo(d, h, ma, r2), a30e = szAranyIdo(d, h, ezPlusz(ma, -r2), r2);
        const egys = hh ? 'hét' : 'nap';
        const valt = (a, b) => a == null || b == null ? '' : `<em class="${a - b >= 0 ? 'poz' : 'neg'}">${a - b >= 0 ? '+' : '−'}${Math.abs(a - b)}%</em>`;
        const osszes = Object.values(d.napok || {}).filter(l => l.includes(h.id)).length;
        const hoDb = ho => Object.entries(d.napok || {}).filter(([s, l]) => s.startsWith(ho) && l.includes(h.id)).length;
        const ho0 = ma.slice(0, 7), ho1 = pzHoLep(ho0, -1);
        ov.innerHTML = `<div class="modal pv-modal sz-r"><div class="modal-head"><h3><span class="sz-r-ik" style="color:${t.c}">${szIkSvg(h.ik)}</span>${esc(h.n)}<small>${esc(szGyakSzo(h))}</small></h3><button class="modal-x" data-szrx>&times;</button></div>
            <div class="modal-body">
                <div class="sz-r-fej"><button type="button" class="nl-lep" data-szrho="-1">‹</button><b>${y}. ${PRV_HO[m - 1]}</b><button type="button" class="nl-lep" data-szrho="1"${szRHo >= ma.slice(0, 7) ? ' disabled' : ''}>›</button></div>
                <div class="sz-r-racs">${NAPNEV.map(n => `<span class="f">${n}</span>`).join('')}${cell}</div>
                <h4 class="sz-r-cim">Sorozat</h4>
                ${hh ? `<p class="sz-r-het">Ezen a héten: <b class="sz-hetdb${szHetDb(d, h, ma) >= h.het ? ' meg' : ''}">${szHetDb(d, h, ma)}/${h.het}</b></p>` : ''}
                <div class="sz-r-kpi"><span><b>${szSorozat(d, h)}</b> ${egys}<em>jelenlegi</em></span><span><b>${szLeghosszabb(d, h)}</b> ${egys}<em>leghosszabb</em></span></div>
                <h4 class="sz-r-cim">Sikeresség</h4>
                <div class="sz-r-kpi"><span><b>${a7 ?? '—'}%</b>${valt(a7, a7e)}<em>${hh ? 'elmúlt 4 hét' : 'elmúlt 7 nap'}</em></span><span><b>${a30 ?? '—'}%</b>${valt(a30, a30e)}<em>${hh ? 'elmúlt 12 hét' : 'elmúlt 30 nap'}</em></span></div>
                <h4 class="sz-r-cim">Teljesítések</h4>
                <div class="sz-r-kpi har"><span class="fo"><b>${osszes}×</b><em>összesen</em></span><span><b>${hoDb(ho0)}×</b><em>${PRV_HO[+ho0.slice(5) - 1]}</em></span><span><b>${hoDb(ho1)}×</b><em>${PRV_HO[+ho1.slice(5) - 1]}</em></span></div>
                <h4 class="sz-r-cim">Mérföldkövek</h4>
                ${szMkReszletHtml(d, h)}
            </div>
            <div class="modal-foot"><button class="btn" data-szrszerk>Szerkesztés</button><button class="pv-ment" data-szrx>Kész</button></div></div>`;
    };
    rajz(); document.body.appendChild(ov);
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-szrx]')){ ov.remove(); prvFrissit(); return; }
        const n = e.target.closest('[data-szrnap]'); if(n && !n.disabled){ szValt(d, h.id, n.dataset.szrnap); rajz(); return; }
        const hl = e.target.closest('[data-szrho]'); if(hl){ szRHo = pzHoLep(szRHo, +hl.dataset.szrho); rajz(); return; }
        if(e.target.closest('[data-szrszerk]')){ ov.remove(); szModal(h.id); }
    });
}

window.sfSzokasElore = () => ezMasNezet() ? Promise.resolve() : prvBetolt('szokasok');

// ===================== TESTSÚLY (az Edzések alatt) =====================
const ezMeresek = () => { const t = ezAdat.torzs || {}; if(!Array.isArray(t.meresek)) t.meresek = []; return t.meresek; };
const ezMKg = x => x == null ? '—' : String(Math.round(x * 10) / 10).replace('.', ',');
function ezMeresHtml(kozepe, hosNelkul){
    const l = ezMeresek().slice().sort((a, b) => a.d.localeCompare(b.d)), ut = l[l.length - 1], cel = (ezAdat.torzs || {}).sulyCel;
    const ma = ezMa(), regi = l.filter(x => x.d <= ezPlusz(ma, -30)).pop() || l[0];
    const valt = ut && regi && regi !== ut ? Math.round((ut.kg - regi.kg) * 10) / 10 : null;
    // grafikon: az utolsó 180 nap (ha van régebbi adat, azt is a skálán tartjuk)
    const pont = l.filter(x => x.d >= ezPlusz(ma, -180) && x.kg);
    let graf = '';
    if(pont.length >= 2){
        const W = 640, H = 200, ml = 36, mr = 12, mt = 12, mb = 24;
        const t0 = ezD(pont[0].d).getTime(), t1 = Math.max(t0 + 86400000, ezD(pont[pont.length - 1].d).getTime());
        const ertekek = pont.map(x => x.kg).concat(cel ? [cel] : []);
        let lo = Math.floor(Math.min(...ertekek) - 1), hi = Math.ceil(Math.max(...ertekek) + 1);
        const X = d => ml + (ezD(d).getTime() - t0) / (t1 - t0) * (W - ml - mr), Y = v => mt + (hi - v) / (hi - lo) * (H - mt - mb);
        const vonal = pont.map((x, i) => `${i ? 'L' : 'M'}${X(x.d).toFixed(1)} ${Y(x.kg).toFixed(1)}`).join(' ');
        const racs = [lo, (lo + hi) / 2, hi].map(v => `<line x1="${ml}" x2="${W - mr}" y1="${Y(v)}" y2="${Y(v)}" class="r"/><text x="${ml - 6}" y="${Y(v) + 4}" text-anchor="end">${ezMKg(v)}</text>`).join('');
        graf = `<svg class="ez-mgraf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Testsúly az elmúlt időszakban">${racs}
            ${cel ? `<line x1="${ml}" x2="${W - mr}" y1="${Y(cel)}" y2="${Y(cel)}" class="cel"/><text x="${W - mr}" y="${Y(cel) - 5}" text-anchor="end" class="cel">cél ${ezMKg(cel)} kg</text>` : ''}
            <path d="${vonal} L${X(pont[pont.length - 1].d).toFixed(1)} ${H - mb} L${X(pont[0].d).toFixed(1)} ${H - mb} Z" class="terulet"/>
            <path d="${vonal}" class="v"/>${pont.map(x => `<circle cx="${X(x.d).toFixed(1)}" cy="${Y(x.kg).toFixed(1)}" r="3.5"><title>${x.d}: ${ezMKg(x.kg)} kg</title></circle>`).join('')}
            <text x="${ml}" y="${H - 6}">${esc(ezRovidD(pont[0].d))}</text><text x="${W - mr}" y="${H - 6}" text-anchor="end">${esc(ezRovidD(pont[pont.length - 1].d))}</text></svg>`;
    }
    const hos = `        <div class="sf-hos"><span class="c">Testsúly${ut ? ' · ' + esc(ut.d === ma ? 'ma' : prvDatumSzo(ut.d)) : ''}</span><b>${ut ? ezMKg(ut.kg) : '—'}<small> kg</small></b>
            <span class="s">${valt != null ? `<b class="${valt <= 0 ? 'poz' : 'neg'}">${valt > 0 ? '+' : valt < 0 ? '−' : '±'}${ezMKg(Math.abs(valt))} kg</b> az elmúlt ~30 napban` : 'rögzítsd az első mérést'}${cel ? ` · cél ${ezMKg(cel)} kg${ut ? ` (még ${ezMKg(Math.abs(ut.kg - cel))} kg)` : ''}` : ''}</span></div>`;
    return `${hosNelkul ? '' : hos}
        ${kozepe || ''}
        <section class="card pv-kartya ez-mform">
            <h4 class="pv-cim">Új testsúly-mérés</h4>
            <div class="ez-mmezok">
                <label><span>Dátum</span><input type="date" data-ezm="d" value="${ma}" max="${ma}"></label>
                <label><span>Testsúly (kg)</span><input type="text" inputmode="decimal" data-ezm="kg" placeholder="${ut ? ezMKg(ut.kg) : 'pl. 82,4'}"></label>
            </div>
            <div class="ez-mgomb"><button type="button" class="pv-ment" data-ezmment>Rögzítés</button>
                <button type="button" class="pv-link" data-ezmcel>${cel ? 'Célsúly módosítása' : 'Célsúly megadása'}</button></div>
        </section>
        ${graf ? `<section class="card pv-kartya"><h4 class="pv-cim">Alakulás<span class="pv-megj">utolsó 180 nap</span></h4>${graf}</section>` : ''}
        ${l.length ? `<section class="card pv-kartya"><h4 class="pv-cim">Mérések</h4>${l.slice().reverse().slice(0, 40).map(x => `<div class="ez-msor">
            <span class="d">${esc(prvDatumSzo(x.d))}<em>${x.d.slice(0, 4)}</em></span><b>${ezMKg(x.kg)} kg</b>
            <span class="e">${[x.derek ? `derék ${ezMKg(x.derek)} cm` : '', x.zsir ? `testzsír ${ezMKg(x.zsir)}%` : ''].filter(Boolean).join(' · ')}</span>
            <button type="button" class="em-es-x" data-ezmdel="${esc(x.d)}" aria-label="Mérés törlése">×</button></div>`).join('')}</section>` : ''}`;
}
function ezMeresMent(gyors){
    const b = document.querySelector(gyors ? '#privMaBody' : '#egBody'); if(!b) return false;
    const v = k => (b.querySelector(`[data-ezm="${k}"]`) || {}).value || '';
    const kg = ezSzam(v('kg')); if(!kg || kg < 20 || kg > 400){ const i = b.querySelector('[data-ezm="kg"]'); if(i){ i.focus(); i.classList.add('hibas'); } return false; }
    const d = v('d') || ezMa();
    const l = ezMeresek().filter(x => x.d !== d);
    l.push(ezTiszta({ d, kg: Math.round(kg * 10) / 10, derek: ezSzam(v('derek')) || undefined, zsir: ezSzam(v('zsir')) || undefined }));
    ezAdat.torzs.meresek = l.sort((a, b) => a.d.localeCompare(b.d));
    ezMent('torzs');
    return true;
}

// ===================== KISZEMELTEK =====================
// privat/{uid}_kiszemelt: { lista: [{ id, n (név), kat, ar (kb. ár, Ft), link, megj, d (felvéve, ISO), vett ('YYYY-MM-DD' ha megvan) }], atvett }
// Kisebb dolgok, amiket meg szeretnél venni – nem pénzügyi cél, csak egy lista.
// A nagyobb, félretételt igénylő vásárlások a Pénzügyek → Kívánságlistán maradnak.
// Az "atvett" jelzi, hogy a Kívánságlista cél nélküli tételeit egyszer már áthoztuk.
const KSZ_KAT = [
    ['otthon', 'Otthon', '#0891b2', /szobor|lampa|parna|polc|kep\b|vaza|gyertya|szonyeg|takaro|bogre|pohar|tanyer|disz|noveny|kaspo|asztal|szek|fuggony/],
    ['ruha', 'Ruha', '#7c3aed', /ruha|polo|ing\b|nadrag|farmer|cipo|csizma|kabat|dzseki|pulover|zokni|sapka|ov\b|taska|ora\b|napszemuveg|nike|adidas/],
    ['illat', 'Illat, ápolás', '#db2777', /illat|parfum|kolni|krem|samp|szappan|borotva|kozmetik|apolo|diffuzor/],
    ['tech', 'Tech', '#2563eb', /telefon|tok\b|kabel|tolto|fulhallgato|airpods|laptop|eger|billentyu|monitor|kamera|apple|samsung|hangszoro|usb/],
    ['sport', 'Sport', '#16a34a', /sport|edzes|futo|sulyzo|gumi|matrac|kulacs|kerekpar|bicikli|labda|jogamatrac/],
    ['egyeb', 'Egyéb', '#64748b', null],
];
const kszKat = k => KSZ_KAT.find(x => x[0] === k) || KSZ_KAT[KSZ_KAT.length - 1];
const kszTipp = n => (KSZ_KAT.find(x => x[3] && x[3].test(nlNorm(n))) || KSZ_KAT[KSZ_KAT.length - 1])[0];
let kszSzuro = 'mind';
// Egyszeri átköltöztetés: a Kívánságlista megtakarítási cél NÉLKÜLI tételei ide kerülnek.
// Csak akkor fut, ha mindkét adat a szerverről jött (különben egy régi helyi
// másolattal írnánk felül a pénzügyi törzsadatot).
async function kszAtvesz(d){
    if(d.atvett || prvNemFriss('kiszemelt')) return;
    const uid = typeof pzUid === 'function' ? pzUid() : '', olvas = window.sfGetPzTranzStrict;
    if(!uid || typeof olvas !== 'function') return;
    let t; try { t = await olvas(uid, 'torzs'); } catch(e){ return; }      // a szerver nem elérhető – majd legközelebb
    const at = t && Array.isArray(t.kivan) ? t.kivan.filter(x => !x.cel) : [];
    for(const x of at) d.lista.push({ id: prvUjId(), n: x.n, kat: kszTipp(x.n), ...(x.ar ? { ar: x.ar } : {}), ...(x.link ? { link: x.link } : {}),
        ...(x.megj ? { megj: x.megj } : {}), d: new Date().toISOString(), ...(x.st === 'kesz' ? { vett: x.vett || ezMa() } : {}) });
    d.atvett = true;
    prvMent('kiszemelt');
    if(!at.length) return;
    // A már betöltött törzsadatból, vagy (ha a Pénzügyek még nem nyílt meg) a frissen olvasott szerver-példányból vesszük ki.
    const ki = new Set(at.map(x => x.id || x.n));
    if(!pzTorzsData) pzTorzsData = t;
    pzTorzsGet().kivan = pzTorzsGet().kivan.filter(x => !ki.has(x.id || x.n));
    pzSaveTorzs();
}
async function renderKiszemelt(){
    const host = document.getElementById('kszBody'); if(!host) return;
    if(ezMasNezet()){ host.innerHTML = `<div class="card pv-ures">A kiszemeltek privátak – ránézés módban nem látszanak.</div>`; return; }
    if(!host.innerHTML) host.innerHTML = sfVaz();
    const d = await prvBetolt('kiszemelt'); if(!Array.isArray(d.lista)) d.lista = [];
    await kszAtvesz(d);
    if(!prvLap('kiszemelt')) return;
    const nyitott = d.lista.filter(x => !x.vett), vett = d.lista.filter(x => x.vett).sort((a, b) => String(b.vett).localeCompare(String(a.vett)));
    const katok = KSZ_KAT.filter(k => nyitott.some(x => (x.kat || 'egyeb') === k[0]));
    if(kszSzuro !== 'mind' && !katok.some(k => k[0] === kszSzuro)) kszSzuro = 'mind';
    const latszik = nyitott.filter(x => kszSzuro === 'mind' || (x.kat || 'egyeb') === kszSzuro);
    const arOssz = nyitott.reduce((a, x) => a + (x.ar || 0), 0);
    const sor = x => {
        const k = kszKat(x.kat), dom = x.link ? (() => { try { return new URL(x.link).hostname.replace(/^www\./, ''); } catch(e){ return ''; } })() : '';
        const al = [x.ar ? `kb. ${pzFt(x.ar)} Ft` : '', x.megj || '', dom].filter(Boolean);
        return `<div class="ksz-sor${x.vett ? ' kesz' : ''}">
            <button type="button" class="ksz-pipa" data-kszvett="${esc(x.id)}" aria-label="${x.vett ? 'Mégsem vettem meg' : 'Megvettem'}" title="${x.vett ? 'Mégsem vettem meg' : 'Megvettem'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></button>
            <button type="button" class="ksz-t" data-kszszerk="${esc(x.id)}"><b>${esc(x.n)}</b>${al.length || x.vett ? `<em>${x.vett ? `megvetted ${esc(prvDatumSzo(x.vett))}${al.length ? ' · ' : ''}` : ''}${esc(al.join(' · '))}</em>` : ''}</button>
            ${x.vett ? '' : `<i class="ksz-kat" style="--c:${k[2]}">${esc(k[1])}</i>`}
            ${x.link && ezLinkOk(x.link) ? `<a class="ksz-link" href="${esc(x.link)}" target="_blank" rel="noopener noreferrer" aria-label="Megnyitás a webshopban" title="Megnyitás"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a>` : ''}
        </div>`;
    };
    host.innerHTML = `
        <div class="sf-hos"><span class="c">Kiszemeltek</span><b>${nyitott.length}</b><span class="s">${nyitott.length ? (arOssz ? `összesen kb. <b>${pzFt(arOssz)} Ft</b>` : 'amit szeretnél megvenni') : 'apróbb dolgok, amiket szeretnél megvenni'}</span></div>
        <section class="card pv-kartya mt-uj-k">
            <form class="mt-gyors" data-kszgyors><input type="text" data-kszbe placeholder="Mit szemeltél ki? pl. Bika szobor" autocomplete="off" enterkeyhint="done" maxlength="80" aria-label="Új kiszemelt">
                <button type="submit" class="pv-kapsz">Felvétel</button></form>
        </section>
        ${katok.length > 1 ? `<div class="pv-chipek mt-chipek ksz-chipek"><button type="button" class="${kszSzuro === 'mind' ? 'on' : ''}" data-kszszuro="mind">Mind</button>${katok.map(k =>
            `<button type="button" class="${kszSzuro === k[0] ? 'on' : ''}" data-kszszuro="${k[0]}" style="--c:${k[2]}">${esc(k[1])}</button>`).join('')}</div>` : ''}
        ${latszik.length ? `<section class="card ksz-lista">${latszik.map(sor).join('')}</section>`
            : nyitott.length ? '' : `<section class="card pv-kartya pv-ures-k"><h4 class="pv-cim">Mit vennél meg szívesen?</h4><p>Egy szobor, egy illatosító, egy jó póló – apróságok, amiket kinéztél, és nem akarod elfelejteni. Ha megvetted, pipáld ki.</p></section>`}
        ${vett.length ? `<details class="card ksz-vett"><summary>Megvett<span>${vett.length}</span></summary>${vett.map(sor).join('')}</details>` : ''}
        <p class="ksz-megj">Nagyobb vásárlásra, amire félre kell tenni, a <a href="#" data-kszpz>Pénzügyek → Kívánságlista</a> való.</p>`;
    kszRpRajz(d);
}
async function kszSzerk(id){
    const d = await prvBetolt('kiszemelt'); const x = (d.lista || []).find(y => y.id === id); if(!x) return;
    let kat = x.kat || 'egyeb';
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal pv-modal"><div class="modal-head"><h3>Kiszemelt</h3><button class="modal-x" data-kszx aria-label="Bezárás">&times;</button></div>
        <div class="modal-body">
            <label class="pv-mezo"><span>Mit szeretnél?</span><input type="text" data-f="n" value="${esc(x.n || '')}" maxlength="80"></label>
            <div class="pv-mezo"><span>Kategória</span><div class="pv-chipek">${KSZ_KAT.map(k => `<button type="button" data-kszkat="${k[0]}" style="--c:${k[2]}"${kat === k[0] ? ' class="on"' : ''}>${esc(k[1])}</button>`).join('')}</div></div>
            <label class="pv-mezo"><span>Kb. ár <i>(Ft, ha tudod)</i></span><input type="text" inputmode="numeric" data-f="ar" value="${x.ar ? esc(pzFt(x.ar)) : ''}" placeholder="0"></label>
            <label class="pv-mezo"><span>Link <i>(webshop)</i></span><input type="text" inputmode="url" data-f="link" value="${esc(x.link || '')}" placeholder="https://…" maxlength="500"></label>
            <label class="pv-mezo"><span>Megjegyzés</span><input type="text" data-f="megj" value="${esc(x.megj || '')}" placeholder="méret, szín, hol kapható" maxlength="160"></label>
            <div class="pz-hiba" data-kszh></div>
        </div>
        <div class="modal-foot"><button class="btn pv-torol" data-ksztorol>Törlés</button><button class="pv-ment" data-kszment>Mentés</button></div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-kszx]')) return ov.remove();
        const kb = e.target.closest('[data-kszkat]');
        if(kb){ kat = kb.dataset.kszkat; ov.querySelectorAll('[data-kszkat]').forEach(b => b.classList.toggle('on', b === kb)); return; }
        if(e.target.closest('[data-ksztorol]')){ if(!confirm(`Törlöd: ${x.n}?`)) return; d.lista = d.lista.filter(y => y !== x); prvMent('kiszemelt'); ov.remove(); renderKiszemelt(); return; }
        if(!e.target.closest('[data-kszment]')) return;
        const v = k => String(ov.querySelector(`[data-f="${k}"]`).value || '').trim();
        const n = v('n'), link = v('link'), ar = typeof pzNum === 'function' ? pzNum(v('ar')) : parseInt(v('ar').replace(/\D/g, ''), 10);
        if(!n){ ov.querySelector('[data-kszh]').textContent = 'Írd be, mit szeretnél.'; return; }
        if(link && !ezLinkOk(link)){ ov.querySelector('[data-kszh]').textContent = 'A link http:// vagy https:// kezdetű legyen.'; return; }
        x.n = n; x.kat = kat;
        if(ar > 0) x.ar = ar; else delete x.ar;
        if(link) x.link = link; else delete x.link;
        if(v('megj')) x.megj = v('megj'); else delete x.megj;
        prvMent('kiszemelt'); ov.remove(); renderKiszemelt();
    });
    setTimeout(() => ov.querySelector('[data-f="n"]').focus(), 30);
}
window.sfShowKiszemelt = function(){ renderKiszemelt(); };
document.addEventListener('submit', async e => {
    if(!e.target.matches('[data-kszgyors]')) return;
    e.preventDefault();
    const i = e.target.querySelector('[data-kszbe]'), n = String(i.value || '').trim(); if(!n) return;
    const d = await prvBetolt('kiszemelt'); if(!Array.isArray(d.lista)) d.lista = [];
    d.lista.unshift({ id: prvUjId(), n, kat: kszSzuro !== 'mind' ? kszSzuro : kszTipp(n), d: new Date().toISOString() });
    prvMent('kiszemelt');
    await renderKiszemelt();
    const uj = document.querySelector('#kszBody [data-kszbe]'); if(uj) uj.focus();
});
document.addEventListener('click', async e => {
    if(!e.target.closest('#kszBody')) return;
    const sz = e.target.closest('[data-kszszuro]'); if(sz){ kszSzuro = sz.dataset.kszszuro; renderKiszemelt(); return; }
    const sk = e.target.closest('[data-kszszerk]'); if(sk){ rpValaszt('kiszemelt', sk.dataset.kszszerk, kszSzerk); return; }
    if(e.target.closest('[data-kszpz]')){ e.preventDefault(); prvMenj('penzugyek', () => { pzView = 'nyilv'; pzNyilv = 'kivan'; renderPzView(); }); return; }
    const vb = e.target.closest('[data-kszvett]');
    if(vb){
        const d = await prvBetolt('kiszemelt'); const x = (d.lista || []).find(y => y.id === vb.dataset.kszvett); if(!x) return;
        if(x.vett) delete x.vett; else x.vett = ezMa();
        prvMent('kiszemelt'); renderKiszemelt();
    }
});

// ===================== Közös jobb oldali Részletek-sáv: Események, Olvasás, Kiszemeltek =====================
// Gépen (≥1061px) a lista mellett állandó sáv, mint a Szokásoknál és a Céloknál: kiválasztás nélkül áttekintés,
// egy elemre kattintva annak részletei. Telefonon nincs sáv – ott a szerkesztő ablak nyílik, mint eddig.
const RP_KIV = { emberek: null, konyvek: null, kiszemelt: null };
const RP_BODY = { emberek: 'emberekBody', konyvek: 'konyvekBody', kiszemelt: 'kszBody' };
function rpPanel(lap){
    const pg = document.getElementById('page-' + lap), w = pg && (pg.querySelector(':scope > .page-wrap') || pg); if(!w) return null;
    let p = w.querySelector(':scope > .pv-rp');
    if(!p){ p = document.createElement('aside'); p.className = 'pv-rp'; p.dataset.rplap = lap; p.setAttribute('aria-label', 'Részletek'); w.appendChild(p); }
    return p;
}
const rpAktiv = lap => { const p = rpPanel(lap); return !!(p && getComputedStyle(p).display !== 'none' && p.getClientRects().length); };
function rpKeret(p, { fej, test, lab, uj }){
    const b0 = p.querySelector('.pv-rp-b'), fel = b0 && p.dataset.rpkulcs === uj ? b0.scrollTop : 0;
    p.dataset.rpkulcs = uj || '';
    p.innerHTML = `<div class="pv-rp-f">${fej}</div><div class="pv-rp-b">${test}</div>${lab ? `<div class="pv-rp-l">${lab}</div>` : ''}`;
    if(fel) p.querySelector('.pv-rp-b').scrollTop = fel;
}
const rpX = '<button type="button" class="pv-rp-x" data-rpzar aria-label="Bezárás">×</button>';
const rpAttekFej = tipp => `<b class="pv-rp-fc">Áttekintés</b><span class="pv-rp-tipp">${tipp}</span>`;
const rpCs = (n, v, al) => `<div class="pv-rp-cs"><b>${v}</b><span>${n}</span>${al ? `<em>${al}</em>` : ''}</div>`;
const rpSor = (n, v) => v ? `<div class="pv-rp-sor"><span>${n}</span><b>${v}</b></div>` : '';
const rpSorok = l => { const h = l.join(''); return h ? `<div class="pv-rp-sorok">${h}</div>` : ''; };
const rpCim = t => `<h4 class="pv-rp-h">${t}</h4>`;
function rpJelol(lap, attr){
    document.querySelectorAll(`#${RP_BODY[lap]} [${attr}]`).forEach(b => (b.closest('.ksz-sor, .kv-olvas') || b).classList.toggle('rp-kiv', !!RP_KIV[lap] && b.getAttribute(attr) === RP_KIV[lap]));
}
// egy elem kiválasztása: gépen a sávban, telefonon a régi ablak
function rpValaszt(lap, id, ablak){
    if(!rpAktiv(lap)){ ablak(id); return; }
    RP_KIV[lap] = id; rpFrissit(lap);
}
function rpFrissit(lap){
    const d = PRV[lap]; if(!d) return;
    if(lap === 'emberek') emRpRajz(d); else if(lap === 'konyvek') kvRpRajz(d); else if(lap === 'kiszemelt') kszRpRajz(d);
}
// ---- Események ----
function emRpRajz(d){
    const p = rpPanel('emberek'); if(!p || !d) return;
    const l = emOsszes(d), x = RP_KIV.emberek ? l.find(y => y.ev.id === RP_KIV.emberek) : null; if(RP_KIV.emberek && !x) RP_KIV.emberek = null;
    rpJelol('emberek', 'data-emszerk');
    if(!x){
        const kozel = emKozelgo(d), het = kozel.filter(y => y.k.nap <= 6).length, ho = kozel.filter(y => y.k.nap <= 30).length;
        const tip = Object.keys(EM_TIP).map(t => [t, l.filter(y => y.ev.t === t).length]).filter(z => z[1]);
        rpKeret(p, { uj: '', fej: rpAttekFej('Kattints egy eseményre a részleteihez'),
            test: `<div class="pv-rp-csempek">${rpCs('Összesen', l.length)}${rpCs('7 napon belül', het)}${rpCs('30 napon belül', ho)}${rpCs('Évente ismétlődő', l.filter(y => y.ev.ism !== false).length)}</div>
                ${kozel.length ? rpCim('Legközelebb') + `<div class="pv-rp-lista">${kozel.slice(0, 6).map(y => `<button type="button" class="pv-rp-li" data-emszerk="${esc(y.ev.id)}">${emIk(y.ev.t)}<span><b>${esc(y.ev.n)}</b><small>${esc(emDatSzo(y.ev, y.k))}</small></span><em class="${y.k.nap <= (y.ev.elore ?? 7) ? 'kozel' : ''}">${emNapSzo(y.k.nap)}</em></button>`).join('')}</div>` : ''}
                ${tip.length ? rpCim('Típusok') + rpSorok(tip.map(([t, n]) => rpSor(`<i class="pv-rp-pont" style="--c:${emTip(t)[1]}"></i>${emTip(t)[0]}`, n))) : ''}
                ${!l.length ? '<p class="pv-rp-ures">Még nincs eseményed. Vedd fel a születésnapokat, évfordulókat és a programokat – időben szólok.</p>' : ''}`,
            lab: '<button type="button" class="btn primary" data-rpemuj>＋ Új esemény</button>' });
        return;
    }
    const ev = x.ev, k = x.k, elore = (EM_ELORE.find(z => z[0] === +ev.elore) || [0, 'Aznap'])[1];
    rpKeret(p, { uj: ev.id, fej: `${emIk(ev.t, 'pv-rp-ik')}<span class="pv-rp-cim"><b>${esc(ev.n)}</b><small>${esc(emTip(ev.t)[0])}</small></span>${rpX}`,
        test: `<div class="pv-rp-nagy${k.nap >= 0 && k.nap <= (ev.elore ?? 7) ? ' kozel' : ''}"><b>${k.nap === 0 ? 'Ma!' : k.nap === 1 ? 'Holnap' : k.nap < 0 ? emNapSzo(k.nap) : `${k.nap}<small> nap múlva</small>`}</b><span>${esc(emDatSzo(ev, k))}${emAl(ev, k) ? ' · ' + esc(emAl(ev, k)) : ''}</span></div>
            ${rpSorok([rpSor('Ismétlődés', ev.ism === false ? 'Egyszeri' : 'Minden évben'), rpSor('Kihez kötődik', esc(ev.ki || '')), rpSor('Időpont', esc(ev.ido || '')),
                rpSor('Emlékeztető', esc(elore + (+ev.elore ? ' előtte' : ''))), rpSor('Évszám', ev.ev && ev.ism !== false ? String(ev.ev) : '')])}
            ${ev.megj ? rpCim('Megjegyzés') + `<p class="pv-rp-megj">${esc(ev.megj)}</p>` : ''}`,
        lab: '<button type="button" class="btn primary" data-rpemszerk>Szerkesztés</button><button type="button" class="btn" data-rpemics>Naptárba</button>' });
}
// ---- Olvasás ----
function kvRpRajz(d){
    const p = rpPanel('konyvek'); if(!p || !d) return;
    const l = kvLista(d), k = RP_KIV.konyvek ? l.find(y => y.id === RP_KIV.konyvek) : null; if(RP_KIV.konyvek && !k) RP_KIV.konyvek = null;
    rpJelol('konyvek', 'data-kvszerk');
    const ma = ezMa();
    if(!k){
        const ev = ma.slice(0, 4), cel = +((d.cel || {})[ev]) || 0, idei = l.filter(y => y.st === 'kesz' && String(y.vege || '').startsWith(ev)).length, olvas = l.filter(y => y.st === 'olvas');
        const napok = Array.from({ length: 14 }, (_, i) => ezPlusz(ma, i - 13)), oldal = napok.map(s => kvOldalak(d, s, s)), max = Math.max(1, ...oldal);
        rpKeret(p, { uj: '', fej: rpAttekFej('Kattints egy könyvre a részleteihez'),
            test: `<div class="pv-rp-csempek">${rpCs('Elolvasva ' + ev + '-ben', cel ? `${idei}<small>/${cel}</small>` : idei)}${rpCs('Most olvasom', olvas.length)}${rpCs('Oldal a héten', kvOldalak(d, ezHetfo(ma), ma))}${rpCs('Oldal a hónapban', kvOldalak(d, ma.slice(0, 7) + '-01', ma))}</div>
                ${rpCim('Az elmúlt 14 nap')}<div class="pv-rp-oszl" role="img" aria-label="Olvasott oldalak az elmúlt 14 napban">${oldal.map((o, i) => `<span title="${prvDatumSzo(napok[i])}: ${o} oldal"><i style="height:${o ? Math.max(6, Math.round(o / max * 100)) : 0}%"></i><em>${ezD(napok[i]).getDate()}</em></span>`).join('')}</div>
                ${olvas.length ? rpCim('Most olvasom') + `<div class="pv-rp-lista">${olvas.map(y => `<button type="button" class="pv-rp-li" data-kvszerk="${esc(y.id)}">${kvBorito(y, 'kicsi')}<span><b>${esc(y.c)}</b><small>${y.oldal ? `${y.most || 0} / ${y.oldal} oldal · ${kvPct(y)}%` : `${y.most || 0}. oldal`}</small></span></button>`).join('')}</div>` : ''}
                ${!l.length ? '<p class="pv-rp-ures">Vedd fel a könyvet, amit épp olvasol – az oldalszámból látod, hol tartasz és mikorra végzel.</p>' : ''}`,
            lab: '<button type="button" class="btn primary" data-rpkvuj>＋ Új könyv</button>' });
        return;
    }
    const olvNap = Object.values(k.naplo || {}).filter(v => v > 0).length;
    rpKeret(p, { uj: k.id, fej: `${kvBorito(k, 'kicsi pv-rp-bor')}<span class="pv-rp-cim"><b>${esc(k.c)}</b><small>${esc(k.szerzo || KV_ALL[k.st] || '')}</small></span>${rpX}`,
        test: `<div class="pv-rp-chip">${esc(KV_ALL[k.st] || '')}</div>
            ${k.oldal ? `<div class="pv-rp-hal"><span class="ma-csik"><i style="width:${kvPct(k)}%"></i></span><span>${k.most || 0} / ${k.oldal} oldal · <b>${kvPct(k)}%</b></span>${kvVarhato(k) ? `<em>${esc(kvVarhato(k))}</em>` : ''}</div>` : ''}
            ${k.st === 'olvas' || k.st === 'felb' ? kvGyorsHtml(k) : ''}
            ${rpSorok([rpSor('Szerző', esc(k.szerzo || '')), rpSor('Oldalszám', k.oldal ? k.oldal + ' oldal' : ''), rpSor('Elkezdtem', k.kezd ? esc(prvDatumSzo(k.kezd)) : ''), rpSor('Befejeztem', k.vege && k.st === 'kesz' ? esc(prvDatumSzo(k.vege)) : ''),
                rpSor('Értékelés', k.ert ? `<span class="kv-csillag">${kvCsillag(k.ert)}</span>` : ''), rpSor('Olvasási napok', olvNap ? olvNap + ' nap' : '')])}
            ${(k.kiemel || []).length ? rpCim(`Kiemelt gondolatok · ${k.kiemel.length}`) + `<div class="pv-rp-q">${k.kiemel.map(q => `<blockquote>${esc(q.t)}${q.o ? `<em>${q.o}. oldal</em>` : ''}</blockquote>`).join('')}</div>` : ''}`,
        lab: `<button type="button" class="btn primary" data-rpkvszerk>Szerkesztés</button>${k.st === 'kov' ? `<button type="button" class="btn" data-kvkezd="${esc(k.id)}">Kezdem</button>` : ''}` });
}
// ---- Kiszemeltek ----
function kszRpRajz(d){
    const p = rpPanel('kiszemelt'); if(!p || !d) return;
    const l = d.lista || [], x = RP_KIV.kiszemelt ? l.find(y => y.id === RP_KIV.kiszemelt) : null; if(RP_KIV.kiszemelt && !x) RP_KIV.kiszemelt = null;
    rpJelol('kiszemelt', 'data-kszszerk');
    if(!x){
        const ny = l.filter(y => !y.vett), ev = ezMa().slice(0, 4), idei = l.filter(y => y.vett && String(y.vett).startsWith(ev));
        const ft = n => n ? pzFt(n) + '<small> Ft</small>' : '—';
        const kat = KSZ_KAT.map(k => [k, ny.filter(y => (y.kat || 'egyeb') === k[0])]).filter(z => z[1].length);
        rpKeret(p, { uj: '', fej: rpAttekFej('Kattints egy tételre a részleteihez'),
            test: `<div class="pv-rp-csempek">${rpCs('Kiszemelt', ny.length)}${rpCs('Összesen kb.', ft(ny.reduce((a, y) => a + (y.ar || 0), 0)))}${rpCs('Megvett ' + ev + '-ben', idei.length)}${rpCs('Erre ment el', ft(idei.reduce((a, y) => a + (y.ar || 0), 0)))}</div>
                ${kat.length ? rpCim('Kategóriák szerint') + rpSorok(kat.map(([k, t]) => rpSor(`<i class="pv-rp-pont" style="--c:${k[2]}"></i>${esc(k[1])}`, `${t.length} db${t.some(y => y.ar) ? ' · ' + pzFt(t.reduce((a, y) => a + (y.ar || 0), 0)) + ' Ft' : ''}`))) : ''}
                ${!l.length ? '<p class="pv-rp-ures">Írd be a lista tetején, mit szemeltél ki – ha megvetted, pipáld ki.</p>' : ''}` });
        return;
    }
    const k = kszKat(x.kat), link = x.link && ezLinkOk(x.link) ? x.link : '', dom = link ? (() => { try { return new URL(link).hostname.replace(/^www\./, ''); } catch(e){ return ''; } })() : '';
    rpKeret(p, { uj: x.id, fej: `<span class="pv-rp-ik" style="--c:${k[2]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1zM9 8V6a3 3 0 0 1 6 0v2"/></svg></span><span class="pv-rp-cim"><b>${esc(x.n)}</b><small>${esc(k[1])}</small></span>${rpX}`,
        test: `${x.ar ? `<div class="pv-rp-nagy"><b>${pzFt(x.ar)}<small> Ft</small></b><span>becsült ár</span></div>` : ''}
            ${x.vett ? `<div class="pv-rp-chip ok">✓ Megvetted ${esc(prvDatumSzo(x.vett))}</div>` : ''}
            ${rpSorok([rpSor('Kategória', esc(k[1])), rpSor('Felvéve', x.d ? esc(prvDatumSzo(String(x.d).slice(0, 10))) : ''), rpSor('Webshop', link ? `<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">${esc(dom || 'megnyitás')} ↗</a>` : '')])}
            ${x.megj ? rpCim('Megjegyzés') + `<p class="pv-rp-megj">${esc(x.megj)}</p>` : ''}`,
        lab: `<button type="button" class="btn primary" data-rpkszvett>${x.vett ? 'Mégsem vettem meg' : '✓ Megvettem'}</button><button type="button" class="btn" data-rpkszszerk>Szerkesztés</button>` });
}
// a sáv gombjai
document.addEventListener('click', async e => {
    const p = e.target.closest('.pv-rp'); if(!p) return;
    const lap = p.dataset.rplap, c = s => e.target.closest(s);
    if(c('[data-rpzar]')){ RP_KIV[lap] = null; rpFrissit(lap); return; }
    if(c('[data-rpemuj]')){ emModal(null); return; }
    if(c('[data-rpemszerk]')){ emModal(RP_KIV.emberek); return; }
    if(c('[data-rpemics]')){ const d = await prvBetolt('emberek'), ev = emEsemenyek(d).find(y => y.id === RP_KIV.emberek); if(ev) emIcs([ev], ev.n); return; }
    if(c('[data-rpkvuj]')){ kvModal(null); return; }
    if(c('[data-rpkvszerk]')){ kvModal(RP_KIV.konyvek); return; }
    if(c('[data-rpkszszerk]')){ kszSzerk(RP_KIV.kiszemelt); return; }
    if(c('[data-rpkszvett]')){ const d = await prvBetolt('kiszemelt'), x = (d.lista || []).find(y => y.id === RP_KIV.kiszemelt); if(!x) return;
        if(x.vett) delete x.vett; else x.vett = ezMa(); prvMent('kiszemelt'); renderKiszemelt(); return; }
    // a Kiszemeltek sávjában a listabeli gombok (pl. Legközelebb) – a többi lapon a lap saját kezelője intézi
    if(lap === 'kiszemelt'){ const sk = c('[data-kszszerk]'); if(sk) rpValaszt('kiszemelt', sk.dataset.kszszerk, kszSzerk); }
});

// ===================== GARDRÓB (Stoa) =====================
// Cipők (és később ruhák) rendszerezése: fotó, hol található, évszak, típus, alkalom, állapot, utoljára hordva.
// privat/{uid}_gardrob: { lista: [{ id, kat ('cipo'|'ruha'), n, kep (kép-azonosító), hely, evsz: ['tavasz','nyar','osz','tel'],
//   tip, alk, szin, marka, meret, all, megj, hordva ('YYYY-MM-DD'), d (felvéve, ISO) }] }
// A képek külön privát dokumentumban: privat/{uid}_gk_{képazonosító} = { mime, data (base64), created } – csak a gazdájuk olvashatja.
const GDR_KAT = [['cipo', 'Cipők', 'pár cipő', 'Új cipő'], ['ruha', 'Ruhák', 'ruhadarab', 'Új ruha']];
const GDR_EVSZ = [['tavasz', 'Tavasz', '🌸', '#16a34a'], ['nyar', 'Nyár', '☀️', '#ea9a0c'], ['osz', 'Ősz', '🍂', '#c2410c'], ['tel', 'Tél', '❄️', '#2563eb']];
const GDR_TIP = {
    cipo: ['Edzőcipő', 'Futócipő', 'Elmenős cipő', 'Elegáns cipő', 'Hétköznapi cipő', 'Bakancs', 'Csizma', 'Túracipő', 'Szandál', 'Papucs', 'Otthoni', 'Egyéb'],
    ruha: ['Póló / felső', 'Ing / blúz', 'Pulóver', 'Nadrág', 'Szoknya / ruha', 'Kabát / dzseki', 'Öltöny / zakó', 'Sportruha', 'Egyéb'],
};
const GDR_ALK = ['Hétköznapi', 'Munka', 'Elegáns', 'Sport', 'Otthon'];
const GDR_ALL = [['uj', 'Új', '#16a34a'], ['jo', 'Jó', '#2563eb'], ['kopott', 'Kopott', '#a16207'], ['javit', 'Javításra vár', '#c2410c'], ['selejt', 'Kiselejtezendő', '#be123c']];
const GDR_REG_NAP = 180;   // ennyi nap után számít „rég nem hordott”-nak
// kié a gardrób: a régi (személy nélküli) darabok Rékáé
const GDR_SZEM = [['reka', 'Réka'], ['milla', 'Milla'], ['mark', 'Márk']];
const gdrSzemOf = x => (x && x.sz) || 'reka';
let gdrSzem = (() => { try { const v = localStorage.getItem('sf_gdr_szem'); return GDR_SZEM.some(z => z[0] === v) ? v : 'reka'; } catch(_){ return 'reka'; } })();
let gdrSzuroNyit = false;
let gdrKat = 'cipo', gdrEvsz = 'mind', gdrHely = '', gdrTip = '', gdrKeres = '', gdrRegi = false, gdrKitolt = false, gdrFel = null, gdrJelol = false;
const gdrJel = new Set();   // tömeges szerkesztéshez kijelölt darabok   // gdrFel: { kesz, ossz, hiba }
const gdrMostEvsz = () => { const h = new Date().getMonth(); return h >= 2 && h <= 4 ? 'tavasz' : h >= 5 && h <= 7 ? 'nyar' : h >= 8 && h <= 10 ? 'osz' : 'tel'; };
const gdrNapja = d => d ? Math.floor((Date.now() - new Date(d + 'T12:00:00').getTime()) / 86400000) : null;
const gdrHordvaSzo = d => { const n = gdrNapja(d); if(n == null) return ''; return n <= 0 ? 'ma hordtad' : n === 1 ? 'tegnap hordtad' : n < 30 ? `${n} napja hordtad` : n < 365 ? `${Math.round(n / 30)} hónapja hordtad` : 'több mint egy éve hordtad'; };
// ---- képek: tömörítés (max 1000 px, JPEG) és betöltés gyorsítótárral
function gdrKepTomorit(file){
    return new Promise((ok, hiba) => {
        const url = URL.createObjectURL(file), img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(url);
            for(const [px, q] of [[1000, .82], [800, .76], [600, .7]]){
                const ar = Math.min(1, px / Math.max(img.naturalWidth, img.naturalHeight));
                const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * ar); c.height = Math.round(img.naturalHeight * ar);
                const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
                const d = c.toDataURL('image/jpeg', q);
                if(d.length < 700000 || px === 600) return ok({ mime: 'image/jpeg', data: d.split(',')[1], url: d });
            }
        };
        img.onerror = () => { URL.revokeObjectURL(url); hiba(new Error('Ezt a képet nem sikerült megnyitni.')); };
        img.src = url;
    });
}
// kép elforgatása 90°-kal (irany: 1 = jobbra, -1 = balra) – az új változat JPEG-ként
function gdrKepForgat(url, irany){
    return new Promise((ok, hiba) => {
        const img = new Image();
        img.onload = () => {
            const c = document.createElement('canvas'); c.width = img.naturalHeight; c.height = img.naturalWidth;
            const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
            x.translate(c.width / 2, c.height / 2); x.rotate(irany * Math.PI / 2); x.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
            const d = c.toDataURL('image/jpeg', .86); ok({ mime: 'image/jpeg', data: d.split(',')[1], url: d });
        };
        img.onerror = () => hiba(new Error('A képet nem sikerült elforgatni.'));
        img.src = url;
    });
}
const gdrKepCache = new Map();
function gdrKep(kid){
    if(!kid) return Promise.resolve(null);
    if(gdrKepCache.has(kid)) return gdrKepCache.get(kid);
    const uid = ezUid();
    const p = (uid && typeof window.sfGetPrivatStrict === 'function' ? window.sfGetPrivatStrict(uid, 'gk_' + kid) : Promise.resolve(null))
        .then(d => d && d.data ? `data:${d.mime || 'image/jpeg'};base64,${d.data}` : null).catch(() => { gdrKepCache.delete(kid); return null; });
    gdrKepCache.set(kid, p); return p;
}
function gdrKepekBetolt(gyoker){
    gyoker.querySelectorAll('img[data-gdrkep]').forEach(i => { gdrKep(i.dataset.gdrkep).then(u => { if(u){ i.src = u; i.closest('.gdr-foto')?.classList.add('van'); } }); });
}
async function gdrKepMent(kep){
    const uid = ezUid(); if(!uid || typeof window.sfSavePrivat !== 'function') throw new Error('A kép mentéséhez be kell jelentkezni.');
    const kid = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await window.sfSavePrivat(uid, 'gk_' + kid, { mime: kep.mime, data: kep.data, created: new Date().toISOString() });
    gdrKepCache.set(kid, Promise.resolve(kep.url));
    return kid;
}
function gdrKepTorol(kid){
    const uid = ezUid(); gdrKepCache.delete(kid);
    if(uid && kid && typeof window.sfDeletePrivat === 'function') window.sfDeletePrivat(uid, 'gk_' + kid).catch(() => {});
}
// ---- oldal
const GDR_IKON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 16.5c0-1.2.8-2 2-2.3l4.2-1 3-5.2 2.3 1.2-.8 2.3 3.6 2.4c1.9.4 3.7 1.3 3.7 3.1v1.5H3z"/><path d="M3 18.5h18"/></svg>';
async function renderGardrob(){
    const host = document.getElementById('gdrBody'); if(!host) return;
    if(ezMasNezet()){ host.innerHTML = `<div class="card pv-ures">A gardrób privát – ránézés módban nem látszik.</div>`; return; }
    if(!host.innerHTML) host.innerHTML = sfVaz();
    const d = await prvBetolt('gardrob'); if(!Array.isArray(d.lista)) d.lista = [];
    if(!prvLap('gardrob')) return;
    const kat = GDR_KAT.find(k => k[0] === gdrKat) || GDR_KAT[0];
    const szemNev = (GDR_SZEM.find(z => z[0] === gdrSzem) || GDR_SZEM[0])[1];
    const sajat = d.lista.filter(x => (x.kat || 'cipo') === kat[0] && gdrSzemOf(x) === gdrSzem);
    const helyek = [...new Set(sajat.map(x => (x.hely || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'hu'));
    if(gdrHely && !helyek.includes(gdrHely)) gdrHely = '';
    // típusok a listában: az alaplista sorrendjében, majd a régebbi / egyéni típusok
    const alapTip = GDR_TIP[kat[0]] || [], tipusok = [...alapTip, ...new Set(sajat.map(x => x.tip).filter(t => t && !alapTip.includes(t)))].filter(t => sajat.some(x => x.tip === t));
    if(gdrTip && !tipusok.includes(gdrTip)) gdrTip = '';
    const most = gdrMostEvsz(), q = nlNorm(gdrKeres || '');
    const latszik = sajat.filter(x => (gdrEvsz === 'mind' || (x.evsz || []).includes(gdrEvsz)) && (!gdrHely || (x.hely || '').trim() === gdrHely)
        && (!gdrTip || x.tip === gdrTip) && (!gdrRegi || (gdrNapja(x.hordva) ?? 9999) >= GDR_REG_NAP) && (!gdrKitolt || x.uj)
        && (!q || nlNorm([x.n, x.hely, x.tip, x.szin, x.marka, x.megj].join(' ')).includes(q)))
        .sort((a, b) => String(a.hely || '~').localeCompare(String(b.hely || '~'), 'hu') || String(a.n || '').localeCompare(String(b.n || ''), 'hu'));
    const szezonDb = sajat.filter(x => (x.evsz || []).includes(most)).length;
    const regiDb = sajat.filter(x => (gdrNapja(x.hordva) ?? 9999) >= GDR_REG_NAP).length;
    const ujDb = sajat.filter(x => x.uj).length; if(!ujDb) gdrKitolt = false;
    const chip = (attr, k, n, on, c) => `<button type="button" class="${on ? 'on' : ''}" ${attr}="${esc(k)}"${c ? ` style="--c:${c}"` : ''}>${n}</button>`;
    const kartya = x => { const all = GDR_ALL.find(a => a[0] === x.all);
        return `<button type="button" class="gdr-k${gdrJelol ? ' jelol' : ''}${gdrJel.has(x.id) ? ' jel' : ''}" ${gdrJelol ? 'data-gdrjel' : 'data-gdrszerk'}="${esc(x.id)}">${gdrJelol ? '<i class="gdr-pipa" aria-hidden="true">✓</i>' : ''}
            <span class="gdr-foto">${x.kep ? `<img data-gdrkep="${esc(x.kep)}" alt="">` : ''}<i>${GDR_IKON}</i>
                ${x.uj ? '<em class="gdr-all" style="--c:#7c3aed">Kitöltendő</em>' : all && ['javit', 'selejt'].includes(all[0]) ? `<em class="gdr-all" style="--c:${all[2]}">${esc(all[1])}</em>` : ''}</span>
            <span class="gdr-t"><b>${esc(x.n || 'Névtelen')}</b>
                <span class="gdr-hely">📍 ${x.hely ? esc(x.hely) : '<i>nincs megadva, hol van</i>'}</span>
                <span class="gdr-evsz">${GDR_EVSZ.map(([k, n, ik]) => `<span class="${(x.evsz || []).includes(k) ? 'on' : ''}" title="${n}">${ik}</span>`).join('')}</span>
                <small>${esc([x.tip, x.szin, x.meret ? x.meret + (kat[0] === 'cipo' ? '-es' : '') : ''].filter(Boolean).join(' · '))}${x.hordva ? `<span class="gdr-hordva">${esc(gdrHordvaSzo(x.hordva))}</span>` : ''}</small></span></button>`; };
    host.innerHTML = `
        <div class="sf-hos"><span class="c">${esc(szemNev)} gardróbja</span><b>${sajat.length}</b><span class="s">${sajat.length ? `${kat[2]}${helyek.length ? ` · ${helyek.length} helyen` : ''}${szezonDb ? ` · ${szezonDb} most szezonális` : ''}` : (kat[0] === 'cipo' ? 'a cipők fotóval, hogy mindig tudd, mi hol van' : 'a ruhák fotóval, hogy mindig tudd, mi hol van')}</span></div>
        <div class="gdr-szem" role="tablist">${GDR_SZEM.map(([k, n]) => `<button type="button" role="tab" class="${k === gdrSzem ? 'on' : ''}" data-gdrszem="${k}"><i style="background:${avatarColor(n).bg};color:${avatarColor(n).fg}">${esc(n[0])}</i>${esc(n)}<span>${d.lista.filter(x => gdrSzemOf(x) === k).length}</span></button>`).join('')}</div>
        <div class="gdr-fej">
            <div class="pv-chipek gdr-ful">${GDR_KAT.map(([k, n]) => chip('data-gdrkat', k, `${n} <span>${d.lista.filter(x => (x.kat || 'cipo') === k && gdrSzemOf(x) === gdrSzem).length}</span>`, k === kat[0])).join('')}</div>
            <div class="gdr-gombok"${sajat.length ? '' : ' hidden'}>
                ${sajat.length > 1 ? `<button type="button" class="gdr-tomeg gdr-jelgomb${gdrJelol ? ' on' : ''}" data-gdrjelol title="Tömeges szerkesztés">${gdrJelol ? '✕ <span>Kijelölés vége</span><em>Kész</em>' : '☑ <span>Tömeges szerkesztés</span><em>Szerkesztés</em>'}</button>` : ''}
                <label class="gdr-tomeg${gdrFel ? ' fut' : ''}" title="Több fotó kiválasztása egyszerre – az adatokat utána egyenként töltheted ki">📷 <span>Több fotó egyszerre</span><em>Több fotó</em><input type="file" accept="image/*" multiple data-gdrtomeg hidden${gdrFel ? ' disabled' : ''}></label>
                <button type="button" class="pv-kapsz gdr-uj" data-gdruj>＋ <span>${kat[3]}</span><em>Új</em></button>
            </div>
        </div>
        ${gdrFel ? `<section class="card pv-kartya gdr-fel-sav"><b>Fotók feltöltése… ${gdrFel.kesz} / ${gdrFel.ossz}</b>${gdrFel.hiba ? `<small>${gdrFel.hiba} kép nem sikerült</small>` : ''}<div class="tp3-sav"><s style="width:${Math.round(gdrFel.kesz / gdrFel.ossz * 100)}%;background:#284a90"></s></div></section>` : ''}
        ${ujDb ? `<section class="card pv-kartya gdr-kitolt-sav"><span><b>${ujDb} ${kat[0] === 'cipo' ? 'cipő' : 'ruha'} adatai kitöltendők</b><small>hol van, évszak, típus – egyenként, a „Mentés és következő” gombbal gyorsan végigmehetsz rajtuk</small></span>
            <button type="button" class="pv-kapsz" data-gdrkovetkezo>Kitöltés indítása</button></section>` : ''}
        ${sajat.length ? (() => { const aktiv = [gdrEvsz !== 'mind', !!gdrTip, !!gdrHely, gdrRegi, gdrKitolt].filter(Boolean).length;
            const sel = (attr, ertek, mind, opts) => `<select data-${attr}><option value="">${mind}</option>${opts.map(([v, n]) => `<option value="${esc(v)}"${v === ertek ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
            return `<section class="card pv-kartya gdr-szuro${gdrSzuroNyit ? ' nyit' : ''}">
            <div class="gdr-szuro-f"><input type="search" class="gdr-keres" data-gdrkeres value="${esc(gdrKeres)}" placeholder="Keresés: név, hely, szín, márka…" aria-label="Keresés">
                <button type="button" class="gdr-szuro-g${aktiv ? ' akt' : ''}" data-gdrszuronyit aria-expanded="${gdrSzuroNyit}">Szűrők${aktiv ? ` <b>${aktiv}</b>` : ''} <i>${gdrSzuroNyit ? '▴' : '▾'}</i></button></div>
            ${gdrSzuroNyit ? `<div class="gdr-szuro-b">
                <label><span>Évszak</span>${sel('gdrsevsz', gdrEvsz === 'mind' ? '' : gdrEvsz, 'Mind', GDR_EVSZ.map(([k, n, ik]) => [k, `${ik} ${n}${k === most ? ' (most)' : ''}`]))}</label>
                ${tipusok.length ? `<label><span>Típus</span>${sel('gdrstip', gdrTip, 'Mind', tipusok.map(t => [t, `${t} (${sajat.filter(x => x.tip === t).length})`]))}</label>` : ''}
                ${helyek.length ? `<label><span>Hely</span>${sel('gdrshely', gdrHely, 'Mind', helyek.map(h => [h, h]))}</label>` : ''}
                <div class="gdr-szuro-k">${regiDb ? chip('data-gdrregi', '1', `Rég nem hordott <span>${regiDb}</span>`, gdrRegi) : ''}${ujDb ? chip('data-gdrkitolt', '1', `Kitöltendő <span>${ujDb}</span>`, gdrKitolt, '#7c3aed') : ''}
                    ${aktiv ? '<button type="button" class="gdr-kepki" data-gdrszurotorol>Szűrők törlése</button>' : ''}</div>
            </div>` : ''}
        </section>`; })() : ''}
        ${gdrJelol ? `<div class="gdr-jelsav"><b>${gdrJel.size} kijelölve</b><button type="button" class="gdr-kepki" data-gdrjelmind>${latszik.length && latszik.every(x => gdrJel.has(x.id)) ? 'Kijelölés törlése' : `Mind (${latszik.length})`}</button>
            <span class="gdr-jelsav-g"><button type="button" class="gdr-kepki gdr-piros" data-gdrjeltorol${gdrJel.size ? '' : ' disabled'}>Törlés</button><button type="button" class="pv-kapsz" data-gdrjelszerk${gdrJel.size ? '' : ' disabled'}>Szerkesztés (${gdrJel.size})</button></span></div>` : ''}
        ${latszik.length ? `<div class="gdr-racs">${latszik.map(kartya).join('')}</div>`
            : sajat.length ? '<section class="card pv-kartya pv-ures-k"><p>Nincs a szűrésnek megfelelő darab.</p></section>'
            : `<section class="card pv-kartya pv-ures-k gdr-ures"><h4 class="pv-cim">${kat[0] === 'cipo' ? 'Fotózd le a cipőidet' : 'Fotózd le a ruháidat'}</h4>
                <p>Egy kép, és hogy hol van (pl. „Előszoba szekrény, felső polc” vagy „Padlás, kék doboz”), meg hogy melyik évszakban hordod. Így szezonváltáskor egy pillantással látod, mit hol keress.</p>
                <div class="gdr-ures-g"><label class="pv-kapsz gdr-tomeg-n">📷 Több fotó egyszerre<input type="file" accept="image/*" multiple data-gdrtomeg hidden></label><button type="button" class="gdr-kepki" data-gdruj>＋ ${kat[3]} egyenként</button></div>
                <p class="gdr-tipp">Első alkalommal érdemes az összes fotót egyszerre kiválasztani – mindegyikből kártya lesz, az adatokat utána töltöd ki.</p></section>`}`;
    gdrKepekBetolt(host);
}
// ---- szerkesztő ablak (új és meglévő)
async function gdrSzerk(id){
    const d = await prvBetolt('gardrob'); if(!Array.isArray(d.lista)) d.lista = [];
    const regi = id ? d.lista.find(y => y.id === id) : null; if(id && !regi) return;
    const x = regi ? JSON.parse(JSON.stringify(regi)) : { kat: gdrKat, sz: gdrSzem, evsz: [gdrMostEvsz()] };
    x.sz = gdrSzemOf(x);
    x.evsz = x.evsz || [];
    let ujKep = null, kepTorles = false, ment = false, forog = false;
    if(x.uj) x.alapNev = x.n;
    // a következő kitöltendő darab (ugyanabban a kategóriában) – a „Mentés és következő” gombhoz
    const kovetkezo = () => gdrElsoUj(d.lista, x.kat || 'cipo', x.id, gdrSzemOf(regi || x));
    const helyek = [...new Set(d.lista.map(y => (y.hely || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'hu'));
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    const rajz = () => {
        const tipek = [...(GDR_TIP[x.kat] || GDR_TIP.cipo)]; if(x.tip && !tipek.includes(x.tip)) tipek.unshift(x.tip);
        ov.innerHTML = `<div class="modal pv-modal gdr-modal"><div class="modal-head"><h3>${regi ? esc(x.n || x.alapNev || 'Darab') : (x.kat === 'ruha' ? 'Új ruha' : 'Új cipő')}</h3><button class="modal-x" data-gdrx aria-label="Bezárás">&times;</button></div>
            <div class="modal-body">
                <div class="gdr-m-foto"><span class="gdr-foto nagy${ujKep || (x.kep && !kepTorles) ? ' van' : ''}">${ujKep ? `<img src="${ujKep.url}" alt="">` : x.kep && !kepTorles ? `<img data-gdrkep="${esc(x.kep)}" alt="">` : ''}<i>${GDR_IKON}</i></span>
                    <div class="gdr-m-fg"><label class="pv-kapsz gdr-fel">${ujKep || (x.kep && !kepTorles) ? 'Másik fotó' : 'Fotó készítése / feltöltése'}<input type="file" accept="image/*" data-gdrfajl hidden></label>
                    ${ujKep || (x.kep && !kepTorles) ? '<span class="gdr-forgat"><button type="button" class="gdr-kepki" data-gdrforgat="-1" title="Forgatás balra" aria-label="Forgatás balra">↺</button><button type="button" class="gdr-kepki" data-gdrforgat="1" title="Forgatás jobbra" aria-label="Forgatás jobbra">↻</button><button type="button" class="gdr-kepki" data-gdrkepki>Fotó törlése</button></span>' : ''}<small>Telefonon rögtön a kamera is választható.</small></div></div>
                ${x.uj ? `<p class="gdr-m-uj">Kitöltendő · még ${d.lista.filter(y => y.uj && y.id !== x.id && (y.kat || 'cipo') === (x.kat || 'cipo') && gdrSzemOf(y) === gdrSzemOf(regi || x)).length} vár utána</p>` : ''}
                <label class="pv-mezo"><span>Megnevezés</span><input type="text" data-f="n" value="${esc(x.uj && x.n === x.alapNev ? '' : x.n || '')}" maxlength="80" placeholder="${x.uj ? esc(x.n) : x.kat === 'ruha' ? 'pl. Kék farmerdzseki' : 'pl. Fekete bőr bakancs'}"></label>
                <label class="pv-mezo"><span>Hol található?</span><input type="text" data-f="hely" value="${esc(x.hely || '')}" maxlength="80" list="gdrHelyek" placeholder="pl. Előszoba szekrény, felső polc"></label>
                <datalist id="gdrHelyek">${helyek.map(h => `<option value="${esc(h)}">`).join('')}</datalist>
                ${helyek.length ? `<div class="pv-chipek gdr-m-helyek">${helyek.slice(0, 8).map(h => `<button type="button" data-gdrhelyv="${esc(h)}">📍 ${esc(h)}</button>`).join('')}</div>` : ''}
                <div class="pv-mezo"><span>Évszak <i>(többet is választhatsz)</i></span><div class="pv-chipek">${GDR_EVSZ.map(([k, n, ik, c]) => `<button type="button" data-gdrme="${k}" style="--c:${c}" class="${x.evsz.includes(k) ? 'on' : ''}">${ik} ${n}</button>`).join('')}
                    <button type="button" data-gdrme="egesz" class="${x.evsz.length === 4 ? 'on' : ''}">Egész évben</button></div></div>
                <div class="pv-mezo"><span>Típus</span><div class="pv-chipek">${tipek.map(t => `<button type="button" data-gdrmt="${esc(t)}" class="${x.tip === t ? 'on' : ''}">${esc(t)}</button>`).join('')}</div></div>
                <div class="pv-mezo"><span>Alkalom</span><div class="pv-chipek">${GDR_ALK.map(t => `<button type="button" data-gdrma="${esc(t)}" class="${x.alk === t ? 'on' : ''}">${esc(t)}</button>`).join('')}</div></div>
                <div class="gdr-m-sor"><label class="pv-mezo"><span>Szín</span><input type="text" data-f="szin" value="${esc(x.szin || '')}" maxlength="40" placeholder="pl. fekete"></label>
                    <label class="pv-mezo"><span>Márka</span><input type="text" data-f="marka" value="${esc(x.marka || '')}" maxlength="40" placeholder="pl. Nike"></label>
                    <label class="pv-mezo"><span>Méret</span><input type="text" data-f="meret" value="${esc(x.meret || '')}" maxlength="12" placeholder="${x.kat === 'ruha' ? 'pl. M' : 'pl. 43'}"></label></div>
                <div class="pv-mezo"><span>Állapot</span><div class="pv-chipek">${GDR_ALL.map(([k, n, c]) => `<button type="button" data-gdrmall="${k}" style="--c:${c}" class="${x.all === k ? 'on' : ''}">${esc(n)}</button>`).join('')}</div></div>
                <label class="pv-mezo"><span>Megjegyzés</span><input type="text" data-f="megj" value="${esc(x.megj || '')}" maxlength="160" placeholder="pl. talpa cserélendő, ehhez a zakóhoz megy"></label>
                <div class="gdr-m-hordva"><span>${x.hordva ? esc(gdrHordvaSzo(x.hordva)) + ' (' + esc(x.hordva.replace(/-/g, '.')) + ')' : 'Még nem jelölted, mikor hordtad.'}</span><button type="button" class="gdr-kepki" data-gdrhordtam>👟 Ma hordtam</button></div>
                <div class="pv-mezo"><span>Kié?</span><div class="pv-chipek">${GDR_SZEM.map(([k, n]) => `<button type="button" data-gdrmsz="${k}" class="${x.sz === k ? 'on' : ''}">${esc(n)}</button>`).join('')}</div></div>
                ${regi ? '' : `<div class="pv-chipek gdr-m-kat">${GDR_KAT.map(([k, n]) => `<button type="button" data-gdrmk="${k}" class="${x.kat === k ? 'on' : ''}">${k === 'ruha' ? 'Ruha' : 'Cipő'}</button>`).join('')}</div>`}
                <div class="pz-hiba" data-gdrh></div>
            </div>
            <div class="modal-foot">${regi ? '<button class="btn pv-torol" data-gdrtorol>Törlés</button>' : ''}${kovetkezo() ? `<button class="btn gdr-m-tov" data-gdrment="tov">${ment ? 'Mentés…' : 'Mentés és következő ›'}</button>` : ''}<button class="pv-ment" data-gdrment>${ment ? 'Mentés…' : 'Mentés'}</button></div></div>`;
        gdrKepekBetolt(ov);
    };
    const mezok = () => ov.querySelectorAll('[data-f]').forEach(i => { x[i.dataset.f] = i.value; });
    rajz(); document.body.appendChild(ov);
    ov.addEventListener('change', async e => {
        if(!e.target.matches('[data-gdrfajl]')) return; const f = e.target.files && e.target.files[0]; if(!f) return;
        mezok(); const h = ov.querySelector('[data-gdrh]'); if(h) h.textContent = 'Fotó feldolgozása…';
        try { ujKep = await gdrKepTomorit(f); kepTorles = false; rajz(); } catch(err){ const h2 = ov.querySelector('[data-gdrh]'); if(h2) h2.textContent = err.message || String(err); }
    });
    ov.addEventListener('click', async e => {
        if(e.target === ov || e.target.closest('[data-gdrx]')) return ov.remove();
        const t = s => e.target.closest(s);
        if(t('[data-gdrkepki]')){ mezok(); ujKep = null; kepTorles = true; rajz(); return; }
        const fg = t('[data-gdrforgat]');
        if(fg){ mezok(); if(forog) return; forog = true;
            try { const src = ujKep ? ujKep.url : await gdrKep(x.kep); if(!src) throw new Error('A kép még töltődik – próbáld újra egy pillanat múlva.');
                ujKep = await gdrKepForgat(src, +fg.dataset.gdrforgat); kepTorles = false; rajz(); }
            catch(err){ const h = ov.querySelector('[data-gdrh]'); if(h) h.textContent = err.message || String(err); }
            forog = false; return; }
        if(t('[data-gdrhelyv]')){ const i = ov.querySelector('[data-f="hely"]'); i.value = t('[data-gdrhelyv]').dataset.gdrhelyv; return; }
        const ev = t('[data-gdrme]'); if(ev){ mezok(); const k = ev.dataset.gdrme;
            if(k === 'egesz') x.evsz = x.evsz.length === 4 ? [] : GDR_EVSZ.map(z => z[0]); else x.evsz = x.evsz.includes(k) ? x.evsz.filter(z => z !== k) : [...x.evsz, k];
            rajz(); return; }
        const tp = t('[data-gdrmt]'); if(tp){ mezok(); x.tip = x.tip === tp.dataset.gdrmt ? '' : tp.dataset.gdrmt; rajz(); return; }
        const al = t('[data-gdrma]'); if(al){ mezok(); x.alk = x.alk === al.dataset.gdrma ? '' : al.dataset.gdrma; rajz(); return; }
        const ap = t('[data-gdrmall]'); if(ap){ mezok(); x.all = x.all === ap.dataset.gdrmall ? '' : ap.dataset.gdrmall; rajz(); return; }
        const ms = t('[data-gdrmsz]'); if(ms){ mezok(); x.sz = ms.dataset.gdrmsz; rajz(); return; }
        const kk = t('[data-gdrmk]'); if(kk){ mezok(); x.kat = kk.dataset.gdrmk; x.tip = ''; rajz(); return; }
        if(t('[data-gdrhordtam]')){ mezok(); x.hordva = ezMa(); rajz(); return; }
        if(t('[data-gdrtorol]')){ if(!confirm(`Törlöd: ${regi.n || 'ezt a darabot'}?`)) return;
            if(regi.kep) gdrKepTorol(regi.kep); d.lista = d.lista.filter(y => y !== regi); prvMent('gardrob'); ov.remove(); renderGardrob(); return; }
        if(!t('[data-gdrment]') || ment) return;
        mezok();
        const tovabb = t('[data-gdrment]').dataset.gdrment === 'tov' ? kovetkezo() : null;
        const h = ov.querySelector('[data-gdrh]'), n = String(x.n || '').trim() || (x.uj ? x.alapNev || '' : '');
        if(!n){ h.textContent = 'Adj neki egy nevet (pl. „Fekete bőr bakancs”).'; return; }
        ment = true; rajz();
        try {
            if(ujKep){ const kid = await gdrKepMent(ujKep); if(x.kep) gdrKepTorol(x.kep); x.kep = kid; }
            else if(kepTorles && x.kep){ gdrKepTorol(x.kep); delete x.kep; }
        } catch(err){ ment = false; rajz(); ov.querySelector('[data-gdrh]').textContent = 'A fotó mentése nem sikerült: ' + (err.message || err); return; }
        const tiszta = { id: regi ? regi.id : prvUjId(), kat: x.kat || 'cipo', sz: x.sz || 'reka', n, d: regi ? regi.d : new Date().toISOString() };
        ['kep', 'hely', 'tip', 'alk', 'szin', 'marka', 'meret', 'all', 'megj', 'hordva'].forEach(k => { const v = typeof x[k] === 'string' ? x[k].trim() : x[k]; if(v) tiszta[k] = v; });
        if(x.evsz.length) tiszta.evsz = GDR_EVSZ.map(z => z[0]).filter(k => x.evsz.includes(k));
        if(regi) Object.keys(regi).forEach(k => delete regi[k]);
        if(regi) Object.assign(regi, tiszta); else d.lista.unshift(tiszta);
        gdrKat = tiszta.kat;
        prvMent('gardrob'); ov.remove(); renderGardrob();
        if(tovabb) setTimeout(() => gdrSzerk(tovabb.id), 60);
    });
    if(!regi || x.uj) setTimeout(() => ov.querySelector('[data-f="n"]')?.focus(), 30);
}
window.sfShowGardrob = function(){ renderGardrob(); };
document.addEventListener('click', e => {
    if(!e.target.closest || !e.target.closest('#gdrBody')) return;
    const t = s => e.target.closest(s);
    if(t('[data-gdruj]')){ gdrSzerk(null); return; }
    const sz = t('[data-gdrszerk]'); if(sz){ gdrSzerk(sz.dataset.gdrszerk); return; }
    const k = t('[data-gdrkat]'); if(k){ gdrKat = k.dataset.gdrkat; gdrHely = ''; gdrTip = ''; gdrKeres = ''; renderGardrob(); return; }
    const ev = t('[data-gdrevsz]'); if(ev){ gdrEvsz = ev.dataset.gdrevsz; renderGardrob(); return; }
    const h = t('[data-gdrhely]'); if(h){ gdrHely = h.dataset.gdrhely; renderGardrob(); return; }
    if(t('[data-gdrregi]')){ gdrRegi = !gdrRegi; renderGardrob(); return; }
    const tp = t('[data-gdrtip]'); if(tp){ gdrTip = tp.dataset.gdrtip; renderGardrob(); return; }
    if(t('[data-gdrkitolt]')){ gdrKitolt = !gdrKitolt; renderGardrob(); return; }
    const sz2 = t('[data-gdrszem]'); if(sz2){ gdrSzem = sz2.dataset.gdrszem; try { localStorage.setItem('sf_gdr_szem', gdrSzem); } catch(_){} gdrHely = ''; gdrTip = ''; gdrKeres = ''; gdrKitolt = false; gdrJel.clear(); gdrJelol = false; renderGardrob(); return; }
    if(t('[data-gdrszuronyit]')){ gdrSzuroNyit = !gdrSzuroNyit; renderGardrob(); return; }
    if(t('[data-gdrszurotorol]')){ gdrEvsz = 'mind'; gdrTip = ''; gdrHely = ''; gdrRegi = false; gdrKitolt = false; renderGardrob(); return; }
    if(t('[data-gdrjelol]')){ gdrJelol = !gdrJelol; gdrJel.clear(); renderGardrob(); return; }
    const jl = t('[data-gdrjel]'); if(jl){ const id = jl.dataset.gdrjel; gdrJel.has(id) ? gdrJel.delete(id) : gdrJel.add(id); renderGardrob(); return; }
    if(t('[data-gdrjelmind]')){ const ids = [...document.querySelectorAll('#gdrBody [data-gdrjel]')].map(b => b.dataset.gdrjel);
        if(ids.every(id => gdrJel.has(id))) ids.forEach(id => gdrJel.delete(id)); else ids.forEach(id => gdrJel.add(id)); renderGardrob(); return; }
    if(t('[data-gdrjelszerk]') && gdrJel.size){ gdrTomegSzerk(); return; }
    if(t('[data-gdrjeltorol]') && gdrJel.size){ prvBetolt('gardrob').then(d => { if(!confirm(`Törlöd a kijelölt ${gdrJel.size} darabot? Ez nem vonható vissza.`)) return;
        d.lista.filter(x => gdrJel.has(x.id)).forEach(x => { if(x.kep) gdrKepTorol(x.kep); }); d.lista = d.lista.filter(x => !gdrJel.has(x.id));
        gdrJel.clear(); gdrJelol = false; prvMent('gardrob'); renderGardrob(); }); return; }
    if(t('[data-gdrkovetkezo]')){ prvBetolt('gardrob').then(d => { const x = gdrElsoUj(d.lista || [], gdrKat); if(x) gdrSzerk(x.id); }); return; }
});
// Tömeges szerkesztés: csak amit itt megadsz, az változik a kijelölt darabokon – az üresen hagyott mezők érintetlenek
async function gdrTomegSzerk(){
    const d = await prvBetolt('gardrob'), l = (d.lista || []).filter(x => gdrJel.has(x.id)); if(!l.length) return;
    const kat = l.every(x => (x.kat || 'cipo') === 'ruha') ? 'ruha' : 'cipo';
    const v = { evsz: null, tip: '', alk: '', all: '', sz: '', kesz: l.some(x => x.uj) };
    const helyek = [...new Set(d.lista.map(y => (y.hely || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'hu'));
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    const rajz = () => {
        const be = (attr, k, n, on, c) => `<button type="button" data-${attr}="${esc(k)}"${c ? ` style="--c:${c}"` : ''} class="${on ? 'on' : ''}">${n}</button>`;
        ov.innerHTML = `<div class="modal pv-modal gdr-modal"><div class="modal-head"><h3>${l.length} darab szerkesztése</h3><button class="modal-x" data-tx aria-label="Bezárás">&times;</button></div>
            <div class="modal-body">
                <p class="gdr-tipp" style="margin:0 0 12px">Csak az változik, amit itt megadsz – az üresen hagyott mezők és a nem kiválasztott gombok a darabokon maradnak, ahogy vannak.</p>
                <label class="pv-mezo"><span>Hol található?</span><input type="text" data-tf="hely" maxlength="80" list="gdrTHelyek" placeholder="nem változik"></label>
                <datalist id="gdrTHelyek">${helyek.map(h => `<option value="${esc(h)}">`).join('')}</datalist>
                ${helyek.length ? `<div class="pv-chipek gdr-m-helyek">${helyek.slice(0, 8).map(h => `<button type="button" data-thely="${esc(h)}">📍 ${esc(h)}</button>`).join('')}</div>` : ''}
                <div class="pv-mezo"><span>Évszak ${v.evsz ? '<i>(ez lesz az új évszak-beállítás)</i>' : '<i>(nem változik)</i>'}</span><div class="pv-chipek">${GDR_EVSZ.map(([k, n, ik, c]) => be('tev', k, `${ik} ${n}`, v.evsz && v.evsz.includes(k), c)).join('')}${be('tev', 'egesz', 'Egész évben', v.evsz && v.evsz.length === 4)}${v.evsz ? be('tev', 'vissza', '↺ nem változik') : ''}</div></div>
                <div class="pv-mezo"><span>Típus</span><div class="pv-chipek">${(GDR_TIP[kat] || []).map(t => be('ttip', t, esc(t), v.tip === t)).join('')}</div></div>
                <div class="pv-mezo"><span>Alkalom</span><div class="pv-chipek">${GDR_ALK.map(t => be('talk', t, esc(t), v.alk === t)).join('')}</div></div>
                <div class="gdr-m-sor"><label class="pv-mezo"><span>Szín</span><input type="text" data-tf="szin" maxlength="40" placeholder="nem változik"></label>
                    <label class="pv-mezo"><span>Márka</span><input type="text" data-tf="marka" maxlength="40" placeholder="nem változik"></label>
                    <label class="pv-mezo"><span>Méret</span><input type="text" data-tf="meret" maxlength="12" placeholder="—"></label></div>
                <div class="pv-mezo"><span>Állapot</span><div class="pv-chipek">${GDR_ALL.map(([k, n, c]) => be('tall', k, esc(n), v.all === k, c)).join('')}</div></div>
                <div class="pv-mezo"><span>Áthelyezés másik gardróbba <i>(nem kötelező)</i></span><div class="pv-chipek">${GDR_SZEM.map(([k, n]) => be('tsz', k, esc(n), v.sz === k)).join('')}</div></div>
                ${l.some(x => x.uj) ? `<label class="sb-kapcs gdr-t-kesz"><input type="checkbox" data-tkesz${v.kesz ? ' checked' : ''}> Kitöltöttnek jelölöm (lekerül a „Kitöltendő” címke)</label>` : ''}
            </div>
            <div class="modal-foot"><button class="pv-ment" data-tment>Alkalmazás ${l.length} darabra</button></div></div>`;
    };
    const mezok = () => { const o = {}; ov.querySelectorAll('[data-tf]').forEach(i => { o[i.dataset.tf] = i.value.trim(); }); return o; };
    let tart = {};
    const ujra = () => { tart = Object.assign(tart, mezok()); rajz(); ov.querySelectorAll('[data-tf]').forEach(i => { i.value = tart[i.dataset.tf] || ''; }); };
    rajz(); document.body.appendChild(ov);
    ov.addEventListener('change', e => { if(e.target.matches('[data-tkesz]')) v.kesz = e.target.checked; });
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-tx]')) return ov.remove();
        const t = s => e.target.closest(s);
        const h = t('[data-thely]'); if(h){ ov.querySelector('[data-tf="hely"]').value = h.dataset.thely; return; }
        const ev = t('[data-tev]'); if(ev){ const k = ev.dataset.tev;
            if(k === 'vissza') v.evsz = null; else if(k === 'egesz') v.evsz = v.evsz && v.evsz.length === 4 ? [] : GDR_EVSZ.map(z => z[0]);
            else { v.evsz = v.evsz || []; v.evsz = v.evsz.includes(k) ? v.evsz.filter(z => z !== k) : [...v.evsz, k]; }
            ujra(); return; }
        for(const [a, m] of [['ttip', 'tip'], ['talk', 'alk'], ['tall', 'all'], ['tsz', 'sz']]){ const b = t(`[data-${a}]`); if(b){ const val = b.dataset[a]; v[m] = v[m] === val ? '' : val; ujra(); return; } }
        if(!t('[data-tment]')) return;
        const m = mezok();
        l.forEach(x => {
            ['hely', 'szin', 'marka', 'meret'].forEach(k => { if(m[k]) x[k] = m[k]; });
            ['tip', 'alk', 'all', 'sz'].forEach(k => { if(v[k]) x[k] = v[k]; });
            if(v.evsz){ const e2 = GDR_EVSZ.map(z => z[0]).filter(k => v.evsz.includes(k)); if(e2.length) x.evsz = e2; else delete x.evsz; }
            if(v.kesz) delete x.uj;
        });
        prvMent('gardrob'); ov.remove(); gdrJel.clear(); gdrJelol = false; renderGardrob();
    });
}
// a legrégebben feltöltött kitöltendő darab (feltöltési sorrendben: Cipő 1, 2, 3 …)
const gdrElsoUj = (lista, kat, kiveve, sz) => lista.filter(y => y.uj && y.id !== kiveve && (y.kat || 'cipo') === kat && gdrSzemOf(y) === (sz || gdrSzem)).sort((a, b) => String(a.d || '').localeCompare(String(b.d || '')))[0];
// Tömeges feltöltés: minden kiválasztott fotóból egy „Kitöltendő” kártya (Cipő 1, Cipő 2 …); az adatokat utána egyenként
async function gdrTomeges(files){
    const l = [...(files || [])].filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|webp|gif)$/i.test(f.name)); if(!l.length || gdrFel) return;
    const d = await prvBetolt('gardrob'); if(!Array.isArray(d.lista)) d.lista = [];
    const kat = gdrKat, szo = kat === 'ruha' ? 'Ruha' : 'Cipő';
    let sorsz = d.lista.filter(x => (x.kat || 'cipo') === kat && gdrSzemOf(x) === gdrSzem).length;
    gdrFel = { kesz: 0, ossz: l.length, hiba: 0 }; renderGardrob();
    for(const f of l){
        try {
            const kep = await gdrKepTomorit(f), kid = await gdrKepMent(kep);
            d.lista.unshift({ id: prvUjId(), kat, sz: gdrSzem, n: `${szo} ${++sorsz}`, kep: kid, uj: true, d: new Date().toISOString() });
            prvMent('gardrob');
        } catch(e){ gdrFel.hiba++; console.warn('Gardrób-fotó feltöltése sikertelen:', e); }
        gdrFel.kesz++; if(prvLap('gardrob')) renderGardrob();
    }
    const hiba = gdrFel.hiba; gdrFel = null; gdrKitolt = true;
    if(prvLap('gardrob')) await renderGardrob();
    if(hiba) alert(`${hiba} fotót nem sikerült feltölteni – próbáld meg újra egyenként.`);
}
document.addEventListener('change', e => {
    if(!e.target.matches) return;
    if(e.target.matches('#gdrBody [data-gdrsevsz]')){ gdrEvsz = e.target.value || 'mind'; renderGardrob(); return; }
    if(e.target.matches('#gdrBody [data-gdrstip]')){ gdrTip = e.target.value; renderGardrob(); return; }
    if(e.target.matches('#gdrBody [data-gdrshely]')){ gdrHely = e.target.value; renderGardrob(); return; }
    if(!e.target.matches('#gdrBody [data-gdrtomeg]')) return;
    const f = e.target.files; gdrTomeges(f); e.target.value = '';
});
document.addEventListener('input', e => {
    if(!e.target.matches || !e.target.matches('#gdrBody [data-gdrkeres]')) return;
    gdrKeres = e.target.value; const poz = e.target.selectionStart;
    clearTimeout(window.__gkKerT); window.__gkKerT = setTimeout(async () => { await renderGardrob(); const i = document.querySelector('#gdrBody [data-gdrkeres]'); if(i){ i.focus(); try { i.setSelectionRange(poz, poz); } catch(_){} } }, 200);
});

// ===================== MENTÉSEK =====================
// privat/{uid}_mentesek: { lista: [{ id, u (link), c (cím), m (megjegyzés / leírás), k (keresés – ha nincs link),
//   kep (előnézeti kép), osz (oldal neve), t: [címkék], d (ISO idő), fav, olv }] }
// Bárhonnan menthető: beillesztés, Android-megosztás (a Szem manifest share_target-je),
// könyvjelző-gomb (?ment=…&cim=…). A link címét / képét a linkInfo szerverfüggvény hozza.
let mtKer = '', mtSzuro = 'mind', mtKerNyit = false;
const mtLinkRe = /\bhttps?:\/\/[^\s<>"']+/i;
const mtDomain = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch(e){ return ''; } };
const MT_SZIN = ['#7c3aed', '#db2777', '#0891b2', '#16a34a', '#ea580c', '#2563eb', '#9333ea', '#0d9488'];
const mtBetuSzin = s => MT_SZIN[[...String(s || '?')].reduce((a, c) => a + c.charCodeAt(0), 0) % MT_SZIN.length];
function mtIdoSzo(iso){
    const d = new Date(iso); if(isNaN(d)) return '';
    const s = ezS(d), ma = ezMa(), p = n => String(n).padStart(2, '0');
    if(s === ma) return 'ma ' + p(d.getHours()) + ':' + p(d.getMinutes());
    if(s === ezPlusz(ma, -1)) return 'tegnap';
    return prvDatumSzo(s) + (s.slice(0, 4) !== ma.slice(0, 4) ? ' ' + s.slice(0, 4) : '');
}
function mtCsoport(iso){
    const s = ezS(new Date(iso)), ma = ezMa();
    if(s === ma) return 'Ma'; if(s === ezPlusz(ma, -1)) return 'Tegnap';
    if(s >= ezPlusz(ma, -6)) return 'Az elmúlt héten'; if(s.slice(0, 7) === ma.slice(0, 7)) return 'Ebben a hónapban';
    return PRV_HO[+s.slice(5, 7) - 1].replace(/^./, c => c.toUpperCase()) + ' ' + s.slice(0, 4);
}
// Szövegből (megosztás / beillesztés) link + maradék szöveg
function mtBontas(szoveg, cim, link){
    let u = String(link || '').trim(), t = String(szoveg || '').trim();
    if(!u){ const m = t.match(mtLinkRe); if(m){ u = m[0].replace(/[).,;!?]+$/, ''); t = t.replace(m[0], '').trim(); } }
    return { u, c: String(cim || '').replace(/\s+/g, ' ').trim(), m: t.replace(/[ \t]+/g, ' ').trim() };
}
// A Mentések menüpont megszűnt: minden mentés a Jegyzetekbe kerül (🔖 cím, „mentés” címke, a link a törzsben).
// A mentések listája megmarad a háttérben (duplázás-szűrés, visszavonás), de nem látszik.
function mtJegyzetAdat(x){
    const cim = '🔖 ' + String(x.c || x.k || mtDomain(x.u) || 'Mentés').slice(0, 140);
    const body = [x.u ? x.u : (x.k ? 'Keresés: https://www.google.com/search?q=' + encodeURIComponent(x.k) : ''), x.m && x.m !== x.k ? x.m : '', x.osz ? 'Oldal: ' + x.osz : '',
        x.d ? 'Mentve: ' + prvDatumSzo(ezS(new Date(x.d))) + ' ' + String(x.d).slice(0, 4) : ''].filter(Boolean).join('\n\n');
    return { title: cim, body, tags: ['mentés', ...(x.t || []).filter(t => t && t !== 'mentés')] };
}
async function mtJegyzetbe(x){
    if(typeof window.sfJegyzetUj !== 'function' || x.jg) return x.jg || null;
    try { x.jg = await window.sfJegyzetUj(mtJegyzetAdat(x)); prvMent('mentesek'); return x.jg; }
    catch(e){ pzHibaJelzes('A mentés a Jegyzetekbe nem került át', e); return null; }
}
// Egyszeri átköltöztetés: a régi mentések jegyzetté alakítása (eszközönként újrapróbálja, ami még nem ment át)
async function mtAtkoltoz(){
    if(ezMasNezet() || typeof window.sfJegyzetUj !== 'function') return;
    const d = await prvBetolt('mentesek').catch(() => null); if(!d || prvHiba.has('mentesek') || d.jgKesz) return;
    const l = (Array.isArray(d.lista) ? d.lista : []).filter(x => !x.jg).slice().reverse();   // a legrégebbi előre, így a jegyzetek sorrendje is stimmel
    for(const x of l){ await mtJegyzetbe(x); }
    if((d.lista || []).every(x => x.jg)){ d.jgKesz = true; prvMent('mentesek'); if(l.length) stoaToast(`${l.length} mentés átkerült a Jegyzetekbe`, 'jegyzet'); }
}
(function mtAtkoltozVar(n = 0){
    if(!window.sfCurrentUser || typeof window.sfJegyzetUj !== 'function' || typeof prvBetolt !== 'function'){ if(n < 200) setTimeout(() => mtAtkoltozVar(n + 1), 500); return; }
    setTimeout(() => mtAtkoltoz().catch(e => console.warn('Mentések átköltöztetése', e)), 4000);
})();
async function mtUj(adat, csendes){
    const d = await prvBetolt('mentesek'); if(!Array.isArray(d.lista)) d.lista = [];
    if(prvHiba.has('mentesek') && !confirm('A mentéseket most nem sikerült a szerverről betölteni – csak ezen az eszközön mentem. Folytatod?')) return null;
    const { u, c, m } = adat;
    if(u){ const van = d.lista.find(x => x.u === u); if(van){ van.d = new Date().toISOString(); van.olv = false; d.lista = [van, ...d.lista.filter(x => x !== van)]; prvMent('mentesek'); await mtJegyzetbe(van); return van; } }
    const x = { id: prvUjId(), ...(u ? { u } : { k: m || c }), c: c || (u ? mtDomain(u) : ''), ...(u && m ? { m } : {}), t: adat.t || [], d: new Date().toISOString() };
    d.lista.unshift(x); prvMent('mentesek');
    // a link címét / leírását legfeljebb 4 mp-ig várjuk, hogy a jegyzet már a valódi címmel készüljön
    if(u) await Promise.race([mtLinkAdat(x), new Promise(k => setTimeout(k, 4000))]);
    await mtJegyzetbe(x);
    if(!csendes) prvFrissit();
    return x;
}
async function mtLinkAdat(x){
    if(typeof window.sfStravaHivas !== 'function') return;
    try {
        const r = await window.sfStravaHivas('linkInfo', { url: x.u });
        if(!r) return;
        if(r.cim && (!x.c || x.c === mtDomain(x.u))) x.c = r.cim;
        if(r.leiras && !x.m) x.m = r.leiras;
        if(r.kep) x.kep = r.kep; if(r.oldal) x.osz = r.oldal;
        prvMent('mentesek'); if(prvLap('mentesek')) renderMentesek();
    } catch(e){ /* a szerverfüggvény nincs kitelepítve vagy az oldal nem olvasható – marad a domain */ }
}
function mtKartya(x){
    const link = x.u || ('https://www.google.com/search?q=' + encodeURIComponent(x.k || x.c || ''));
    const dom = x.u ? (x.osz || mtDomain(x.u)) : 'Keresés';
    const ikon = x.kep ? `<img src="${esc(x.kep)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('i'),{className:'mt-betu',textContent:'${esc((dom[0] || '?').toUpperCase())}'}))">`
        : x.u ? `<i class="mt-betu" style="--c:${mtBetuSzin(dom)}">${esc((dom[0] || '?').toUpperCase())}</i>` : '<i class="mt-betu ker">' + sfIkon('nagyito') + '</i>';
    return `<div class="mt-k${x.olv ? ' olv' : ''}"><a class="mt-fo" href="${esc(link)}" target="_blank" rel="noopener noreferrer" data-mtnyit="${esc(x.id)}">
            <span class="mt-ik">${ikon}</span>
            <span class="t"><b>${esc(x.c || x.k || x.u)}</b><em>${esc(dom)} · ${esc(mtIdoSzo(x.d))}${x.olv ? '' : ' · <i class="mt-uj">új</i>'}</em>
                ${x.m && x.u ? `<span class="mt-m">${esc(x.m)}</span>` : ''}
                ${(x.t || []).length ? `<span class="mt-tagek">${x.t.map(t => `<i>#${esc(t)}</i>`).join('')}</span>` : ''}</span></a>
        <div class="mt-akc"><button type="button" class="${x.fav ? 'on' : ''}" data-mtfav="${esc(x.id)}" aria-label="Kedvenc" aria-pressed="${!!x.fav}">${x.fav ? '★' : '☆'}</button>
            <button type="button" data-mtszerk="${esc(x.id)}" aria-label="Szerkesztés">⋯</button></div></div>`;
}
async function renderMentesek(){
    const host = document.getElementById('mtBody'); if(!host) return;
    if(ezMasNezet()){ host.innerHTML = `<div class="card pv-ures">A mentések privátak – ránézés módban nem látszanak.</div>`; return; }
    if(!host.innerHTML) host.innerHTML = sfVaz();
    const d = await prvBetolt('mentesek'); if(!prvLap('mentesek')) return;
    const lista = d.lista || [];
    const tagek = [...new Set(lista.flatMap(x => x.t || []))].sort((a, b) => a.localeCompare(b, 'hu'));
    const q = nlNorm(mtKer);
    const latszik = lista.filter(x => (mtSzuro === 'mind' || (mtSzuro === 'uj' && !x.olv) || (mtSzuro === 'fav' && x.fav) || (mtSzuro === 'ker' && !x.u) || mtSzuro === '#' + (x.t || []).find(t => '#' + t === mtSzuro))
        && (!q || nlNorm([x.c, x.m, x.u, x.k, x.osz, ...(x.t || [])].join(' ')).includes(q)));
    const csop = []; latszik.forEach(x => { const c = mtCsoport(x.d); const g = csop.find(y => y.c === c); if(g) g.l.push(x); else csop.push({ c, l: [x] }); });
    const ujDb = lista.filter(x => !x.olv).length;
    const chip = (k, n) => `<button type="button" class="${mtSzuro === k ? 'on' : ''}" data-mtszuro="${esc(k)}">${n}</button>`;
    const base = location.origin + location.pathname;
    const konyvjelzo = `javascript:(()=>{location.href='${base}?ment='+encodeURIComponent(location.href)+'&cim='+encodeURIComponent(document.title)})()`;
    host.innerHTML = `
        <div class="sf-hos"><span class="c">Mentések</span><b>${lista.length}</b><span class="s">${ujDb ? `<b>${ujDb}</b> még nem megnyitott` : lista.length ? 'mindet megnyitottad' : 'linkek, cikkek, keresések – bárhonnan'}</span></div>
        <section class="card pv-kartya mt-uj-k">
            <form class="mt-gyors" data-mtgyors><input type="text" data-mtbe placeholder="Illessz be egy linket, vagy írd le, mit kerestél…" autocomplete="off" enterkeyhint="done" aria-label="Új mentés">
                <button type="button" class="mt-be" data-mtbeill title="Beillesztés a vágólapról" aria-label="Beillesztés a vágólapról"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="3" width="8" height="4" rx="1"/><path d="M8 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/></svg></button>
                <button type="submit" class="pv-kapsz">Mentés</button></form>
        </section>
        ${lista.length ? `<div class="mt-szur">${mtKerNyit || mtKer ? `<input type="search" class="mt-ker" data-mtker value="${esc(mtKer)}" placeholder="Keresés a mentésekben…" aria-label="Keresés a mentésekben">` : ''}
            <div class="pv-chipek mt-chipek"><button type="button" class="mt-kerg${mtKerNyit || mtKer ? ' on' : ''}" data-mtkerg aria-label="Keresés"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.6-4.6"/></svg></button>
                ${chip('mind', 'Mind')}${ujDb ? chip('uj', `Új (${ujDb})`) : ''}${lista.some(x => x.fav) ? chip('fav', '★ Kedvencek') : ''}${lista.some(x => !x.u) ? chip('ker', '🔍 Keresések') : ''}${tagek.map(t => chip('#' + t, '#' + esc(t))).join('')}</div></div>
            ${csop.length ? csop.map(g => `<h4 class="mt-cs">${esc(g.c)}<span>${g.l.length}</span></h4><section class="card mt-lista">${g.l.map(mtKartya).join('')}</section>`).join('')
                : '<div class="card pv-ures">Nincs találat.</div>'}`
            : `<section class="card pv-kartya pv-ures-k"><h4 class="pv-cim">Ments ki bármit</h4><p>Egy cikket, videót, receptet, terméket – vagy csak azt, amire rákerestél. Itt később megtalálod, kereshetően, címkézve.</p></section>`}
        <details class="card pv-kartya mt-hogyan"><summary>Hogyan mentsek gyorsan máshonnan?</summary>
            <p><b>Androidon:</b> tedd ki a Tükröt a kezdőképernyőre, és bármelyik appban a <i>Megosztás</i> menüben ott lesz – egy koppintás, és bekerül ide.</p>
            <p><b>iPhone-on:</b> egy linknél nyomj rá hosszan → <i>Másolás</i>, majd itt a beillesztés gombbal mentsd. A Safariban megnyitott oldalt a Megosztás → <i>Másolás</i> menüvel is átveheted.</p>
            <p><b>Számítógépen:</b> húzd ezt a gombot a böngésző könyvjelzősávjára, és bármelyik oldalon rákattintva elmenti: <a class="mt-kj" href="${esc(konyvjelzo)}" onclick="event.preventDefault();alert('Húzd a könyvjelzősávra – ott rákattintva menti az épp nyitott oldalt.')">＋ Szembe</a></p>
        </details>`;
}
async function mtSzerk(id){
    const d = await prvBetolt('mentesek'); const x = (d.lista || []).find(y => y.id === id); if(!x) return;
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal pv-modal"><div class="modal-head"><h3>Mentés</h3><button class="modal-x" data-mtx aria-label="Bezárás">&times;</button></div>
        <div class="modal-body">
            <label class="pv-mezo"><span>Cím</span><input type="text" data-f="c" value="${esc(x.c || '')}" maxlength="300"></label>
            ${x.u ? `<label class="pv-mezo"><span>Link</span><input type="url" data-f="u" value="${esc(x.u)}" maxlength="2000"></label>` : `<label class="pv-mezo"><span>Keresés</span><input type="text" data-f="k" value="${esc(x.k || '')}" maxlength="300"></label>`}
            <label class="pv-mezo"><span>Megjegyzés</span><textarea data-f="m" rows="3" maxlength="2000" placeholder="Miért mentetted? Mit akarsz vele kezdeni?">${esc(x.m || '')}</textarea></label>
            <label class="pv-mezo"><span>Címkék <i>vesszővel – pl. recept, utazás, edzés</i></span><input type="text" data-f="t" value="${esc((x.t || []).join(', '))}" maxlength="200"></label>
            <label class="mt-olv"><input type="checkbox" data-f="olv"${x.olv ? ' checked' : ''}> Megnyitottam / elolvastam</label>
        </div>
        <div class="modal-foot"><button class="btn pv-torol" data-mttorol>Törlés</button><button class="pv-ment" data-mtment>Mentés</button></div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-mtx]')) return ov.remove();
        if(e.target.closest('[data-mttorol]')){ if(!confirm('Törlöd ezt a mentést?')) return; d.lista = d.lista.filter(y => y !== x); prvMent('mentesek'); ov.remove(); prvFrissit(); return; }
        if(e.target.closest('[data-mtment]')){
            const v = k => (ov.querySelector(`[data-f="${k}"]`) || {}).value;
            x.c = String(v('c') || '').trim(); x.m = String(v('m') || '').trim(); if(!x.m) delete x.m;
            if(x.u){ const nu = String(v('u') || '').trim(); if(/^https?:\/\//i.test(nu)) x.u = nu; } else x.k = String(v('k') || '').trim();
            x.t = String(v('t') || '').split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean).slice(0, 12);
            x.olv = ov.querySelector('[data-f="olv"]').checked; if(!x.olv) delete x.olv;
            prvMent('mentesek'); ov.remove(); prvFrissit();
        }
    });
}
window.sfShowMentesek = function(){ renderMentesek(); };
async function mtGyorsMent(szoveg){
    const b = mtBontas(szoveg);
    if(!b.u && !b.m) return;
    const x = await mtUj(b);
    const i = document.querySelector('#mtBody [data-mtbe]'); if(i){ i.value = ''; }
    return x;
}
document.addEventListener('submit', e => {
    if(!e.target.matches('[data-mtgyors]')) return;
    e.preventDefault(); const i = e.target.querySelector('[data-mtbe]'); mtGyorsMent(i.value);
});
document.addEventListener('input', e => {
    if(e.target.matches && e.target.matches('[data-mtker]')){
        mtKer = e.target.value; const pos = e.target.selectionStart;
        clearTimeout(window.__mtKerT); window.__mtKerT = setTimeout(() => { renderMentesek().then(() => { const i = document.querySelector('[data-mtker]'); if(i){ i.focus(); try { i.setSelectionRange(pos, pos); } catch(_){} } }); }, 150);
    }
});
document.addEventListener('click', async e => {
    if(!e.target.closest('#page-mentesek')) return;
    const ny = e.target.closest('[data-mtnyit]');
    if(ny){ const d = PRV.mentesek, x = d && d.lista.find(y => y.id === ny.dataset.mtnyit); if(x && !x.olv){ x.olv = true; prvMent('mentesek'); setTimeout(renderMentesek, 300); } return; }
    const fv = e.target.closest('[data-mtfav]'); if(fv){ const x = PRV.mentesek.lista.find(y => y.id === fv.dataset.mtfav); if(x){ x.fav = !x.fav; if(!x.fav) delete x.fav; prvMent('mentesek'); renderMentesek(); } return; }
    const sz = e.target.closest('[data-mtszerk]'); if(sz){ mtSzerk(sz.dataset.mtszerk); return; }
    const su = e.target.closest('[data-mtszuro]'); if(su){ mtSzuro = su.dataset.mtszuro; renderMentesek(); return; }
    if(e.target.closest('[data-mtkerg]')){ mtKerNyit = !(mtKerNyit || mtKer); if(!mtKerNyit) mtKer = ''; await renderMentesek(); const i = document.querySelector('[data-mtker]'); if(i) i.focus(); return; }
    if(e.target.closest('[data-mtbeill]')){
        try { const t = await navigator.clipboard.readText(); if(t && t.trim()) await mtGyorsMent(t); else alert('A vágólap üres.'); }
        catch(err){ const i = document.querySelector('[data-mtbe]'); if(i){ i.focus(); } alert('A böngésző nem engedte a vágólap olvasását – illeszd be kézzel a mezőbe (hosszan nyomva → Beillesztés).'); }
    }
});
// Bejövő mentés: Android-megosztás (?cim=&szoveg=&ment=) vagy könyvjelző-gomb (?ment=&cim=)
(function mtBejovo(){
    const q = new URLSearchParams(location.search);
    if(!q.has('ment') && !q.has('szoveg')) return;
    const adat = mtBontas(q.get('szoveg'), q.get('cim'), q.get('ment'));
    try { history.replaceState(history.state, '', location.pathname + '?app=elet' + location.hash); } catch(e){}
    const var_ = () => {
        if(!window.sfCurrentUser || typeof prvBetolt !== 'function'){ setTimeout(var_, 300); return; }
        if(ezMasNezet() || (!adat.u && !adat.m && !adat.c)) return;
        (async () => { const x = await mtUj(adat, true); if(x && x.jg && window.sfJegyzetNyit) window.sfJegyzetNyit(x.jg); prvMenj('jegyzetek'); })();
    };
    var_();
})();

// Gyorsparancsok (az app-ikont hosszan nyomva, manifest „shortcuts”): ?gyors=kolt | naplo | ugyfel
(function gyorsParancs(){
    const q = new URLSearchParams(location.search), g = q.get('gyors'); if(!g) return;
    try { history.replaceState(history.state, '', location.pathname + (q.get('app') ? '?app=' + q.get('app') : '') + location.hash); } catch(e){}
    const var_ = (n = 0) => {
        if(!window.sfCurrentUser || typeof prvBetolt !== 'function'){ if(n < 100) setTimeout(() => var_(n + 1), 300); return; }
        if(g === 'kolt'){ if(window.sfTerValt) window.sfTerValt('priv'); prvMenj('penzugyek', () => { pzTHo = pzMaHo(); Promise.all([pzLoadTorzs(), pzLoadTranz(pzTHo)]).then(() => pzTetelModal(null, { t: 'ki' })).catch(() => {}); }); }
        else if(g === 'naplo'){ if(window.sfTerValt) window.sfTerValt('priv'); prvMenj('enaplo', () => setTimeout(() => nlSzerk(), 300)); }
        else if(g === 'ugyfel'){ if(window.sfTerValt) window.sfTerValt('ovb'); prvMenj('ugyfelek', () => setTimeout(() => { if(typeof openRegAddModal === 'function') openRegAddModal(); }, 300)); }
    };
    var_();
})();

// A Stoa menüpontjainak ikonjai az új (Lucide) készletből – a fülsáv is ezekből épül
(function(){
    document.querySelectorAll('.nav a[data-page]').forEach(a => {
        if(a.dataset.ter !== 'priv' && a.dataset.page !== 'jegyzetek') return;
        const n = window.STOA_IK && window.STOA_IK.nav[a.dataset.page], d = n && window.LUCIDE[n], sv = a.querySelector('svg');
        if(!d || !sv) return;
        if(a.dataset.page === 'jegyzetek'){ sv.dataset.regi = sv.innerHTML; sv.dataset.stoa = d; return; }   // a közös Jegyzetek csak a Stoában vált
        sv.innerHTML = d; sv.setAttribute('stroke-width', '1.75'); sv.setAttribute('stroke-linecap', 'round'); sv.setAttribute('stroke-linejoin', 'round');
    });
    const jg = () => { const sv = document.querySelector('.nav a[data-page="jegyzetek"] svg'); if(!sv || !sv.dataset.stoa) return; const p = window.stoaAktiv(); sv.innerHTML = p ? sv.dataset.stoa : sv.dataset.regi; sv.setAttribute('stroke-width', p ? '1.75' : '2'); };
    jg(); window.addEventListener('sf-ter', jg);
})();
// Közvetlen lap (az új Stoa „Több” füléről): ?app=elet&lap=enaplo – a megadott privát lap nyílik meg
(function lapParam(){
    const q = new URLSearchParams(location.search), lap = q.get('lap'); if(!lap || !/^[a-z]+$/.test(lap)) return;
    try { q.delete('lap'); const r = q.toString(); history.replaceState(history.state, '', location.pathname + (r ? '?' + r : '') + location.hash); } catch(e){}
    const var_ = (n = 0) => {
        if(!window.sfCurrentUser || typeof prvMenj !== 'function'){ if(n < 100) setTimeout(() => var_(n + 1), 300); return; }
        if(!document.querySelector(`.nav a[data-page="${lap}"]`)) return;
        prvMenj(lap);
    };
    var_();
})();

// ===================== EGÉSZSÉG (külön oldal) =====================
// Alvás és víz (a napló év-dokumentumaiban, nlYYYY.eg), testsúly (ezAdat.torzs.meresek).
function egTortHtml(){
    const ma = ezMa(), napok = Array.from({ length: 30 }, (_, i) => ezPlusz(ma, i - 29));
    const alv = napok.map(nlNapAlv), viz = napok.map(nlNapViz), min = napok.map(nlNapAlvM), av = alv.filter(Boolean), vv = viz.filter(Boolean), mv = min.filter(v => v != null);
    if(!av.length && !vv.length && !mv.length) return `<section class="card pv-kartya" data-egtort><h4 class="pv-cim">Alvás és víz</h4><p class="pv-megj">A fenti léptetőkkel rögzítsd naponta, az alvás minőségét és időpontját az óraszámra koppintva – itt látod majd az elmúlt 30 napot.</p></section>`;
    // alul két sáv: az alvás minősége (kis négyzetek) és a víz (pontok)
    // gépen szélesebb arány, hogy a grafikon görgetés nélkül, egy nézetben elférjen
    const W = matchMedia('(min-width:1061px)').matches ? 640 : 340, H = 148, B = 6, A = 38, maxA = Math.max(600, ...av), bw = (W - B * 2) / 30, gy = v => H - A - (H - A - 6) * v / maxA;
    const oszl = alv.map((v, i) => v ? `<rect x="${(B + i * bw + 1).toFixed(1)}" y="${gy(v).toFixed(1)}" width="${Math.max(2, bw - 2).toFixed(1)}" height="${(H - A - gy(v)).toFixed(1)}" rx="2" class="${v >= 420 ? 'ok' : 'keves'}"></rect>` : '').join('');
    const minS = min.map((v, i) => v != null ? `<rect x="${(B + i * bw + 1.5).toFixed(1)}" y="${H - 30}" width="${Math.max(2, bw - 3).toFixed(1)}" height="8" rx="2" class="q-${nlAlvMOszt(v)}"></rect>` : '').join('');
    const pont = viz.map((v, i) => v ? `<circle cx="${(B + i * bw + bw / 2).toFixed(1)}" cy="${H - 9}" r="${v >= NL_VIZ_CEL ? 3.2 : 2.2}" class="viz${v >= NL_VIZ_CEL ? ' meg' : ''}"></circle>` : '').join('');
    // napi találati sáv: rámutatva összegzés, koppintásra az adott nap alvás-ablaka
    const hit = napok.map((s, i) => `<rect class="nap" data-alvnap="${s}" x="${(B + i * bw).toFixed(1)}" y="0" width="${bw.toFixed(1)}" height="${H}"><title>${esc(prvDatumSzo(s))}: ${alv[i] ? nlOraSzo(alv[i]) + ' alvás' : 'nincs alvás'}${min[i] != null ? ` · minőség ${min[i]}%` : ''}${viz[i] ? ` · ${viz[i]} pohár víz` : ''}</title></rect>`).join('');
    return `<section class="card pv-kartya" data-egtort><h4 class="pv-cim">Alvás és víz<span class="pv-megj">elmúlt 30 nap</span></h4>
        <div class="nl-eg-kpi"><span><b>${av.length ? nlOraSzo(nlAtlag(av)) : '—'}</b><em>átlag alvás · ${av.filter(v => v >= 420).length}/${av.length} napon 7+ óra</em></span>
            <span><b>${mv.length ? Math.round(nlAtlag(mv)) + '%' : '—'}</b><em>átlagos alvásminőség${mv.length ? ` · ${mv.filter(v => v >= 75).length}/${mv.length} napon jó` : ''}</em></span>
            <span><b>${vv.length ? nlSzam(nlAtlag(vv)) : '—'}</b><em>pohár víz naponta · ${vv.filter(v => v >= NL_VIZ_CEL).length} napon megvolt</em></span></div>
        <svg class="nl-eg-graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Alvás, alvásminőség és víz az elmúlt 30 napban"><line x1="${B}" x2="${W - B}" y1="${gy(420).toFixed(1)}" y2="${gy(420).toFixed(1)}" class="h7"/>
            <text x="${W - B}" y="${(gy(420) - 4).toFixed(1)}" text-anchor="end" class="h7t">7 óra</text>${oszl}${minS}${pont}${hit}</svg>
        <p class="pv-megj">Oszlop: alvás (lila = legalább 7 óra) · négyzet: alvásminőség (<i class="q-lg jo"></i>75%+ <i class="q-lg kozep"></i>50–74% <i class="q-lg gyenge"></i>50% alatt) · pont: víz (kék = megvolt a napi ${NL_VIZ_CEL} pohár). Egy napra koppintva szerkesztheted.</p></section>`;
}
// ---- Egészség oldal: külön doboz az alvásnak, az alvásminőségnek és a víznek ----
const EG_NAP_R = ['V', 'H', 'K', 'Sze', 'Cs', 'P', 'Szo'];
const egHet = fn => { const ma = ezMa(); return Array.from({ length: 7 }, (_, i) => { const s = ezPlusz(ma, i - 6); return { s, v: fn(s), r: EG_NAP_R[ezD(s).getDay()] }; }); };
// 7 napos mini oszlopdiagram; nap: a napra koppintva az alvás-ablak nyílik
const egMini = (l, max, oszt, szo, nap) => `<div class="eg-mini">${l.map(x => { const van = x.v != null && x.v !== 0;
    return `<span class="eg-mini-o${x.s === ezMa() ? ' ma' : ''}"${nap ? ` data-alvnap="${x.s}" role="button"` : ''} title="${esc(prvDatumSzo(x.s))}: ${van ? esc(szo(x.v)) : '—'}">
        <span class="eg-mini-s"><i class="${van ? oszt(x.v) : 'ures'}" style="height:${van ? Math.max(8, Math.min(100, x.v / max * 100)).toFixed(0) : 0}%"></i></span><em>${x.r}</em></span>`; }).join('')}</div>`;
const EG_Q_SZIN = { jo: '#059669', kozep: '#f59e0b', gyenge: '#e11d48' };
// Apple Egészség alvási pontszáma (Parancsokból): a sávok az Apple szavaival
const egApplePontSzo = p => p >= 96 ? 'Kiváló' : p >= 81 ? 'Magas' : p >= 61 ? 'Megfelelő' : p >= 41 ? 'Alacsony' : 'Nagyon alacsony';
const EG_FAZIS = [['mely', 'Mély', '#3730a3'], ['rem', 'REM', '#38bdf8'], ['kor', 'Felületes', '#3b82f6'], ['ebr', 'Ébren', '#f0876a']];
const egPm = m => m >= 60 ? `${Math.floor(m / 60)} ó ${m % 60} p` : `${m} p`;
// alvásfázisok sávja: mély / REM / felületes / ébren aránya, alatta a percek
function egFazisHtml(x){
    const f = x && x.alvF; if(!f) return '';
    const l = EG_FAZIS.filter(([k]) => f[k] > 0), ossz = l.reduce((s, [k]) => s + f[k], 0); if(!ossz) return '';
    return `<div class="eg-faz"><span class="eg-faz-s">${l.map(([k, n, c]) => `<i style="width:${(f[k] / ossz * 100).toFixed(1)}%;background:${c}" title="${n}: ${egPm(f[k])}"></i>`).join('')}</span>
        <span class="eg-faz-l">${l.map(([k, n, c]) => `<span><b style="background:${c}"></b>${n} <em>${egPm(f[k])}</em></span>`).join('')}${f.meg ? `<span class="m">${f.meg}× felébredtél</span>` : ''}</span></div>`;
}
// a pontszám összetevői (Időtartam /50, Lefekvés ideje /30, Megszakítások /20)
function egPontReszHtml(x){
    const p = x && x.alvP; if(!p) return '';
    const l = [['i', 'Időtartam', 50, '#4361ee'], ['l', 'Lefekvés ideje', 30, '#5ec4b0'], ['m', 'Megszakítások', 20, '#f0876a']].filter(([k]) => p[k] != null);
    return l.length ? `<div class="eg-pr">${l.map(([k, n, max, c]) => `<span><b style="background:${c}"></b>${n}<em>${p[k]}/${max}</em><i><u style="width:${(p[k] / max * 100).toFixed(0)}%;background:${c}"></u></i></span>`).join('')}</div>` : '';
}
function egDobozokHtml(){
    const ma = ezMa(), x = nlEg(ma), alv = nlNapAlv(ma), q = nlNapAlvM(ma), viz = nlNapViz(ma);
    const hA = egHet(nlNapAlv), hQ = egHet(nlNapAlvM), hV = egHet(nlNapViz);
    const aL = hA.map(h => h.v).filter(Boolean), qL = hQ.map(h => h.v).filter(v => v != null), vL = hV.map(h => h.v).filter(Boolean);
    const qo = q != null ? nlAlvMOszt(q) : '', r = 34, ker = 2 * Math.PI * r;
    return `
    <section class="card eg-d eg-alv">
        <div class="eg-d-fej"><i style="color:#4361ee">${sfIkon('agy')}</i><b>Alvás</b><em>ma éjjel</em></div>
        <div class="ma-eg-lep eg-lep"><button type="button" data-maeg="alv|-1" aria-label="Kevesebb alvás">−</button>
            <b class="ma-alv-ert" data-maalv role="button" tabindex="0" aria-label="Alvás részletei">${alv ? nlSzam(alv / 60) : '—'}<small> óra</small></b>
            <button type="button" data-maeg="alv|1" aria-label="Több alvás">+</button></div>
        <button type="button" class="eg-ido" data-maalv>${x.le && x.fel ? `${sfIkon('hold')} ${esc(x.le)} → ${sfIkon('nap')} ${esc(x.fel)}` : '+ lefekvés és ébredés'}</button>
        ${egFazisHtml(x)}
        ${egMini(hA, 600, v => v >= 420 ? 'ok' : 'keves', nlOraSzo, true)}
        <div class="eg-d-lab"><span>7 nap átlag <b>${aL.length ? nlOraSzo(nlAtlag(aL)) : '—'}</b></span><span>${hA.filter(h => h.v >= 420).length}/7 napon 7+ óra</span></div>
    </section>
    <section class="card eg-d eg-min">
        <div class="eg-d-fej"><i style="color:#4361ee">${sfIkon('csillogas')}</i><b>${x.alvMAuto ? 'Alvási pontszám' : 'Alvásminőség'}</b><em${x.alvPB ? ' title="Az Apple pontszáma nem olvasható ki, ezért az alvásfázisokból számoljuk az Apple módszerével (1–2 pont eltérés lehet)."' : ''}>${x.alvMAuto ? (x.alvPB ? 'becsült · Apple-módszer' : 'Apple Egészség') : 'ma éjjel'}</em></div>
        <div class="eg-q" data-maalv role="button" tabindex="0" aria-label="Alvás részletei">
            <svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="${r}" class="h"/>${q != null ? `<circle cx="40" cy="40" r="${r}" class="e" style="stroke:${EG_Q_SZIN[qo]}" stroke-dasharray="${(ker * q / 100).toFixed(1)} ${ker.toFixed(1)}"/>` : ''}</svg>
            <span><b data-egqert style="${q != null ? `color:${EG_Q_SZIN[qo]}` : ''}">${q != null ? q + (x.alvMAuto ? '' : '%') : '—'}</b><em data-egqszo>${q != null ? (x.alvMAuto ? egApplePontSzo(q) : nlAlvMSzo(q)) : 'még nincs megadva'}</em></span></div>
        ${egPontReszHtml(x)}
        <div class="eg-q-cs"${x.alvP ? ' hidden' : ''}><input type="range" min="0" max="100" step="5" value="${q ?? 70}" data-egq class="${q == null ? 'ures' : ''}" aria-label="Alvás minősége (%)">
            <div class="eg-q-sk"><span>rossz</span><span>közepes</span><span>kiváló</span></div>
            ${q != null ? '<button type="button" class="ez-link eg-q-tor" data-egqtor>Törlés</button>' : ''}</div>
        ${egMini(hQ, 100, v => 'q-' + nlAlvMOszt(v), v => v + '%', true)}
        <div class="eg-d-lab"><span>7 nap átlag <b>${qL.length ? Math.round(nlAtlag(qL)) + '%' : '—'}</b></span><span>${qL.filter(v => v >= 75).length}/${qL.length || 0} napon jó</span></div>
    </section>
    <section class="card eg-d eg-viz">
        <div class="eg-d-fej"><i style="color:#0e7490">${sfIkon('csepp')}</i><b>Víz</b><em>ma</em></div>
        <div class="ma-eg-lep eg-lep"><button type="button" data-maeg="viz|-1" aria-label="Egy pohárral kevesebb">−</button>
            <b>${viz}<small> / ${NL_VIZ_CEL} pohár</small></b><button type="button" data-maeg="viz|1" aria-label="Egy pohár víz">+</button></div>
        <span class="ma-csik kicsi eg-viz-csik"><i style="width:${Math.min(100, viz / NL_VIZ_CEL * 100).toFixed(0)}%" class="${viz >= NL_VIZ_CEL ? 'kesz' : ''}"></i></span>
        <span class="eg-ido eg-ido-sz">${nlLiter(viz)} a napi ${nlLiter(NL_VIZ_CEL)}-ből</span>
        ${egMini(hV, 10, v => v >= NL_VIZ_CEL ? 'viz meg' : 'viz', v => v + ' pohár', false)}
        <div class="eg-d-lab"><span>7 nap átlag <b>${vL.length ? nlSzam(nlAtlag(vL)) + ' pohár' : '—'}</b></span><span>${hV.filter(h => h.v >= NL_VIZ_CEL).length}/7 napon megvolt</span></div>
    </section>${egMozgasHtml()}`;
}
// ---- Állás, aktív kalória, VO2 max (Apple Egészség → Parancsok → gyorsBe) ----
const EG_ALL_CEL = 12, EG_KCAL_CEL = 500, EG_LEP_CEL = 8000;
const EG_LEP_IK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 16v-2.4C4 11.5 3 10.5 3 8c0-2.7 1.5-6 4.5-6C9.4 2 10 3.8 10 5.5c0 3.1-2 5.7-2 8.7V16a2 2 0 1 1-4 0"/><path d="M20 20v-2.4c0-2.1 1-3.1 1-5.6 0-2.7-1.5-6-4.5-6C14.6 6 14 7.8 14 9.5c0 3.1 2 5.7 2 8.7V20a2 2 0 1 0 4 0"/><path d="M16 17h4M4 13h4"/></svg>';
function egMozgasHtml(){
    const ma = ezMa(), allP = nlNapAll(ma), allO = nlNapAllO(ma), kcal = nlNapKcal(ma), lep = nlNapLep(ma);
    const hL = egHet(nlNapLep), lL = hL.map(h => h.v).filter(Boolean);
    const lepHtml = `
    <section class="card eg-d eg-lepes">
        <div class="eg-d-fej"><i style="color:#7c3aed">${EG_LEP_IK}</i><b>Lépés</b><em>ma</em></div>
        <div class="eg-nagy"><b>${lep ? lep.toLocaleString('hu-HU') : '—'}</b><small> / ${EG_LEP_CEL.toLocaleString('hu-HU')}</small></div>
        <span class="ma-csik kicsi"><i style="width:${Math.min(100, lep / EG_LEP_CEL * 100).toFixed(0)}%" class="${lep >= EG_LEP_CEL ? 'kesz' : ''}"></i></span>
        ${lL.length ? egMini(hL, Math.max(EG_LEP_CEL, ...lL), v => v >= EG_LEP_CEL ? 'lepes meg' : 'lepes', v => v.toLocaleString('hu-HU') + ' lépés', false) : '<p class="eg-mozg-u">Az Apple Egészségből a Parancs küldi – amíg nem jön adat, itt üres.</p>'}
        <div class="eg-d-lab"><span>7 nap átlag <b>${lL.length ? Math.round(nlAtlag(lL)).toLocaleString('hu-HU') : '—'}</b></span><span>${hL.filter(h => h.v >= EG_LEP_CEL).length}/7 napon ${EG_LEP_CEL.toLocaleString('hu-HU')}+</span></div>
    </section>`;
    const oraE = egHet(nlNapAllO).some(h => h.v), hAll = oraE ? egHet(nlNapAllO) : egHet(nlNapAll), hK = egHet(nlNapKcal);
    const aL = hAll.map(h => h.v).filter(Boolean), kL = hK.map(h => h.v).filter(Boolean);
    // VO2 max: ritkán mér az óra, ezért a legutolsó érték az elmúlt 90 napból, és a változás 30 nappal korábbihoz képest
    let vo2 = null, vo2D = '', regi = null;
    for(let i = 0; i < 90; i++){ const s = ezPlusz(ma, -i), v = nlNapVo2(s); if(v != null){ if(vo2 == null){ vo2 = v; vo2D = s; } else if(i >= 30){ regi = v; break; } } }
    const hVo = Array.from({ length: 7 }, (_, i) => { const s = ezPlusz(ma, (i - 6) * 7); let v = null; for(let j = 0; j < 7 && v == null; j++) v = nlNapVo2(ezPlusz(s, -j)); return { s, v, r: i === 6 ? 'most' : `-${6 - i}h` }; });
    const kul = vo2 != null && regi != null ? Math.round((vo2 - regi) * 10) / 10 : null;
    const allSzo = oraE ? (v => v + ' óra') : (v => egPm(v));
    const ures = '<p class="eg-mozg-u">Az Apple Egészségből a Parancs küldi – amíg nem jön adat, itt üres.</p>';
    return lepHtml + `
    <section class="card eg-d eg-all">
        <div class="eg-d-fej"><i style="color:#0e7c68">${sfIkon('ember')}</i><b>Állás</b><em>ma</em></div>
        <div class="eg-nagy"><b>${oraE ? (allO || '—') : (allP ? egPm(allP) : '—')}</b>${oraE ? `<small> / ${EG_ALL_CEL} óra</small>` : ''}</div>
        ${oraE ? `<span class="ma-csik kicsi"><i style="width:${Math.min(100, allO / EG_ALL_CEL * 100).toFixed(0)}%" class="${allO >= EG_ALL_CEL ? 'kesz' : ''}"></i></span>` : (allO ? `<span class="eg-ido eg-ido-sz">${allO} órában álltál</span>` : '')}
        ${aL.length ? egMini(hAll, oraE ? EG_ALL_CEL : Math.max(60, ...aL), v => oraE ? (v >= EG_ALL_CEL ? 'all meg' : 'all') : 'all', allSzo, false) : ures}
        <div class="eg-d-lab"><span>7 nap átlag <b>${aL.length ? (oraE ? nlSzam(nlAtlag(aL)) + ' óra' : egPm(Math.round(nlAtlag(aL)))) : '—'}</b></span>${oraE ? `<span>${hAll.filter(h => h.v >= EG_ALL_CEL).length}/7 napon megvolt</span>` : ''}</div>
    </section>
    <section class="card eg-d eg-kcal">
        <div class="eg-d-fej"><i style="color:#ea580c">${sfIkon('lang')}</i><b>Aktív kalória</b><em>ma</em></div>
        <div class="eg-nagy"><b>${kcal ? kcal.toLocaleString('hu-HU') : '—'}</b><small> kcal</small></div>
        ${kL.length ? egMini(hK, Math.max(EG_KCAL_CEL, ...kL), v => v >= EG_KCAL_CEL ? 'kcal meg' : 'kcal', v => v.toLocaleString('hu-HU') + ' kcal', false) : ures}
        <div class="eg-d-lab"><span>7 nap átlag <b>${kL.length ? Math.round(nlAtlag(kL)).toLocaleString('hu-HU') + ' kcal' : '—'}</b></span><span>${hK.filter(h => h.v >= EG_KCAL_CEL).length}/7 napon ${EG_KCAL_CEL}+</span></div>
    </section>
    <section class="card eg-d eg-vo2">
        <div class="eg-d-fej"><i style="color:#e11d48">${sfIkon('sziv')}</i><b>VO2 max</b><em>${vo2D ? esc(vo2D === ma ? 'ma' : prvDatumSzo(vo2D)) : 'állóképesség'}</em></div>
        <div class="eg-nagy"><b>${vo2 != null ? nlSzam(vo2) : '—'}</b><small> ml/kg/perc</small></div>
        ${kul != null ? `<span class="eg-ido eg-ido-sz">${kul > 0 ? '▲ +' : kul < 0 ? '▼ ' : ''}${nlSzam(kul)} egy hónap alatt</span>` : ''}
        ${hVo.some(h => h.v != null) ? egMini(hVo, Math.max(60, ...hVo.map(h => h.v || 0)), () => 'vo2', v => nlSzam(v) + ' ml/kg/perc', false) : ures}
        <div class="eg-d-lab"><span>heti bontás · az elmúlt 7 hét</span></div>
    </section>`;
}
function egHosHtml(){
    const ma = ezMa(), alv = nlNapAlv(ma), q = nlNapAlvM(ma), viz = nlNapViz(ma);
    const l = ezMeresek().slice().sort((a, b) => a.d.localeCompare(b.d)), ut = l[l.length - 1];
    return `<span class="c">Egészség · ma</span><b>${alv ? nlSzam(alv / 60) : '—'}<small> óra alvás</small></b>
        <span class="s">${[q != null ? `minőség <b>${q}%</b>` : '', `<b>${viz}</b> pohár víz`, ut ? `<b>${ezMKg(ut.kg)} kg</b>` : ''].filter(Boolean).join(' · ')}</span>`;
}
// alvás / víz / minőség változott: a dobozok, a hős és a 30 napos grafikon frissül
function egFrissit(){
    if(!prvLap('egeszseg')) return;
    const b = document.getElementById('egBody'); if(!b) return;
    const d = b.querySelector('[data-egdobozok]'); if(d) d.innerHTML = egDobozokHtml();
    const h = b.querySelector('[data-eghos]'); if(h) h.innerHTML = egHosHtml();
    const t = b.querySelector('[data-egtort]'); if(t) t.outerHTML = egTortHtml();
}
function egQMent(v){
    const ma = ezMa(), y = ma.slice(0, 4), doc = PRV[nlEvKulcs(y)]; if(!doc) return;
    const eg = doc.eg || (doc.eg = {}), x = eg[ma] || (eg[ma] = {});
    if(v == null) delete x.alvM; else x.alvM = Math.max(0, Math.min(100, Math.round(v)));
    delete x.alvMAuto; delete x.alvP; delete x.alvPB;   // kézzel állítottad: ez már nem az Apple pontszáma
    if(!Object.keys(x).length) delete eg[ma];
    prvMent(nlEvKulcs(y)); egFrissit();
    document.querySelectorAll('[data-maeghost]').forEach(h => { h.innerHTML = maEgHtml(); }); edzEgFrissit();
}
// ---- Edzés „Ma” fül: kompakt alvás / víz / testsúly kártyák (az Egészség dobozainak felső része) ----
let edzEgTolt = false, edzKgT = null;
function edzEgHtml(){
    if(ezMasNezet()) return '';
    const ma = ezMa();
    if(!PRV[nlEvKulcs(ma.slice(0, 4))] || !ezAdat.torzs){ if(!edzEgTolt){ edzEgTolt = true; edzEgBetolt(); } }
    const doc = PRV[nlEvKulcs(ma.slice(0, 4))], x = doc ? nlEg(ma) : {}, alv = doc ? nlNapAlv(ma) : 0, viz = doc ? nlNapViz(ma) : 0;
    const l = ezAdat.torzs ? ezMeresek().slice().sort((a, b) => a.d.localeCompare(b.d)) : [], ut = l[l.length - 1];
    // alvás: pontszám, fázisok, lefekvés a szokásos (előző max. 13 éjszaka) átlagához képest
    const q = doc ? nlNapAlvM(ma) : null, p = x.alvP || null;
    const perc = hm => { const m = String(hm || '').match(/^(\d{1,2}):(\d{2})/); return m ? ((+m[1] * 60 + +m[2]) - 720 + 1440) % 1440 : null; };
    let lefSzo = '';
    if(doc && x.le){ const elozo = []; for(let i = 1; i <= 13; i++){ const v = perc(nlEg(ezPlusz(ma, -i)).le); if(v != null) elozo.push(v); }
        const most = perc(x.le);
        if(elozo.length && most != null){ const atl = elozo.reduce((a, b) => a + b, 0) / elozo.length, elt = Math.round(most - atl), am = Math.round(atl + 720) % 1440;
            const atlSz = `${String(Math.floor(am / 60)).padStart(2, '0')}:${String(am % 60).padStart(2, '0')}`;
            lefSzo = Math.abs(elt) < 15 ? `a szokásos időben feküdtél le (${atlSz})` : `${egPm(Math.abs(elt))}-cel ${elt > 0 ? 'később' : 'korábban'}, mint az átlagod (${atlSz})`; } }
    const alvHtml = `<section class="card ez-meg ez-meg-alv" data-maalv role="button" tabindex="0" aria-label="Alvás részletei">
        <div class="ez-meg-f"><span>Alvás · ma éjjel</span>${q != null ? `<em class="pt ${q >= 81 ? 'jo' : q >= 61 ? 'kozep' : 'gy'}">${q} · ${egApplePontSzo(q)}</em>` : ''}</div>
        <div class="ez-meg-e"><b>${alv ? `${Math.floor(alv / 60)} ó ${String(alv % 60).padStart(2, '0')} p` : '—'}</b>${x.le && x.fel ? `<small>${esc(x.le)} – ${esc(x.fel)}</small>` : ''}</div>
        ${egFazisHtml(x) || (alv ? '' : '<p class="ez-meg-u">Még nincs mai alvás – koppints a rögzítéshez.</p>')}
        ${p && p.l != null || lefSzo ? `<p class="ez-meg-n">${p && p.l != null ? `<b>Lefekvés ${p.l}/30</b>` : ''}${p && p.l != null && lefSzo ? ' · ' : ''}${esc(lefSzo)}</p>` : ''}
        <div class="ez-meg-pm"><button type="button" data-maeg="alv|-1" aria-label="Kevesebb alvás">−</button><button type="button" data-maeg="alv|1" aria-label="Több alvás">+</button></div></section>`;
    // víz: poharak, és hogy az eddigi tempóval mikorra lesz meg
    const most = new Date(), ora = most.getHours() + most.getMinutes() / 60;
    const tempo = viz > 0 && viz < NL_VIZ_CEL && ora > 8 ? (() => { const v = 8 + (ora - 8) / viz * NL_VIZ_CEL; return v < 24 ? `Az eddigi tempóval ${String(Math.floor(v)).padStart(2, '0')}:${String(Math.round((v % 1) * 6) * 10 % 60).padStart(2, '0')}-ra meglesz` : 'Gyorsíts egy kicsit, hogy meglegyen ma'; })()
        : viz >= NL_VIZ_CEL ? 'Megvan a mai adag 💧' : 'Kezdd egy pohár vízzel';
    const vizHtml = `<section class="card ez-meg ez-meg-viz"><div class="ez-meg-f"><span>Víz</span><em>${viz} / ${NL_VIZ_CEL}</em></div>
        <div class="ez-meg-poh">${Array.from({ length: Math.max(NL_VIZ_CEL, viz) }, (_, i) => `<i class="${i < viz ? 'on' : ''}"></i>`).join('')}</div>
        <p class="ez-meg-u">${esc(tempo)}</p>
        <div class="ez-meg-vg"><button type="button" data-maeg="viz|-1" aria-label="Egy pohárral kevesebb">−</button><button type="button" class="p" data-maeg="viz|1">+ 1 pohár</button></div></section>`;
    // testsúly: utolsó mérés, 30 napos változás és görbe
    const l30 = l.filter(m => m.d >= ezPlusz(ma, -30)), elso = l30[0], valt = ut && elso && elso !== ut ? Math.round((ut.kg - elso.kg) * 10) / 10 : null;
    const gorbe = (() => { if(l30.length < 2) return ''; const k = l30.map(m => m.kg), mn = Math.min(...k), mx = Math.max(...k), r = mx - mn || 1;
        const pt = l30.map((m, i) => `${(i / (l30.length - 1) * 200).toFixed(1)},${(6 + (mx - m.kg) / r * 36).toFixed(1)}`).join(' ');
        return `<svg viewBox="0 0 200 48" preserveAspectRatio="none" class="ez-meg-g" aria-hidden="true"><polygon points="0,48 ${pt} 200,48" class="t"/><polyline points="${pt}"/></svg>`; })();
    const sulyHtml = `<section class="card ez-meg ez-meg-suly"><div class="ez-meg-f"><span>Testsúly</span>${valt != null ? `<em class="pt ${valt <= 0 ? 'jo' : 'kozep'}">${valt > 0 ? '+' : valt < 0 ? '−' : '±'}${ezMKg(Math.abs(valt))} kg / 30 nap</em>` : ''}</div>
        <div class="ez-meg-e"><b data-edzkg role="button" tabindex="0" aria-label="Mai testsúly megadása">${ut ? ezMKg(ut.kg) : '—'}</b><small>kg</small>
            <span class="ez-meg-pm"><button type="button" data-edzkgl="-1" aria-label="0,1 kg-mal kevesebb">−</button><button type="button" data-edzkgl="1" aria-label="0,1 kg-mal több">+</button></span></div>
        ${gorbe}<p class="ez-meg-u">${ut ? (ut.d === ma ? 'ma mérve' : 'utolsó mérés: ' + esc(prvDatumSzo(ut.d))) : 'még nincs mérés – koppints a számra'}</p></section>`;
    return alvHtml + vizHtml + sulyHtml;
}
async function edzEgBetolt(){
    const ma = ezMa();
    await Promise.all([ezBetolt('torzs'), nlBeall(), nlEv(+ma.slice(0, 4))]).catch(() => null);
    edzEgFrissit();
}
function edzEgFrissit(){ document.querySelectorAll('[data-edzeghost]').forEach(h => { h.innerHTML = edzEgHtml(); }); }
// mai testsúly: kg megadva, vagy ±0,1 kg az utolsó méréshez képest (a mai mérés felülíródik)
function edzKgMent(kg, azonnal){
    if(!kg || kg < 20 || kg > 400 || !ezAdat.torzs) return;
    const ma = ezMa(), regi = ezMeresek().find(x => x.d === ma) || {};
    const l = ezMeresek().filter(x => x.d !== ma);
    l.push(ezTiszta(Object.assign({}, regi, { d: ma, kg: Math.round(kg * 10) / 10 })));
    ezAdat.torzs.meresek = l.sort((a, b) => a.d.localeCompare(b.d));
    edzEgFrissit();
    clearTimeout(edzKgT); edzKgT = setTimeout(() => { ezMent('torzs'); if(prvLap('egeszseg')) renderEgeszseg(); }, azonnal ? 0 : 700);
}
document.addEventListener('click', e => {
    if(!e.target.closest('#page-edzes [data-edzeghost]')) return;
    const eg = e.target.closest('[data-maeg]'); if(eg){ const [m, i] = eg.dataset.maeg.split('|'); maEgValt(m, +i); return; }
    if(e.target.closest('[data-maalv]')){ alvModal(); return; }
    const kl = e.target.closest('[data-edzkgl]');
    if(kl){ const l = ezMeresek().slice().sort((a, b) => a.d.localeCompare(b.d)), ut = l[l.length - 1];
        if(!ut){ e.target.closest('[data-edzeghost]').querySelector('[data-edzkg]').click(); return; }
        edzKgMent(ut.kg + (+kl.dataset.edzkgl) * 0.1); return; }
    if(e.target.closest('[data-edzkg]')){
        const l = ezMeresek().slice().sort((a, b) => a.d.localeCompare(b.d)), ut = l[l.length - 1];
        const v = prompt('Mai testsúly (kg):', ut ? ezMKg(ut.kg) : ''); if(v === null) return;
        const n = ezSzam(v); if(n) edzKgMent(n, true);
    }
});
// az Egészség oldal tetején ugyanaz a fülsor, mint az Edzésen (gépen a fejlécbe kerül)
// Két csoport egy sorban: az aktív rész (Edzés vagy Egészség) a kék címkéjével és a füleivel, a másik csak a nevével.
// A gombok sorrendje és száma ugyanaz marad (a telefonos alsó sáv ezekből a gombokból dolgozik), a fölösleges gombok gépen rejtve.
const EZ_CS_IK = { edz: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/></svg>',
    eg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>' };
function ezCsopFulHtml(akt, tabok){   // tabok: [[kulcs, név, aktív], …] – az Edzés fülei
    const gomb = (k, n, cls) => `<button type="button" data-eztab="${k}"${cls ? ` class="${cls}"` : ''}>${n}</button>`;
    // [Ma] külön, alapból ez az aktív · [Edzés] rányomva kinyílik (Terv, Napló, Haladás) · [Egészség] rányomva kinyílik (Áttekintés, Visszatekintés)
    const maOn = akt === 'edz' && tabok[0][2], edzNyit = akt === 'edz' && !maOn, al = tabok.slice(1);
    const ma = `<span class="ez-fcs ez-fma"><button type="button" data-eztab="${tabok[0][0]}"${maOn ? ' class="on"' : ''}>Ma</button></span>`;
    const edz = edzNyit
        ? `<span class="ez-fcs akt"><span class="ez-cs-nev on">${EZ_CS_IK.edz}Edzés</span>${al.map(([k, n, on]) => gomb(k, n, on ? 'on' : '')).join('')}</span>`
        : `<span class="ez-fcs"><button type="button" class="ez-cs-nev" data-eztab="${al[0][0]}">${EZ_CS_IK.edz}Edzés</button>${al.slice(1).map(([k, n]) => gomb(k, n, 'ez-cs-rejt')).join('')}</span>`;
    const eg = akt === 'eg'
        ? `<span class="ez-fcs akt"><span class="ez-cs-nev on">${EZ_CS_IK.eg}Egészség</span>`
            + [['ma', 'Áttekintés'], ['vissza', 'Visszatekintés']].map(([k, n]) => `<button type="button" data-egnezet="${k}"${egNezet === k ? ' class="on"' : ''}>${n}</button>`).join('') + '</span>'
        : `<span class="ez-fcs"><button type="button" class="ez-cs-nev" data-eztab="eg">${EZ_CS_IK.eg}Egészség</button></span>`;
    return `<div class="pz-seg2 ez-tabok ez-csop">${ma}${edz}${eg}</div>`;
}
function egFulHtml(){
    const stoa = !!(window.stoaAktiv && window.stoaAktiv());
    const t = stoa ? [['ma','Ma'],['terv','Terv'],['naplo','Napló'],['halad','Haladás']] : [['ma','Ma'],['attek','Áttekintés'],['csucs','Csúcsok'],['verseny','Versenyek'],['sablon','Sablonok']];
    return `<div class="card ez-fej"><b class="ez-cim">Edzés és egészség</b>${ezCsopFulHtml('eg', t)}</div>`;
}
// ---- Egészség · Visszatekintés: egy mutató egy időszakra (7 / 30 / 90 nap, 1 év), léptethetően ----
let egNezet = 'ma', egVtM = 'alv', egVtIdo = 30, egVtOff = 0;
const egVtTart = (off = egVtOff) => { const ig = ezPlusz(ezMa(), -off * egVtIdo); return [ezPlusz(ig, 1 - egVtIdo), ig]; };
const egSulyMap = () => { const m = {}; (ezAdat.torzs ? ezMeresek() : []).forEach(x => { if(x.kg) m[x.d] = x.kg; }); return m; };
const EG_VT_M = () => { const sm = egSulyMap(), k = v => Math.round(v).toLocaleString('hu-HU');
    return {
        lep: { n: 'Lépés', svg: EG_LEP_IK, f: s => nlNapLep(s) || null, szo: v => k(v) + ' lépés', cel: EG_LEP_CEL, celSzo: `${k(EG_LEP_CEL)}+ lépés` },
        alv: { n: 'Alvás', ik: 'hold', f: s => nlNapAlv(s) || null, szo: v => egPm(Math.round(v)), cel: 420, celSzo: '7+ óra', alvNap: true },
        min: { n: 'Alvásminőség', ik: 'csillogas', f: s => nlNapAlvM(s), szo: v => Math.round(v) + '', cel: 75, celSzo: '75+ pont', max: 100, alvNap: true },
        viz: { n: 'Víz', ik: 'csepp', f: s => nlNapViz(s) || null, szo: v => nlSzam(Math.round(v * 10) / 10) + ' pohár', cel: NL_VIZ_CEL, celSzo: `${NL_VIZ_CEL}+ pohár` },
        all: { n: 'Állás', ik: 'ember', f: s => nlNapAll(s) || null, szo: v => egPm(Math.round(v)) },
        allO: { n: 'Álló órák', ik: 'ember', f: s => nlNapAllO(s) || null, szo: v => nlSzam(Math.round(v * 10) / 10) + ' óra', cel: EG_ALL_CEL, celSzo: `${EG_ALL_CEL} óra` },
        kcal: { n: 'Aktív kalória', ik: 'lang', f: s => nlNapKcal(s) || null, szo: v => k(v) + ' kcal', cel: EG_KCAL_CEL, celSzo: `${EG_KCAL_CEL}+ kcal` },
        vo2: { n: 'VO2 max', ik: 'sziv', f: s => nlNapVo2(s), szo: v => nlSzam(Math.round(v * 10) / 10) + ' ml/kg/perc' },
        suly: { n: 'Testsúly', ik: 'merleg', f: s => sm[s] || null, szo: v => ezMKg(Math.round(v * 10) / 10) + ' kg' } }; };
const egAtl = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : null;
function egVtHtml(){
    const M = EG_VT_M(), m = M[egVtM] || M.alv, [tol, ig] = egVtTart(), [ptol, pig] = egVtTart(egVtOff + 1);
    const napok = []; for(let s = tol; s <= ig; s = ezPlusz(s, 1)) napok.push({ s, v: m.f(s) });
    const van = napok.filter(x => x.v != null), ertek = van.map(x => x.v), atl = egAtl(ertek);
    const elozo = []; for(let s = ptol; s <= pig; s = ezPlusz(s, 1)){ const v = m.f(s); if(v != null) elozo.push(v); }
    const patl = egAtl(elozo), kul = atl != null && patl != null ? atl - patl : null;
    const mx = van.length ? van.reduce((a, b) => b.v > a.v ? b : a) : null, mn = van.length ? van.reduce((a, b) => b.v < a.v ? b : a) : null;
    // oszlopok: egy év heti átlagokkal, rövidebb időszak naponta
    const osz = egVtIdo > 90 ? (() => { const r = []; for(let i = 0; i < napok.length; i += 7){ const h = napok.slice(i, i + 7), l = h.filter(x => x.v != null).map(x => x.v);
        r.push({ s: h[0].s, ig: h[h.length - 1].s, v: egAtl(l) }); } return r; })() : napok;
    const fels = Math.max(m.max || 0, m.cel || 0, ...osz.map(x => x.v || 0)) * (m.max ? 1 : 1.08) || 1;
    const also = egVtM === 'suly' || egVtM === 'vo2' ? Math.max(0, Math.floor(Math.min(...ertek.length ? ertek : [0]) * 0.97)) : 0;
    const mag = v => Math.max(3, (v - also) / (fels - also) * 100);
    const cimke = (x, i) => egVtIdo === 7 ? EG_NAP_R[ezD(x.s).getDay()] : (i % Math.ceil(osz.length / 6) === 0 ? (egVtIdo > 90 ? EZ_HO_R[+x.s.slice(5, 7) - 1] : `${+x.s.slice(5, 7)}.${+x.s.slice(8, 10)}.`) : '');
    const oszlop = osz.map((x, i) => `<span class="eg-vt-o${x.s === ezMa() ? ' ma' : ''}${m.alvNap && egVtIdo <= 90 ? '" data-alvnap="' + x.s + '" role="button' : ''}" title="${esc(x.ig ? `${prvDatumSzo(x.s)} – ${prvDatumSzo(x.ig)}` : prvDatumSzo(x.s))}: ${x.v != null ? esc(m.szo(x.v)) : 'nincs adat'}">
        <span class="eg-vt-s">${x.v != null ? `<i class="${m.cel && x.v >= m.cel ? 'meg' : ''}" style="height:${mag(x.v).toFixed(1)}%"></i>` : ''}</span><em>${cimke(x, i)}</em></span>`).join('');
    const vonal = (v, cls, sz) => v != null && v > also ? `<span class="eg-vt-v ${cls}" style="bottom:calc(18px + (100% - 18px) * ${(mag(v) / 100).toFixed(4)})"><em>${esc(sz)}</em></span>` : '';
    const idoSzo = egVtOff === 0 ? (egVtIdo === 365 ? 'az elmúlt egy év' : `az elmúlt ${egVtIdo} nap`) : `${prvDatumSzo(tol)} – ${prvDatumSzo(ig)}`;
    const kulSzo = kul == null ? '—' : `${kul > 0 ? '▲ +' : kul < 0 ? '▼ −' : '± '}${m.szo(Math.abs(kul)).replace(/^0 p$/, '0 p')}`;
    const kpi = [['Átlag', atl != null ? m.szo(atl) : '—', `${van.length}/${napok.length} napon van adat`],
        ['Előző időszakhoz', kulSzo, patl != null ? `akkor ${m.szo(patl)}` : 'nincs összevethető adat'],
        ['Legmagasabb', mx ? m.szo(mx.v) : '—', mx ? prvDatumSzo(mx.s) : ''],
        ['Legalacsonyabb', mn ? m.szo(mn.v) : '—', mn ? prvDatumSzo(mn.s) : ''],
        ...(m.cel ? [['Cél: ' + m.celSzo, van.length ? `${van.filter(x => x.v >= m.cel).length} nap` : '—', van.length ? `${Math.round(van.filter(x => x.v >= m.cel).length / van.length * 100)}% az adatos napokból` : '']] : [])];
    const lista = van.slice().reverse().slice(0, 120), lmx = Math.max(...ertek, 1);
    return `<div class="eg-vt">
        <div class="eg-vt-fej"><div class="eg-vt-m">${Object.entries(M).map(([k, x]) => `<button type="button" data-egvtm="${k}" class="${k === egVtM ? 'on' : ''}">${x.svg || sfIkon(x.ik)}${x.n}</button>`).join('')}</div>
            <div class="eg-vt-ido"><div class="pz-seg2">${[[7, '7 nap'], [30, '30 nap'], [90, '90 nap'], [365, '1 év']].map(([v, n]) => `<button type="button" data-egvtido="${v}"${egVtIdo === v ? ' class="on"' : ''}>${n}</button>`).join('')}</div>
                <button type="button" class="ez-lep" data-egvtlep="1" aria-label="Korábbi időszak">‹</button><b>${esc(idoSzo)}</b><button type="button" class="ez-lep" data-egvtlep="-1" aria-label="Későbbi időszak"${egVtOff ? '' : ' disabled'}>›</button></div></div>
        <div class="eg-vt-t">
            <section class="card eg-vt-k"><h4 class="pv-cim">${m.svg || sfIkon(m.ik)} ${m.n}<span class="pv-megj">${egVtIdo > 90 ? 'heti átlagok' : 'naponta'}</span></h4>
                <div class="eg-vt-kpi">${kpi.map(([c, v, a]) => `<span><em>${c}</em><b>${esc(v)}</b><small>${esc(a)}</small></span>`).join('')}</div>
                ${van.length ? `<div class="eg-vt-g">${vonal(atl, 'atl', 'átlag ' + (atl != null ? m.szo(atl) : ''))}${m.cel ? vonal(m.cel, 'cel', 'cél') : ''}${oszlop}</div>`
                    : `<p class="pv-megj eg-vt-ures">Ebben az időszakban nincs ${esc(m.n.toLowerCase())}-adat.${['lep', 'all', 'allO', 'kcal', 'vo2'].includes(egVtM) ? ' Ezt az Apple Egészségből a Parancs küldi.' : ''}</p>`}
            </section>
            <aside class="card eg-vt-l"><h4 class="pv-cim">Napok<span class="pv-megj">${van.length} bejegyzés</span></h4>
                <div class="eg-vt-ls">${lista.length ? lista.map(x => `<div class="eg-vt-sor"${m.alvNap ? ` data-alvnap="${x.s}" role="button" tabindex="0"` : ''}><span>${esc(prvDatumSzo(x.s))}</span>
                    <i><u class="${m.cel && x.v >= m.cel ? 'meg' : ''}" style="width:${Math.max(4, x.v / lmx * 100).toFixed(0)}%"></u></i><b>${esc(m.szo(x.v))}</b></div>`).join('') : '<p class="pv-megj">Nincs adat.</p>'}</div>
            </aside></div></div>`;
}
document.addEventListener('click', e => {
    if(!e.target.closest('#page-egeszseg, .pv-fej')) return;
    const n = e.target.closest('[data-egnezet]');
    if(n){ if(egNezet !== n.dataset.egnezet){ egNezet = n.dataset.egnezet; renderEgeszseg(); } return; }
    if(!e.target.closest('#page-egeszseg')) return;
    const mm = e.target.closest('[data-egvtm]'); if(mm){ egVtM = mm.dataset.egvtm; renderEgeszseg(); return; }
    const io = e.target.closest('[data-egvtido]'); if(io){ egVtIdo = +io.dataset.egvtido; egVtOff = 0; renderEgeszseg(); return; }
    const lp = e.target.closest('[data-egvtlep]'); if(lp){ egVtOff = Math.max(0, egVtOff + (+lp.dataset.egvtlep)); renderEgeszseg(); }
});
document.addEventListener('click', e => {
    const t = e.target.closest('#page-egeszseg [data-eztab]'); if(!t) return;
    if(t.dataset.eztab === 'eg') return;
    const tab = t.dataset.eztab;
    const a = document.querySelector('.nav a[data-page="edzes"]'); if(a) a.classList.remove('active');   // különben a menü „már itt vagy”-nak venné
    // az Edzés oldal megnyitáskor a Ma fülre áll – utána váltunk a választott fülre
    if(typeof prvMenj === 'function') prvMenj('edzes', () => { ezTab = tab; if(typeof renderEdz === 'function') renderEdz(); });
});
async function renderEgeszseg(){
    const host = document.getElementById('egBody'); if(!host) return;
    { const a = document.querySelector('.nav a[data-page="edzes"]'); if(a) a.classList.add('active'); }   // az összevont menüpont világít
    if(ezMasNezet()){ host.innerHTML = `${egFulHtml()}<div class="card pv-ures">Az egészség-adatok privátak – ránézés módban nem látszanak.</div>`; return; }
    // betöltés közben is a fülsor áll (a fejléc nem tűnik el az Edzés ↔ Egészség váltáskor)
    if(!host.innerHTML) host.innerHTML = `${egFulHtml()}${sfVaz()}`;
    const ma = ezMa();
    await Promise.all([ezBetolt('torzs'), nlBeall(), nlEv(+ma.slice(0, 4)), nlEv(+ezPlusz(ma, -29).slice(0, 4))]).catch(() => null);
    if(egNezet === 'vissza'){
        const [tol, ig] = egVtTart(), [ptol] = egVtTart(egVtOff + 1), evek = new Set();
        for(let y = +ptol.slice(0, 4); y <= +ig.slice(0, 4); y++) evek.add(y);
        await Promise.all([...evek].map(y => nlEv(y))).catch(() => null);
        if(!prvLap('egeszseg') || egNezet !== 'vissza') return;
        host.innerHTML = `${egFulHtml()}<button type="button" data-eguj hidden>Új adat</button>${egVtHtml()}`;
        return;
    }
    if(!prvLap('egeszseg')) return;
    host.innerHTML = `${egFulHtml()}<button type="button" data-eguj hidden>Új adat</button><div class="sf-hos eg-hos" data-eghos>${egHosHtml()}</div>
        <div class="eg-dobozok" data-egdobozok>${egDobozokHtml()}</div>
        <div class="eg-also"><div class="eg-also-b">${egTortHtml()}</div>
            <div class="eg-also-j"><h3 class="eg-al-cim">${sfIkon('merleg')} Testsúly</h3>${ezMeresHtml('', true)}</div></div>`;
}
window.sfShowEgeszseg = function(){ renderEgeszseg(); };
// „＋ Új egészségadat” (a fejléc sarkában): mit rögzítesz – alvás, víz vagy testsúly
function egUjModal(){
    const g = (k, ik, n, al) => `<button type="button" class="eg-uj-v" data-eguv="${k}"><i>${sfIkon(ik)}</i><span><b>${n}</b><em>${al}</em></span><u>›</u></button>`;
    const ov = ezModal('Új egészségadat', `<div class="eg-uj-l">${g('alv', 'hold', 'Alvás', 'lefekvés, ébredés, minőség')}${g('viz', 'csepp', 'Víz', '+1 pohár a mai naphoz')}${g('suly', 'merleg', 'Testsúly', 'mai mérés rögzítése')}</div>`,
        '<button type="button" class="btn" data-ezx>Mégse</button>');
    ov.querySelector('.modal').style.maxWidth = '420px';
    ov.addEventListener('click', e => { const b = e.target.closest('[data-eguv]'); if(!b) return; ov.remove();
        const k = b.dataset.eguv;
        if(k === 'alv') alvModal();
        else if(k === 'viz') maEgValt('viz', 1);
        else { const i = document.querySelector('#egBody [data-ezm]'); if(i){ i.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(() => i.focus(), 250); } } });
}
document.addEventListener('click', e => {
    if(!e.target.closest('#page-egeszseg')) return;
    const eg = e.target.closest('[data-maeg]'); if(eg){ const [m, i] = eg.dataset.maeg.split('|'); maEgValt(m, +i); return; }
    if(e.target.closest('[data-eguj]')){ egUjModal(); return; }
    if(e.target.closest('[data-maalv]')){ alvModal(); return; }
    const an = e.target.closest('[data-alvnap]'); if(an){ alvModal(an.dataset.alvnap); return; }
    if(e.target.closest('[data-egqtor]')){ egQMent(null); return; }
    if(e.target.closest('[data-ezmment]')){ if(ezMeresMent()) renderEgeszseg(); return; }
    const md = e.target.closest('[data-ezmdel]');
    if(md){ if(!confirm('Törlöd ezt a mérést?')) return; ezAdat.torzs.meresek = ezMeresek().filter(x => x.d !== md.dataset.ezmdel); ezMent('torzs'); renderEgeszseg(); return; }
    if(e.target.closest('[data-ezmcel]')){
        const v = prompt('Célsúly (kg) – üresen hagyva törlöd:', ezAdat.torzs.sulyCel ? ezMKg(ezAdat.torzs.sulyCel) : '');
        if(v === null) return;
        const n = ezSzam(v); if(n) ezAdat.torzs.sulyCel = Math.round(n * 10) / 10; else delete ezAdat.torzs.sulyCel;
        ezMent('torzs'); renderEgeszseg();
    }
});
document.addEventListener('input', e => {
    if(!(e.target.matches && e.target.matches('#egBody [data-egq]'))) return;
    const v = +e.target.value, o = nlAlvMOszt(v), b = document.querySelector('#egBody [data-egqert]'), sz = document.querySelector('#egBody [data-egqszo]');
    e.target.classList.remove('ures'); if(b){ b.textContent = v + '%'; b.style.color = EG_Q_SZIN[o]; } if(sz) sz.textContent = nlAlvMSzo(v);
});
document.addEventListener('change', e => { if(e.target.matches && e.target.matches('#egBody [data-egq]')) egQMent(+e.target.value); });
document.addEventListener('keydown', e => {
    if(e.key === 'Enter' && e.target.matches && e.target.matches('#egBody [data-ezm]')){ e.preventDefault(); if(ezMeresMent()) renderEgeszseg(); }
});

// a Stoa fejléc ＋ gombja (lásd stFejFrissit): az oldal saját „Új …” műveletét indítja
const ST_FEJ_UJ = { teendok: 'Új feladat' };
document.addEventListener('click', e => { if(e.target.closest('[data-stuj]') && typeof szUjInditas === 'function') szUjInditas(); });
document.addEventListener('click', e => { if(e.target.closest('[data-stkeres]')){ e.stopPropagation(); if(typeof szOldalKer === 'function') szOldalKer(!document.body.classList.contains('sz-ker-nyit')); } });
document.addEventListener('click', async e => { if(!e.target.closest('[data-mastviz]')) return;
    await nlEv(ezMa().slice(0, 4)).catch(() => null); maEgValt('viz', 1); renderPrivMa(); });
// ===== Stoa gyors rögzítés: egységes fél képernyős panel (képernyő fele + 40 px), lépésjelzővel =====
// Minden rögzítés a panelben menthető; mentés után a panel bezárul, alul visszavonható értesítés jelenik meg.
let stR = null;
const ST_R_IK = { koltes:'kartya', edzes:'sulyzo', bevetel:'trend', viz:'csepp', alvas:'hold', suly:'merleg', szokas:'pipadoboz', naplo:'jegyzet', link:'jobbra', esemeny:'naptar' };
const ST_R_ALK = [['koltes', 'Költés', '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>'],
    ['bevetel', 'Bevétel', '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>'],
    ['link', 'Link', '<svg viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>', 'c'],
    ['esemeny', 'Esemény', '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/></svg>'],
    ['cel', 'Cél', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>'],
    ['jegyzet', 'Jegyzet', '<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7M9 7h3"/></svg>'],
    ['edzes', 'Edzés', '<svg viewBox="0 0 24 24"><path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/></svg>'],
    ['kszem', 'Kiszemeltek', '<svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8z"/></svg>']];
// a gyors rögzítő fő eleme: új feladat írva vagy hanggal (mint a Feladatok lista alján)
function stRFdHero(){
    const d = PRV.teendok, ma = ezMa(), l = d && Array.isArray(d.lista) ? d.lista.filter(x => !x.kesz && x.d) : [];
    const maDb = l.filter(x => x.d === ma).length, lej = l.filter(x => x.d < ma).length;
    const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
    return `<div class="fdh"><div class="fdh-f"><span>Új feladat</span><button type="button" data-strfdlista>${maDb || lej ? `Ma ${maDb}${lej ? ` · <b>${lej} lejárt</b>` : ''}` : 'Feladatok'} ›</button></div>
        <form class="fdh-be" data-strfd><input type="text" data-strfdinp placeholder="Írd vagy mondd…" autocomplete="off" enterkeyhint="done" maxlength="300">
        <button type="button" class="mic" data-strfdmic aria-label="Diktálás">${MIC}</button></form>
        <div class="fdh-tipp">pl. „holnap 10-kor felhívni Pétert, és pénteken számla”</div></div>`;
}
document.addEventListener('submit', e => { if(!e.target.matches('#stRog [data-strfd]')) return; e.preventDefault();
    const i = e.target.querySelector('[data-strfdinp]'), v = (i.value || '').trim(); if(!v || typeof tdBont !== 'function') return;
    const l = tdBont(v); if(!l.length) return; i.value = '';
    if(l.length > 1) stRogNyit('fell', { tet: l, nyers: v }); else { stRZar(); tdMentUjak(l); } });
document.addEventListener('click', async e => {
    if(e.target.closest('#stRog [data-strfdmic]')){ const v = (document.querySelector('#stRog [data-strfdinp]') || {}).value || ''; await stRogNyit('fdikt', { szov: v.trim() }); tdDiktStart(); return; }
    if(e.target.closest('#stRog [data-strfdlista]')){ stRZar(); document.querySelector('#szAlso [data-szmenj="teendok"]')?.click(); }
});
// a mai pénzmozgás egy sorban (kiadás − bevétel)
function stRMaPenz(){ const ma = pzMaStr(), l = (pzTranz[pzMaHo()] || []).filter(t => t.d === ma && t.t !== 'atu'); if(!l.length) return 'Ma még nincs tétel';
    const n = l.reduce((a, t) => a + (t.t === 'bev' ? 1 : -1) * (t.o || 0), 0); return `Ma ${n < 0 ? '−' : n > 0 ? '+' : ''}${pzFt(Math.abs(n))} Ft`; }
// napi teendők: ami ma már rögzítve lett, zöld
function stRNapi(){
    const ma = ezMa(), S = stR || {}, viz = nlNapViz(ma), alv = nlNapAlv(ma), mer = (typeof ezMeresek === 'function' ? ezMeresek() : []).filter(m => m.d === ma).pop();
    let sz = { es: 0, kesz: 0 }; try { if(S.sz) sz = szNapiAllas(S.sz, ma); } catch(_){}
    const nb = (typeof nlNapBej === 'function' ? nlNapBej(ma) : []).length;
    return [{ k: 'viz', n: 'Víz', v: `${viz} / ${NL_VIZ_CEL}`, ok: viz >= NL_VIZ_CEL },
        { k: 'alvas', n: 'Alvás', v: alv ? `${Math.floor(alv / 60)}ó ${alv % 60}p` : 'nincs még', ok: !!alv },
        { k: 'suly', n: 'Testsúly', v: mer ? `${ezMKg(mer.kg)} kg` : 'nincs még', ok: !!mer },
        { k: 'szokas', n: 'Szokás', v: sz.es ? `${sz.kesz} / ${sz.es}` : 'nincs mára', ok: !!sz.es && sz.kesz >= sz.es },
        { k: 'naplo', n: 'Napló', v: nb ? `${nb} bejegyzés` : 'nincs még', ok: nb > 0 }];
}
// alkalmanként használt modulok: a panel bezárul, a modul „új” felülete nyílik
async function stRModul(lap){
    stRZar(true); szMenj(lap);
    if(lap === 'kiszemelt'){ const i = await szVarElem('#page-kiszemelt [data-kszbe]', 2500); if(i){ i.scrollIntoView({ block: 'center' }); i.focus(); } return; }
    const sel = SZ_UJ[lap].split(',').map(x => `#page-${lap} ${x.trim()}`).join(', ');
    const g = document.querySelector(sel) || await szVarElem(sel, 2500); if(g) g.click();
}
const ST_R_FO = [['bevetel', 'Bevétel', 'k'], ['viz', 'Víz +1', 'c'], ['alvas', 'Alvás', 'k'], ['suly', 'Testsúly', 'k'], ['szokas', 'Szokás', 'k'], ['naplo', 'Napló', 's'], ['link', 'Link', 'k'], ['esemeny', 'Esemény', 'k']];
const stRIsm = () => { try { return JSON.parse(localStorage.getItem('stoa_rog_ism') || 'null'); } catch(e){ return null; } };
const stRIsmMent = x => { try { localStorage.setItem('stoa_rog_ism', JSON.stringify(x)); } catch(e){} };
function stRToast(cim, al, vissza){
    document.getElementById('stRToast')?.remove();
    const t = document.createElement('div'); t.id = 'stRToast'; t.className = 'st-rtoast'; t.setAttribute('role', 'status');
    t.innerHTML = `<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg></i><span><b>${esc(cim)}</b>${al ? `<em>${esc(al)}</em>` : ''}</span>${vissza ? '<button type="button" data-strvissza>Visszavon</button>' : ''}`;
    document.body.appendChild(t); requestAnimationFrame(() => t.classList.add('be'));
    t._v = vissza; clearTimeout(window.__stRT); window.__stRT = setTimeout(() => { t.classList.remove('be'); setTimeout(() => t.remove(), 300); }, 5000);
}
document.addEventListener('click', async e => { const b = e.target.closest('[data-strvissza]'); if(!b) return; const t = b.closest('#stRToast');
    const fn = t && t._v; if(t) t.remove(); if(fn){ try { await fn(); } catch(_){} stoaToast && stoaToast('Visszavonva'); } });

async function stRogNyit(tip, elo){
    // költés / bevétel: ugyanaz a tételpanel, mint a szerkesztésnél
    if((tip === 'koltes' || tip === 'bevetel') && typeof pzUjLap === 'function'){ stRZar(true); return pzUjLap({ ...(elo || {}), t: tip === 'bevetel' ? 'bev' : 'ki' }); }
    stRZar(true); document.getElementById('stRToast')?.remove();
    const ov = document.createElement('div'); ov.id = 'stRog'; ov.className = 'st-rog-h';
    ov.innerHTML = '<div class="st-rog" role="dialog" aria-modal="true"></div>';
    document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add('be'));
    stR = { tip, lep: 0, ...(elo || {}) };
    if(tip === 'viz') return stRViz();
    await stRInit();
    stRRajz();
}
function stRZar(azonnal){ const ov = document.getElementById('stRog'); try { stRDiktStop(); } catch(_){}
    if(stR && stR.tip === 'cel' && stR.g && stR.g.kep && !stR.mentve && window.clStoaKepTorol) window.clStoaKepTorol(stR.g.kep); stR = null; if(!ov) return; if(azonnal) return ov.remove(); ov.classList.remove('be'); setTimeout(() => ov.remove(), 220); }
// előkészítés típusonként (adatok betöltése, alapértékek)
async function stRInit(){
    const S = stR, ma = ezMa();
    if(['koltes', 'bevetel'].includes(S.tip)){ await Promise.all([pzLoadKat(), pzLoadTorzs(), pzLoadTranz(pzMaHo()), pzLoadTranz(pzHoLep(pzMaHo(), -1))]).catch(() => null);
        const w = pzTorzsGet().penztarca; S.o = S.o ? String(S.o) : ''; S.p = S.p || pzAktTarca() || (w[0] && w[0].id) || ''; S.k = S.k || ''; S.a = S.a || ''; S.m = S.m || ''; S.ker = ''; S.d = S.d || pzMaStr(); S.megj = ''; S.nyit = ''; }
    if(S.tip === 'fo'){ await Promise.all([prvBetolt('teendok'), nlEv(ma.slice(0, 4)), ezBetolt('torzs'), pzLoadTranz(pzMaHo()), prvBetolt('szokasok').then(x => { S.sz = x; })].map(x => Promise.resolve(x).catch(() => null))); }
    if(['edzes', 'suly'].includes(S.tip)){ await Promise.all([ezBetolt('torzs'), ezEvekBetolt(ma)]).catch(() => null); }
    if(S.tip === 'edzes'){ const ut = stREdzUtolso(); S.sport = ut ? ut.sport : 'ero'; S.fok = ut ? ut.fok || '' : ''; S.perc = ut ? ut.perc || 45 : 45; S.erz = 'jo'; S.megj = ''; }
    if(S.tip === 'suly'){ const m = ezMeresek().slice().sort((a, b) => a.d.localeCompare(b.d)), ut = m[m.length - 1]; S.kg = ut ? ut.kg : 75; S.elo = ut ? ut.kg : null; S.ehgy = true; }
    if(S.tip === 'alvas'){ await nlEv(ma.slice(0, 4)).catch(() => null); const x = nlEg(ma); S.ido = !!(x.le && x.fel); S.le = x.le || '23:00'; S.fel = x.fel || '07:00'; S.alv = nlNapAlv(ma) || (S.ido ? stRAlvPerc(S.le, S.fel) : 450); S.q = nlNapAlvM(ma); S.idoNy = false; }
    if(S.tip === 'szokas'){ S.sz = await prvBetolt('szokasok').catch(() => ({})); }
    if(S.tip === 'naplo'){ await nlEv(ma.slice(0, 4)).catch(() => null); S.B = await nlBeall().catch(() => ({ hang: [], tev: [] })); S.h = S.h || 0; S.tev = []; S.megj = ''; }
    if(S.tip === 'link'){ S.mt = await prvBetolt('mentesek').catch(() => ({ lista: [] })); S.u = S.u || ''; S.cimke = '';
        try { const c = await navigator.clipboard.readText(); if(/^https?:\/\//i.test((c || '').trim())){ S.u = c.trim(); S.vago = true; } } catch(_){} }
    if(S.tip === 'kszem'){ S.ksz = await prvBetolt('kiszemelt').catch(() => ({ lista: [] })); S.n = S.n || ''; S.link = ''; S.kat = ''; S.prio = 'szeretnem'; S.ar = ''; S.arfigy = false; S.mikorra = ''; S.megj = '';
        try { const c = (await navigator.clipboard.readText() || '').trim(); if(/^https?:\/\//i.test(c)){ S.link = c; S.n = stRLinkNev(c); S.vago = true; } } catch(_){}
        if(S.n && !S.kat) S.kat = kszTipp(S.n); }
    if(S.tip === 'cel'){ S.gyors = S.gyors !== false; S.M = window.clStoaMeta ? window.clStoaMeta() : { TER: [], TIP: {}, NEH: [], SRC: [] };
        S.g = { name: '', ter: S.ter && S.ter.length ? S.ter : ['sz'], tip: 'cel', hor: '', neh: 0, stat: '', start: '', due: '', ev: '', src: '', to: '', from: '', manual: '', unit: '', karrierTier: '', leiras: '', kapcs: [], kep: '' }; S.hat = '';
        S.celok = []; if(window.clStoaCelok) window.clStoaCelok().then(l => { if(stR === S){ S.celok = l; if(S.g && (S.lep === 4)) stRRajz(); } }).catch(() => {}); }
    if(S.tip === 'jegyzet'){ S.txt = S.txt || ''; S.mappak = await stRJgMappak(); S.mappa = S.mappa || (() => { try { return localStorage.getItem('sf_st_jg_mappa') || ''; } catch(_){ return ''; } })() || S.mappak[0] || 'Ötletek'; S.emlek = ''; }
    if(S.tip === 'esemeny'){ S.em = await prvBetolt('emberek').catch(() => ({})); S.n = ''; S.d = ezPlusz(ma, 1); S.ido = '10:00'; S.elore = 0; S.ism = false; S.megj = ''; }
    if(S.tip === 'pzszur'){ S.kt = pzKerTip; S.kat = pzSz.kat.slice(); S.al = pzSz.al.slice(); S.p = pzNTarca; S.mind = false; }
    if(S.tip === 'pzido'){ S.hat = pzKerHat; S.ev = +pzTHo.slice(0, 4); S.tol = pzKerTol || (pzHoLep(pzMaHo(), -2) + '-01'); S.ig = pzKerIg || pzMaStr(); }
}
const stRAlvPerc = (le, fel) => { const m = t => { const [a, b] = String(t || '0:0').split(':').map(Number); return (a || 0) * 60 + (b || 0); }; let d = m(fel) - m(le); if(d <= 0) d += 1440; return Math.min(16 * 60, d); };
const stREdzUtolso = () => { const ma = ezMa(); for(let i = 0; i < 60; i++){ const d = ezPlusz(ma, -i); const e = ezNapLista(d).filter(x => x.sport !== 'pih' && ['ok', 'resz'].includes(x.st)).pop(); if(e) return { sport: e.sport, fok: e.fok || '', perc: e.perc || e.tp || 45, n: e.n }; } return null; };
const stRFt = n => pzFt(Math.abs(+n || 0));
// --- panel váz ---
function stRVaz({ kicker, cim, vissza, lepes, tart, gombok, fejJobb }){
    const S = stR, osz = lepes ? lepes[1] : 0;
    return `<div class="fog">${osz > 1 ? Array.from({ length: osz }, (_, i) => `<i class="${i === lepes[0] ? 'on' : i < lepes[0] ? 'volt' : ''}"></i>`).join('') : '<i class="sima"></i>'}</div>
        <div class="fej">${vissza ? '<button type="button" class="ik" data-strvissza-l aria-label="Vissza"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>' : ''}
            <div class="t">${kicker ? `<span class="k">${esc(kicker)}</span>` : ''}<h3>${cim}</h3></div>${fejJobb || ''}<button type="button" class="ik x" data-strzar aria-label="Bezárás"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>
        <div class="tart">${tart}</div>
        <div class="alja">${gombok}</div>`;
}
const stRGomb = (t, act, mas) => `<button type="button" class="${mas ? 'mas' : 'fo'}" data-stract="${act}">${t}</button>`;
const stRChip = (t, at, on) => `<button type="button" class="ch${on ? ' on' : ''}" ${at}>${t}</button>`;
const stRBill = () => `<div class="bill">${['1','2','3','4','5','6','7','8','9','000','0','⌫'].map(b => `<button type="button" data-strbill="${b}">${b === '⌫' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 5H9l-6 7 6 7h12zM18 9l-6 6M12 9l6 6"/></svg>' : b}</button>`).join('')}</div>`;
const stRLep = (fo, al, mez) => `<div class="lep"><button type="button" data-strlep="${mez}|-1" aria-label="Kevesebb">−</button><span><b>${fo}</b><em>${al}</em></span><button type="button" data-strlep="${mez}|1" aria-label="Több">+</button></div>`;
const stRSor = (c, v) => `<div class="sr"><span>${c}</span>${v}</div>`;
// --- rajz ---
function stRRajz(){
    const p = document.querySelector('#stRog .st-rog'); if(!p || !stR) return;
    const S = stR, ma = ezMa(); let h = '';
    if(S.tip === 'fo'){
        h = stRVaz({ cim: 'Mit rögzítesz?', fejJobb: '<a class="st-gyors" href="gyors.html" title="Egy mezős gyors rögzítés – tedd ki a kezdőképernyőre is">Gyors</a>', tart: `
            ${stRFdHero()}
            ${(() => { const nap = stRNapi(), kesz = nap.filter(x => x.ok).length; return `<div class="szek"><span>Minden nap</span><em>${kesz} / ${nap.length} kész</em></div>
            <div class="napi">${nap.map(x => `<button type="button" class="${x.ok ? 'ok' : ''}" data-strtip="${x.k}">${x.ok ? '<s><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg></s>' : ''}<i>${sfIkon(ST_R_IK[x.k])}</i><b>${x.n}</b><em>${x.v}</em></button>`).join('')}</div>`; })()}
            <div class="szek"><span>Alkalmanként</span></div>
            <div class="alk">${ST_R_ALK.map(([k, n, ik]) => `<button type="button" ${k.startsWith('@') ? `data-strmod="${k.slice(1)}"` : `data-strtip="${k}"`}><i>${ik}</i>${n}</button>`).join('')}</div>`, gombok: '' });
    }
    else if(S.tip === 'koltes' || S.tip === 'bevetel'){
        const be = S.tip === 'bevetel', osz = be ? 2 : 3, kick = (be ? 'Bevétel' : 'Költés') + ` · ${S.lep + 1}/${osz}`, o = +S.o || 0, jel = be ? '+' : '−';
        const w = pzTorzsGet().penztarca;
        if(S.lep === 0) h = stRVaz({ kicker: kick, cim: be ? 'Mennyi jött?' : 'Mennyi?', lepes: [0, osz], fejJobb: `<div class="irany">${[['koltes', 'Kiadás'], ['bevetel', 'Bevétel']].map(([k, t]) => `<button type="button" class="${S.tip === k ? 'on' : ''}" data-strirany="${k}">${t}</button>`).join('')}</div>`, tart: `<div class="osszeg${be ? ' be' : ''}">${o ? pzFt(o) : '0'} <small>Ft</small></div>${stRBill()}`, gombok: `<button type="button" class="fo" data-stract="tov"${o ? '' : ' disabled'}>Tovább</button>` });
        else if(!be && S.lep === 1){
            const jav = stRHolJavas();
            h = stRVaz({ kicker: kick, cim: 'Hol költötted?', vissza: true, lepes: [1, 3], tart: `<input type="search" class="inp" id="stRHol" value="${esc(S.ker || S.m)}" placeholder="Bolt, hely, szolgáltatás…" autocomplete="off">
                <div class="jav" id="stRJav">${stRJavHtml(jav)}</div>`,
                gombok: S.m && S.k && S.p ? `<button type="button" class="mas" data-stract="tov">Részletek</button><button type="button" class="fo" data-stract="ment">Mentés</button>` : `<button type="button" class="fo" data-stract="tov">Tovább</button>` });
        } else if(be && S.lep === 1){
            const kat = pzGyakoriKat('bev').slice(0, 8);
            h = stRVaz({ kicker: kick, cim: 'Honnan?', vissza: true, lepes: [1, 2], tart: `<span class="cim">Forrás</span><div class="chips">${kat.map(k => stRChip(esc(k.n), `data-strk="${esc(k.n)}"`, S.k === k.n)).join('')}</div>
                <span class="cim">Tárca</span><div class="chips">${w.map(x => stRChip(esc(x.n), `data-strp="${esc(x.id)}"`, S.p === x.id)).join('')}</div>`,
                gombok: `<button type="button" class="fo" data-stract="ment">Mentés · +${pzFt(o)} Ft</button>` });
        } else {
            const kat = S.k ? pzKatOf('ki', S.k) : null, tw = pzTarcaOf(S.p);
            const opt = S.nyit === 'k' ? `<div class="katr">${pzGyakoriKat('ki').map(k => `<button type="button" class="${S.k === k.n ? 'on' : ''}" data-strk="${esc(k.n)}"><i>${pzSvg(k.i || 'cimke')}</i><span>${esc(k.n)}</span></button>`).join('')}</div>
                ${kat && (kat.al || []).length ? `<div class="alkat"><span class="cim">Alkategória · ${esc(kat.n)}</span><div class="chips">${stRChip('Nincs', 'data-stra=""', !S.a)}${kat.al.map(a => stRChip(esc(a), `data-stra="${esc(a)}"`, S.a === a)).join('')}</div></div>` : ''}`
                : S.nyit === 'p' ? `<div class="chips nyit">${w.map(x => stRChip(esc(x.n), `data-strp="${esc(x.id)}"`, S.p === x.id)).join('')}</div>`
                : S.nyit === 'd' ? `<div class="chips nyit">${stRChip('Ma', `data-strd="${ma}"`, S.d === ma)}${stRChip('Tegnap', `data-strd="${ezPlusz(ma, -1)}"`, S.d === ezPlusz(ma, -1))}<label class="ch">Más nap<input type="date" id="stRDat" value="${S.d}" max="${ma}"></label></div>`
                : S.nyit === 'm' ? `<input type="text" class="inp" id="stRMegj" value="${esc(S.megj)}" placeholder="Jegyzet (nem kötelező)" maxlength="120">` : '';
            h = stRVaz({ kicker: kick, cim: `${esc(S.m || 'Költés')} · ${pzFt(o)} Ft`, vissza: true, lepes: [2, 3], tart: `<div class="sorok">
                ${stRSor('Kategória', `<button type="button" class="pill c" data-strnyit="k">${esc(S.k ? S.k + (S.a ? ' › ' + S.a : '') : 'Válassz')}</button>`)}${S.nyit === 'k' ? opt : ''}
                ${stRSor('Tárca', `<button type="button" class="pill a" data-strnyit="p">${esc(tw ? tw.n : 'Nincs')}</button>`)}${S.nyit === 'p' ? opt : ''}
                ${stRSor('Dátum', `<button type="button" class="pill" data-strnyit="d">${esc(S.d === ma ? 'Ma, ' + pzMostIdo() : pzNapCim(S.d))}</button>`)}${S.nyit === 'd' ? opt : ''}
                ${stRSor('Jegyzet', `<button type="button" class="pill" data-strnyit="m">${S.megj ? esc(S.megj.slice(0, 18)) : '+ Hozzáad'}</button>`)}${S.nyit === 'm' ? opt : ''}</div>`,
                gombok: `<button type="button" class="fo" data-stract="ment">Mentés</button>` });
        }
    }
    else if(S.tip === 'edzes'){
        const SP = [['ero', 'Erő'], ['fut', 'Futás'], ['bri', 'Kerékpár'], ['usz', 'Úszás'], ['mob', 'Jóga'], ['egy', 'Séta']];
        const FOK = S.sport === 'ero' ? ['Felsőtest', 'Láb', 'Teljes test', 'Core'] : S.sport === 'fut' ? ['Könnyű', 'Tempó', 'Intervallum', 'Hosszú'] : [];
        if(S.lep === 0){ const ut = stREdzUtolso();
            h = stRVaz({ kicker: 'Edzés · 1/2', cim: 'Mit edzettél?', lepes: [0, 2], tart: `${ut ? `<button type="button" class="ism" data-stredzism><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5"/></svg></i><span>Ismét: ${esc(ut.fok || ut.n)} · ${ut.perc} perc</span></button>` : ''}
                <span class="cim">Típus</span><div class="chips">${SP.map(([k, n]) => stRChip(n, `data-strsp="${k}"`, S.sport === k)).join('')}</div>
                ${FOK.length ? `<span class="cim">Fókusz</span><div class="chips">${FOK.map(f => stRChip(f, `data-strfok="${f}"`, S.fok === f)).join('')}</div>` : ''}`,
                gombok: `<button type="button" class="fo" data-stract="tov">Tovább</button>` }); }
        else { const ut = stREdzUtolso();
            h = stRVaz({ kicker: 'Edzés · 2/2', cim: esc(S.fok || (SP.find(x => x[0] === S.sport) || [, 'Edzés'])[1]), vissza: true, lepes: [1, 2], tart: `<div class="lepdoboz">${stRLep(S.perc, `perc${ut ? ' · legutóbb ' + ut.perc : ''}`, 'perc')}</div>
                <div class="chips">${[['konnyu', 'Könnyű'], ['jo', 'Jó'], ['kemeny', 'Kemény']].map(([k, n]) => stRChip(n, `data-strerz="${k}"`, S.erz === k)).join('')}${stRChip(S.megj ? esc(S.megj.slice(0, 14)) : '+ Jegyzet', 'data-strmegj')}</div>`,
                gombok: `<button type="button" class="fo" data-stract="ment">Mentés</button>` }); }
    }
    else if(S.tip === 'alvas'){
        const ora = Math.floor(S.alv / 60), perc = S.alv % 60;
        if(S.lep === 0) h = stRVaz({ kicker: 'Alvás · 1/2', cim: 'Mennyit aludtál?', lepes: [0, 2], tart: `
            <div class="lepdoboz">${stRLep(`${ora} ó ${perc} p`, S.ido ? `${esc(S.le)} → ${esc(S.fel)}` : 'tegnap éjjel', 'alv')}</div>
            <button type="button" class="opc${S.idoNy ? ' ny' : ''}" data-stralvido><span>Mikortól meddig? <em>nem kötelező</em></span><b>${S.ido ? `${esc(S.le)} → ${esc(S.fel)}` : '+ Megadom'}</b></button>
            ${S.idoNy ? `<div class="alvido"><label><span>Lefekvés</span><input type="time" id="stRLe" value="${esc(S.le)}"></label><i>→</i><label><span>Ébredés</span><input type="time" id="stRFel" value="${esc(S.fel)}"></label></div>` : ''}`,
            gombok: `<button type="button" class="fo" data-stract="tov">Tovább</button>` });
        else { const q = S.q, osz = q == null ? '' : nlAlvMOszt(q);
            let onb = false; try { onb = !localStorage.getItem('stoa_alv_onb'); } catch(_){}
            h = stRVaz({ kicker: 'Alvás · 2/2', cim: 'Milyen volt?', vissza: true, lepes: [1, 2], tart: `
                ${onb ? `<div class="onb"><b>Alvásminőség %</b><span>Ha az órád vagy a telefonod méri (Apple Watch, Oura, Sleep Cycle), írd be onnan a pontszámot. Ha nem, becsüld: <em>85+ pihentető</em>, <em>60 körül közepes</em>, <em>50 alatt gyenge</em>.</span><button type="button" data-stralvonb>Értem</button></div>` : ''}
                <div class="alvq"><div class="f"><span>Minőség</span><b class="q-${osz}">${q == null ? 'Válassz' : `${q}% · ${nlAlvMSzo(q)}`}</b></div>
                    <input type="range" id="stRQ" min="0" max="100" step="1" value="${q == null ? 70 : q}" class="q-${osz}${q == null ? ' ures' : ''}" aria-label="Alvásminőség százalékban">
                    <div class="chips">${[[90, 'Pihentető'], [65, 'Közepes'], [40, 'Rossz']].map(([v, n]) => stRChip(n, `data-strq="${v}"`, q === v)).join('')}</div></div>`,
                gombok: `<button type="button" class="fo" data-stract="ment"${q == null ? ' disabled' : ''}>Mentés · ${ora} ó ${perc} p</button>` }); }
    }
    else if(S.tip === 'suly'){
        h = stRVaz({ kicker: 'Testsúly', cim: 'Mai mérés', tart: `<div class="lepdoboz">${stRLep(String(Math.round(S.kg * 10) / 10).replace('.', ','), `kg${S.elo ? ' · legutóbb ' + String(S.elo).replace('.', ',') : ''}`, 'kg')}</div>
            <div class="chips">${stRChip('Ma, ' + pzMostIdo(), '', true)}${stRChip('Reggel, éhgyomor', 'data-strehgy', S.ehgy)}</div>`,
            gombok: `<button type="button" class="fo" data-stract="ment">Mentés</button>` });
    }
    else if(S.tip === 'szokas'){
        const l = szAktiv(S.sz).filter(x => szEsedekes(x, ma)), kesz = l.filter(x => szKesz(S.sz, x, ma)).length;
        h = stRVaz({ kicker: `Szokások · ${kesz} / ${l.length} kész`, cim: 'Mai szokások', tart: l.length ? `<div class="lista">${l.map(x => { const on = szKesz(S.sz, x, ma);
            return `<button type="button" class="szs${on ? ' on' : ''}" data-strsz="${esc(x.id)}"><i>${on ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>' : ''}</i><span>${esc(x.n)}</span><em>${szHeti(x) ? `${szHetDb(S.sz, x, ma)}/${x.het} a héten` : ''}</em></button>`; }).join('')}</div>` : '<p class="ures">Mára nincs esedékes szokás.</p>',
            gombok: `<button type="button" class="fo" data-strzar>Kész</button>` });
    }
    else if(S.tip === 'naplo'){
        const B = S.B || {}, H = (B.hang && B.hang.length > 5 ? B.hang : ['', 'Szörnyű', 'Vacak', 'Meh', 'Jó', 'Király']);
        if(S.lep === 0) h = stRVaz({ kicker: 'Napló · 1/3', cim: 'Hogy vagy?', lepes: [0, 3], tart: `<div class="napcim">${esc(pzNapCim(ma))} · ${pzMostIdo()}</div>
            <div class="arcok">${[1, 2, 3, 4, 5].map(i => `<button type="button" class="${S.h === i ? 'on' : ''}" data-strh="${i}"><i style="color:${NL_SZ[i] || '#6b7894'}">${typeof nlArc === 'function' ? nlArc(i) : i}</i><span>${esc(String(H[i] || '').replace(/^./, c => c.toUpperCase()))}</span></button>`).join('')}</div>`,
            gombok: (stRSR() ? `<button type="button" class="mas mic2" data-strnlmond aria-label="Mondd el"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>Mondd el</button>` : stRGomb('Kihagyom', 'tov', true)) + stRGomb('Tovább', 'tov') });
        else if(S.lep === 1){ const db = new Map(); for(const b of Object.values(PRV).flatMap(d => (d && d.bej) || [])) for(const t of b.tev || []) db.set(t, (db.get(t) || 0) + 1);
            const tev = (B.tev || []), gyak = tev.filter(t => db.get(t.id)).sort((a, b) => db.get(b.id) - db.get(a.id)).slice(0, 8);
            const cs = [...(B.csop || []), { id: '', n: 'Egyéb' }].map(c => [c, tev.filter(t => (t.cs || '') === c.id || (!c.id && !(B.csop || []).some(x => x.id === t.cs)))]).filter(([, l]) => l.length);
            const chip = t => stRChip(esc(t.n), `data-strtev="${esc(t.id)}"`, S.tev.includes(t.id));
            h = stRVaz({ kicker: `Napló · 2/3${S.tev.length ? ` · ${S.tev.length} kiválasztva` : ''}`, cim: 'Mit csináltál?', vissza: true, lepes: [1, 3], tart: `${gyak.length ? `<span class="cim">★ Gyakori</span><div class="chips">${gyak.map(chip).join('')}</div>` : ''}
                <div class="csoportok">${cs.map(([c, l]) => { const db2 = l.filter(t => S.tev.includes(t.id)).length, ny = S.nyitCs === (c.id || '_');
                    return `<div class="csop${ny ? ' ny' : ''}"><button type="button" class="csf" data-strcs="${esc(c.id || '_')}"><span>${esc(c.n)}</span><em>${db2 ? `<b>${db2}</b> / ` : ''}${l.length}</em><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>${ny ? `<div class="chips">${l.map(chip).join('')}</div>` : ''}</div>`; }).join('')}</div>`,
                gombok: stRGomb('Kihagyom', 'tov', true) + stRGomb('Tovább', 'tov') }); }
        else { const nevek = S.tev.map(id => ((S.B.tev || []).find(t => t.id === id) || {}).n).filter(Boolean);
            h = stRVaz({ kicker: 'Napló · 3/3 · nem kötelező', cim: 'Jegyzet', vissza: true, lepes: [2, 3], tart: `<button type="button" class="ism" data-strvissza-l><span>${S.h ? esc(String(H[S.h] || '').replace(/^./, c => c.toUpperCase())) + ' nap' : 'Hangulat nélkül'} · ${nevek.length} tevékenység${nevek.length ? `<em>${esc(nevek.slice(0, 3).join(', '))}</em>` : ''}</span><b>Módosít</b></button>
                <div class="chips egysor">${['Mi ment ma jól?', 'Miért vagy hálás?', 'Mi volt a nap legjobb része?', 'Min akadtál el?'].map(q => stRChip(q, `data-strq2="${q}"`)).join('')}</div>
                <div class="nl-ta${S.dikt ? ' rec' : ''}"><textarea class="inp ta" id="stRMegj" placeholder="${S.dikt ? 'Hallgatlak…' : 'Mi történt ma? Írd vagy mondd el…'}">${esc(S.megj)}</textarea>
                    ${stRSR() ? `<button type="button" class="mic" data-strnldikt aria-label="${S.dikt ? 'Diktálás leállítása' : 'Diktálás'}">${S.dikt ? '<b class="negyzet"></b>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>'}</button>` : ''}</div>
                <div class="nl-felism" id="stRNlF">${stNlFelHtml()}</div>`,
                gombok: `<button type="button" class="fo" data-stract="ment">Mentés</button>` }); }
    }
    else if(S.tip === 'kszem'){
        const PR = [['raer', 'Ráér'], ['szeretnem', 'Szeretném'], ['kell', 'Kell']];
        if(S.lep === 0) h = stRVaz({ kicker: 'Kiszemelt · 1/2', cim: 'Mit néztél ki?', lepes: [0, 2], tart: `<input type="text" class="inp" id="stRKsz" value="${esc(S.n)}" placeholder="Név vagy link (pl. futócipő)" maxlength="120" autocomplete="off">
            ${S.link ? `<span class="megj">${esc(stRDomain(S.link))}${S.vago ? ' · a vágólapról' : ''}</span>` : ''}
            <span class="cim">Lista</span><div class="chips">${KSZ_KAT.map(k => stRChip(esc(k[1]), `data-strkszk="${k[0]}"`, S.kat === k[0])).join('')}</div>
            <span class="cim">Mennyire kell?</span><div class="chips">${PR.map(([k, t]) => stRChip(t, `data-strkszp="${k}"`, S.prio === k)).join('')}</div>`,
            gombok: stRGomb('Mentés', 'ment', true) + stRGomb('Tovább', 'tov') });
        else { const ar = +String(S.ar).replace(/\D/g, '') || 0;
            h = stRVaz({ kicker: 'Kiszemelt · 2/2', cim: `${esc(S.n || 'Kiszemelt')}${ar ? ' · ' + pzFt(ar) + ' Ft' : ''}`, vissza: true, lepes: [1, 2], tart: `<div class="sorok">
                ${stRSor('Ár', `<label class="pill c ar"><input type="text" inputmode="numeric" id="stRKszAr" value="${ar ? esc(pzFt(ar)) : ''}" placeholder="+ Hozzáad"><em>${ar ? 'Ft' : ''}</em></label>`)}
                ${stRSor('Árfigyelés', `<button type="button" class="pill${S.arfigy ? ' a' : ''}" data-strkszaf>${S.arfigy ? 'Be · 10% alatt' : 'Ki'}</button>`)}
                ${stRSor('Mikorra', `<label class="pill">${S.mikorra ? esc(pzNapCim(S.mikorra)) : '+ Hozzáad'}<input type="date" id="stRKszMik" value="${esc(S.mikorra)}" min="${ma}"></label>`)}
                ${stRSor('Jegyzet', `<button type="button" class="pill" data-strmegj>${S.megj ? esc(S.megj.slice(0, 18)) : '+ Hozzáad'}</button>`)}</div>`,
                gombok: stRGomb('Mentés', 'ment') }); }
    }
    else if(S.tip === 'fdikt'){
        const vegl = S.szov || '', koz = S.koz || '', van = !!stRSR();
        h = stRVaz({ kicker: 'Feladatok', cim: S.rec ? 'Mondd el…' : 'Mondd vagy írd', tart: van ? `<div class="hangk td-dikt${S.rec ? ' rec' : ''}">
                <div class="hf"><span class="ido"><i></i>${S.rec ? 'Figyelek' : 'Szünet'} · ${stHangIdo()}</span><em>Szünetnél nem áll le</em></div>
                <div class="hullam">${Array.from({ length: 26 }, (_, i) => `<i style="--d:${(i * 137 % 100) / 100}s;--h:${6 + (i * 53 % 22)}px"></i>`).join('')}</div>
                <p class="szov td-szov">${vegl ? tdSzinez(vegl) : ''} <span>${esc(koz)}</span>${!vegl && !koz ? `<span>${S.hiba ? esc(S.hiba) : 'Pl. „Hívjam fel a szerelőt holnap 9-kor, vegyek tejet és tojást, és fizessem be a lakbért minden hónap 5-én.”'}</span>` : ''}<i class="kur"></i></p></div>`
            : `<textarea class="inp ta" id="stRTdT" rows="4" placeholder="Pl. holnap 9-kor szerelő, vegyek tejet és tojást, minden hónap 5-én lakbér">${esc(vegl)}</textarea><span class="megj">Ezen a böngészőn nincs beszédfelismerés – a billentyűzet mikrofonjával diktálhatsz.</span>`,
            gombok: van ? `<div class="hgomb"><button type="button" class="el" data-tdd="elvet">Elvet</button><button type="button" class="mic stop${S.rec ? ' on' : ''}" data-tdd="${S.rec ? 'stop' : 'ujra'}" aria-label="${S.rec ? 'Leállítás' : 'Folytatás'}">${S.rec ? '<b class="negyzet"></b>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>'}</button><button type="button" class="rog sot" data-tdd="kesz">Kész</button></div>` : stRGomb('Tovább', 'tdtov') });
    }
    else if(S.tip === 'fell' || S.tip === 'fszerk'){
        const szerk = S.tip === 'fszerk', LST = [...new Set([...TD_LISTAK, ...((PRV.teendok && PRV.teendok.lista) || []).map(x => x.l).filter(Boolean)])];
        const kartya = (x, i) => `<div class="td-k"><div class="kf"><i class="kor"></i><input type="text" value="${esc(x.n)}" data-tdn="${i}" maxlength="140" aria-label="Feladat">${szerk ? '' : `<button type="button" class="x" data-tdx="${i}" aria-label="Kihagyás">×</button>`}</div>
            <div class="kc"><label class="ch k">${x.d ? esc(tdNapSzo(x.d)) : 'Nap'}<input type="date" data-tdfd="${i}" value="${esc(x.d)}"></label><label class="ch k">${x.ido ? esc(x.ido) : 'Időpont'}<input type="time" data-tdfi="${i}" value="${esc(x.ido)}"></label>
                <button type="button" class="ch c lsz" data-tdfl="${i}" style="--lc:${tdSzin(x.l)}">${esc(x.l || 'Lista')}</button><button type="button" class="ch z${x.ism ? '' : ' ki'}" data-tdfr="${i}">${x.ism ? (x.ism.t === 'havi' && x.ism.n ? `Havonta ${x.ism.n}-én` : tdIsmSzo(x.ism).replace(/^./, c => c.toUpperCase())) : 'Nem ismétlődik'}</button>
                ${x.ido ? `<button type="button" class="ch k${x.eml ? '' : ' ki'}" data-tdfe="${i}">Emlékeztet</button>` : ''}
                <button type="button" class="ch c${x.p ? '' : ' ki'}" data-tdfp="${i}">${x.p ? 'Prioritás ' + '!'.repeat(x.p) : 'Prioritás'}</button><button type="button" class="ch c${x.zas ? '' : ' ki'}" data-tdfz="${i}">Zászló</button></div>
                ${szerk ? `<input type="text" class="mj" data-tdm="${i}" value="${esc(x.megj || '')}" placeholder="Megjegyzés" maxlength="300">` : ''}</div>`;
        // szerkesztés: címkés sorok (mint a többi részletező panel)
        const szerkHtml = x => { const i = 0, ISM = x.ism ? (x.ism.t === 'havi' && x.ism.n ? `Havonta ${x.ism.n}-én` : tdIsmSzo(x.ism).replace(/^./, c => c.toUpperCase())) : 'Nincs';
            return `<input type="text" class="inp td-cim" data-tdn="0" value="${esc(x.n)}" maxlength="140" aria-label="Feladat">
            <div class="sorok td-sorok">
                ${stRSor('Nap', `<label class="pill${x.d ? ' a' : ''}">${x.d ? esc(tdNapSzo(x.d)) : '+ Hozzáad'}<input type="date" data-tdfd="${i}" value="${esc(x.d)}"></label>`)}
                ${stRSor('Időpont', `<label class="pill${x.ido ? ' a' : ''}">${x.ido ? esc(x.ido) : '+ Hozzáad'}<input type="time" data-tdfi="${i}" value="${esc(x.ido)}"></label>`)}
                ${stRSor('Ismétlődés', `<button type="button" class="pill${x.ism ? ' z' : ''}" data-tdfr="${i}">${esc(ISM)}</button>`)}
                ${x.ido ? stRSor('Emlékeztető', `<button type="button" class="kapcs${x.eml ? ' on' : ''}" data-tdfe="${i}" role="switch" aria-checked="${!!x.eml}"><i></i></button>`) : ''}
                ${stRSor('Prioritás', `<div class="seg kicsi">${[0, 1, 2, 3].map(v => `<button type="button" class="${(x.p || 0) === v ? 'on' : ''}" data-tdfpv="${v}">${v ? '!'.repeat(v) : '–'}</button>`).join('')}</div>`)}
                ${stRSor('Zászló', `<button type="button" class="kapcs nar${x.zas ? ' on' : ''}" data-tdfz="${i}" role="switch" aria-checked="${!!x.zas}"><i></i></button>`)}</div>
            <span class="cim">Lista</span><div class="chips">${LST.map(l => `<button type="button" class="ch ter${x.l === l ? ' on' : ''}" data-tdflv="${esc(l)}" style="--c:${tdSzin(l)}"><i></i>${esc(l)}</button>`).join('')}</div>
            <span class="cim">Megjegyzés</span><textarea class="inp ta td-mj" data-tdm="${i}" rows="2" maxlength="300" placeholder="Pl. részletek, összeg, link">${esc(x.megj || '')}</textarea>`; };
        const db = S.tet.length;
        h = stRVaz({ kicker: szerk ? 'Feladat · ' + esc(S.tet[0].l || '') : S.nyers && !S.dikt ? 'Beírásból' : 'Diktálásból', cim: szerk ? 'Részletek' : db ? `${db} feladat lett belőle` : 'Nem maradt feladat', fejJobb: szerk ? '' : '<button type="button" class="alap" data-tdd="meg">🎙 Még</button>',
            tart: szerk ? szerkHtml(S.tet[0]) : `<div class="td-kk">${S.tet.map(kartya).join('')}</div>`,
            gombok: szerk ? `<button type="button" class="mas" data-tdd="torol">Törlés</button><button type="button" class="fo" data-tdd="ment">Mentés</button>`
                : `<button type="button" class="mas" data-tdd="egyben"${S.nyers ? '' : ' disabled'}>Egyben</button><button type="button" class="fo" data-tdd="ment"${db ? '' : ' disabled'}>Mentés (${db})</button>` });
        p.dataset.lst = LST.join('|');
    }
    else if(S.tip === 'hang'){
        const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
        if(S.lep === 0) h = stRVaz({ kicker: 'Hangjegyzet', cim: S.rec ? 'Mondd…' : S.hiba ? 'Nem indult el' : 'Koppints és mondd', tart: `<div class="hangk${S.rec ? ' rec' : ''}">
                <div class="hf"><span class="ido"><i></i>${S.rec ? 'Felvétel' : 'Szünet'} · ${stHangIdo()}</span><em>Mappa: automatikus</em></div>
                <div class="hullam">${Array.from({ length: 26 }, (_, i) => `<i style="--d:${(i * 137 % 100) / 100}s;--h:${6 + (i * 53 % 22)}px"></i>`).join('')}</div>
                <p class="szov"><b>${esc(S.vegl || '')}</b> <span>${esc(S.koz || '')}</span>${!S.vegl && !S.koz ? `<span>${S.hiba ? esc(S.hiba) : S.rec ? 'Hallgatlak…' : 'A mikrofonra koppintva indul a felvétel.'}</span>` : ''}</p></div>`,
            gombok: `<div class="hgomb"><button type="button" class="el" data-sthang="elvet">← Elvet</button><button type="button" class="mic${S.rec ? ' on' : ''}" data-sthang="mic" aria-label="${S.rec ? 'Felvétel leállítása' : 'Felvétel'}">${MIC}</button>
                <button type="button" class="rog" data-sthang="${S.lock || !S.tart ? 'kesz' : 'lock'}">${S.lock || !S.tart ? 'Kész ✓' : 'Rögzít ↑'}</button></div><span class="hsugo">${S.tart && !S.lock ? 'Elengedve ment' : S.rec ? 'Kész: a pipára koppints' : ''}</span>` });
        else { const db = S.tetelek.filter(x => x.on).length;
            h = stRVaz({ kicker: 'Hangjegyzet · kész', cim: 'Hová kerüljenek?', tart: `<div class="hlej"><i>▶</i><b>Hangjegyzet · ${stHangIdo(S.hossz)}</b><button type="button" data-sthang="szoveg">${S.szovNyit ? 'Elrejt' : 'Szöveg'}</button></div>
                ${S.szovNyit ? `<p class="hszov">${esc(S.vegl)}</p>` : ''}
                <span class="cim nagy">${S.tetelek.length} ${S.tetelek.length === 1 ? 'dolgot' : 'dolgot'} hallottam</span>
                <div class="htet">${S.tetelek.map((x, i) => `<div class="${x.on ? 'on' : ''}"><button type="button" class="pp" data-sthangon="${i}" aria-pressed="${x.on}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg></button>
                    <span><b>${esc(x.cim)}</b><em>${esc(x.al)}</em></span><button type="button" class="tip t-${x.tip}" data-sthangtip="${i}">${ST_HANG_TIP[x.tip]}▾</button></div>`).join('')}</div>`,
                gombok: `<button type="button" class="mas" data-sthang="csak">Csak jegyzet</button><button type="button" class="fo" data-sthang="ment"${db ? '' : ' disabled'}>Mentés (${db})</button>` }); }
    }
    else if(S.tip === 'cel'){
        const g = S.g, M = S.M, LEP = S.gyors ? ['nev', 'mikor'] : ['nev', 'milyen', 'mikor', 'meres', 'kep', 'miert'], lp = LEP[S.lep] || 'nev', n = LEP.length;
        const kick = `${S.gyors ? 'Új cél' : 'Új cél · részletes'} · ${S.lep + 1}/${n}`, utolso = S.lep === n - 1;
        const tov = (cimke, tilt) => `<button type="button" class="fo" data-stract="${utolso ? 'ment' : 'tov'}"${tilt ? ' disabled' : ''}>${cimke || (utolso ? 'Létrehozás' : 'Tovább')}</button>`;
        const ma = ezMa(), y = +ma.slice(0, 4), honapVeg = (() => { const d = ezD(ma); const v = new Date(d.getFullYear(), d.getMonth() + 1, 0); return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`; })();
        const negyedVeg = (() => { const d = ezD(ma), q = Math.floor(d.getMonth() / 3); const v = new Date(d.getFullYear(), q * 3 + 3, 0); return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`; })();
        const HAT = [['ho', 'Ez a hónap', honapVeg], ['nv', 'Negyedév vége', negyedVeg], ['ev', 'Idén', `${y}-12-31`], ['jev', 'Jövőre', `${y + 1}-12-31`], ['nincs', 'Nincs határidő', '']];
        const terChip = t => `<button type="button" class="ch ter${g.ter.includes(t.k) ? ' on' : ''}" data-strcter="${t.k}" style="--c:${t.szin}"><i></i>${esc(t.rov || t.n)}</button>`;
        let tart = '', gomb = tov();
        if(lp === 'nev'){
            tart = `<input type="text" class="inp" id="stRCelN" value="${esc(g.name)}" placeholder="pl. Lefutni a félmaratont" maxlength="100" autocomplete="off">
                <span class="cim">Terület <em>(több is lehet)</em></span><div class="chips">${M.TER.map(terChip).join('')}</div>
                ${S.gyors ? '' : `<span class="cim">Típus</span><div class="chips">${Object.entries(M.TIP).map(([k, t]) => stRChip(esc(t), `data-strctip="${k}"`, g.tip === k)).join('')}</div>`}`;
            gomb = tov('', !g.name.trim());
        } else if(lp === 'milyen'){
            tart = `<span class="cim">Táv</span><div class="chips">${[['', 'Nem tudom'], ['rovid', 'Rövid táv'], ['hosszu', 'Hosszú táv']].map(([k, t]) => stRChip(t, `data-strchor="${k}"`, g.hor === k)).join('')}</div>
                <span class="cim">Nehézség</span><div class="chips">${M.NEH.map((t, i) => stRChip(i ? esc(t) : 'Nem számít', `data-strcneh="${i}"`, (g.neh || 0) === i)).join('')}</div>
                <span class="cim">Státusz</span><div class="chips">${stRChip('Automatikus', 'data-strcstat=""', !g.stat)}${(M.STAT || []).map(([k, t]) => stRChip(esc(t), `data-strcstat="${k}"`, g.stat === k)).join('')}</div>`;
            gomb = stRGomb('Kihagyom', 'tov', true) + tov();
        } else if(lp === 'mikor'){
            tart = `<span class="cim">Határidő</span><div class="chips">${HAT.map(([k, t]) => stRChip(t, `data-strchat="${k}|${esc(HAT.find(x => x[0] === k)[2])}"`, S.hat === k)).join('')}<label class="ch rejt${S.hat === 'datum' ? ' on' : ''}">${S.hat === 'datum' && g.due ? esc(pzNapCim(g.due)) : 'Dátum…'}<input type="date" id="stRCelDue" value="${esc(g.due)}" min="${ma}"></label></div>
                ${S.gyors ? `<span class="cim">Típus</span><div class="chips">${Object.entries(M.TIP).map(([k, t]) => stRChip(esc(t), `data-strctip="${k}"`, g.tip === k)).join('')}</div>`
                : `<span class="cim">Kezdés</span><div class="chips">${stRChip('Most', 'data-strcst="ma"', g.start === ma)}${stRChip('Még nem', 'data-strcst=""', !g.start)}<label class="ch rejt${g.start && g.start !== ma ? ' on' : ''}">${g.start && g.start !== ma ? esc(pzNapCim(g.start)) : 'Dátum…'}<input type="date" id="stRCelSt" value="${esc(g.start)}"></label></div>`}`;
            gomb = S.gyors ? stRGomb('Részletesen', 'celreszl', true) + tov('Létrehozás') : tov();
        } else if(lp === 'meres'){
            const src = M.SRC.filter(([k]) => k === 'manual' || /^penz_/.test(k) || (g.ter.includes('ov') && (k !== 'karrier' || (M.KARRIER || []).length)));
            const u = (M.SRC.find(x => x[0] === g.src) || [])[2] || g.unit || '';
            tart = `<span class="cim">Mit mérsz?</span><div class="chips">${stRChip('Nem mérem', 'data-strcsrc=""', !g.src)}${src.map(([k, t]) => stRChip(esc(t.replace(/^Pénzügyek – /, '')), `data-strcsrc="${k}"`, g.src === k)).join('')}</div>
                ${g.src === 'karrier' ? `<span class="cim">Célpozíció</span><div class="chips">${M.KARRIER.map(t => stRChip(esc(t.title), `data-strckar="${esc(t.tier)}"`, (g.karrierTier || 'fiok') === t.tier)).join('')}</div>`
                : g.src ? `<div class="sorok">
                    ${stRSor('Célérték', `<label class="pill a ar"><input type="text" inputmode="decimal" id="stRCelTo" value="${esc(g.to)}" placeholder="pl. 21"><em>${esc(u)}</em></label>`)}
                    ${stRSor('Kiindulás', `<label class="pill ar"><input type="text" inputmode="decimal" id="stRCelFrom" value="${esc(g.from)}" placeholder="0"><em>${esc(u)}</em></label>`)}
                    ${g.src === 'manual' ? stRSor('Mértékegység', `<label class="pill ar"><input type="text" id="stRCelUnit" value="${esc(g.unit)}" placeholder="km, db, Ft" maxlength="10"></label>`) : ''}</div>` : '<span class="megj">Mérés nélkül is követheted: Folyamatban → Sikerült.</span>'}`;
            gomb = tov('', g.src && g.src !== 'karrier' && String(g.to).trim() === '');
        } else if(lp === 'kep'){
            const kl = (S.celok || []).filter(c => c.stat !== 'arch');
            tart = `<span class="cim">Borítókép</span>
                ${M.KEP ? `<div class="celkep${g.kep ? ' van' : ''}">${S.kepUrl ? `<img src="${S.kepUrl}" alt="Borítókép">` : `<i>${esc((g.name || '?').trim()[0] || '?')}</i>`}
                    <div><label class="ch">${S.kepFel ? 'Feltöltés…' : g.kep ? 'Másik kép…' : 'Kép feltöltése…'}<input type="file" id="stRCelKep" accept="image/*" hidden></label>${g.kep ? stRChip('Törlés', 'data-strckeptor') : ''}</div></div>`
                : '<span class="megj">Borítóképet csak a saját céljaidhoz tölthetsz fel.</span>'}
                <span class="cim">Kapcsolódó célok <em>(több is lehet)</em></span>
                ${kl.length ? `<div class="chips">${kl.map(c => `<button type="button" class="ch ter${g.kapcs.includes(c.id) ? ' on' : ''}" data-strckap="${esc(c.id)}" style="--c:${c.szin}"><i></i>${esc(c.n.length > 34 ? c.n.slice(0, 33) + '…' : c.n)}</button>`).join('')}</div>` : `<span class="megj">${S.celok ? 'Még nincs más célod.' : 'Célok betöltése…'}</span>`}`;
            gomb = stRGomb('Kihagyom', 'tov', true) + tov('', S.kepFel);
        } else if(lp === 'miert'){
            const t0 = M.TER.find(t => t.k === g.ter[0]) || {};
            tart = `<textarea class="inp ta" id="stRCelMiert" rows="3" placeholder="Miért fontos neked? Mi lesz más, ha sikerül?" maxlength="5000">${esc(g.leiras)}</textarea>
                <div class="sorok">${stRSor('Cél', `<b class="ossz">${esc(g.name)}</b>`)}${stRSor('Terület', `<span class="pill" style="background:${t0.hat || '#eef1f5'};color:${t0.szin || '#1b2a4a'}">${esc(g.ter.map(k => { const t = M.TER.find(x => x.k === k) || {}; return t.rov || t.n; }).join(', '))}</span>`)}
                ${stRSor('Határidő', `<span class="pill">${g.due ? esc(pzNapCim(g.due)) : 'nincs'}</span>`)}${S.gyors ? '' : stRSor('Borító · kapcsolat', `<span class="pill">${g.kep ? 'kép' : 'nincs kép'} · ${g.kapcs.length} cél</span>`)}${stRSor('Mérés', `<span class="pill">${g.src === 'karrier' ? esc(((M.KARRIER || []).find(t => t.tier === (g.karrierTier || 'fiok')) || {}).title || 'karrier') : g.src ? esc(pzFt(+String(g.to).replace(/\s/g, '').replace(',', '.') || 0)) + ' ' + esc((M.SRC.find(x => x[0] === g.src) || [])[2] || g.unit || '') : 'nem mérem'}</span>`)}</div>`;
        }
        h = stRVaz({ kicker: kick, cim: { nev: 'Mi a célod?', milyen: 'Milyen cél?', mikor: 'Mikorra?', meres: 'Hogyan méred?', kep: 'Borító és kapcsolat', miert: 'Miért fontos?' }[lp], vissza: S.lep > 0, lepes: [S.lep, n], tart, gombok: gomb });
    }
    else if(S.tip === 'jegyzet'){
        h = stRVaz({ kicker: 'Jegyzet', cim: 'Mi jár a fejedben?', tart: `<textarea class="inp ta" id="stRJg" rows="3" placeholder="Írd vagy diktáld…" maxlength="4000">${esc(S.txt)}</textarea>
            <span class="cim">Mappa</span><div class="chips">${[...new Set([S.mappa, ...S.mappak])].filter(Boolean).slice(0, 7).map(m => stRChip(esc(m), `data-strjgm="${esc(m)}"`, S.mappa === m)).join('')}${stRChip('+ Új', 'data-strjgmuj')}</div>
            <span class="cim">Hozzáad</span><div class="chips">${stRSR() ? stRChip(S.dikt ? '● Diktálás…' : 'Hang', 'data-strjgdikt', !!S.dikt) : ''}<label class="ch${S.emlek ? ' on' : ''}">${S.emlek ? esc(pzNapCim(S.emlek.slice(0, 10)) + ' ' + S.emlek.slice(11, 16)) : 'Emlékeztető'}<input type="datetime-local" id="stRJgEml" value="${esc(S.emlek)}"></label></div>`,
            gombok: stRGomb('Mentés', 'ment') });
    }
    else if(S.tip === 'link'){
        const cim = [...new Set((S.mt.lista || []).flatMap(x => x.t || []))].slice(0, 8);
        h = stRVaz({ kicker: 'Link', cim: 'Mentés későbbre', tart: `<input type="url" class="inp" id="stRLink" value="${esc(S.u)}" placeholder="https://…" autocomplete="off">${S.vago ? '<span class="megj">a vágólapról</span>' : ''}
            <span class="cim">Gyűjtemény</span><div class="chips">${stRChip('Később', 'data-strcimke=""', !S.cimke)}${cim.map(c => stRChip(esc(c), `data-strcimke="${esc(c)}"`, S.cimke === c)).join('')}${stRChip('+ Új', 'data-strcimkeuj')}</div>`,
            gombok: `<button type="button" class="fo" data-stract="ment">Mentés</button>` });
    }
    else if(S.tip === 'pzszur'){
        const n = pzStSzurSzam(S), w = pzTorzsGet().penztarca;
        const kdb = new Map(); for(const t of (pzTranz[pzTHo] || [])) if(t.k) kdb.set(t.k, (kdb.get(t.k) || 0) + 1);
        const kl = [...new Set([...[...kdb.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]), ...pzLista('ki').map(k => k.n), ...pzLista('bev').map(k => k.n)])];
        const lat = S.mind ? kl : kl.slice(0, 7); for(const k of S.kat) if(!lat.includes(k)) lat.push(k);
        const alok = S.kat.map(k => [k, ((pzKatOf('ki', k) || pzKatOf('bev', k) || {}).al || [])]).filter(([, l]) => l.length);
        h = stRVaz({ cim: 'Szűrés', fejJobb: '<button type="button" class="alap" data-strszalap>Alaphelyzet</button>', tart: `
            <span class="cim">Típus</span><div class="seg">${[['mind', 'Mind'], ['ki', 'Kiadás'], ['bev', 'Bevétel'], ['atu', 'Átutalás']].map(([k, t]) => `<button type="button" class="${S.kt === k ? 'on' : ''}" data-strkt="${k}">${t}</button>`).join('')}</div>
            <span class="cim">Kategória</span><div class="chips">${lat.map(k => stRChip(esc(k), `data-strszk="${esc(k)}"`, S.kat.includes(k))).join('')}${!S.mind && kl.length > 7 ? stRChip(`+ ${kl.length - 7}`, 'data-strszmind') : ''}</div>
            ${alok.map(([k, l]) => `<span class="cim">Alkategória · ${esc(k)}</span><div class="chips">${l.map(a => stRChip(esc(a), `data-strsza="${esc(k + '|' + a)}"`, S.al.includes(k + '|' + a))).join('')}</div>`).join('')}
            ${w.length ? `<span class="cim">Tárca</span><div class="chips">${w.map(x => stRChip(`${esc(x.n)} <em>${(x.o || 0) < 0 ? '−' : ''}${pzFt(Math.abs(x.o || 0))}</em>`, `data-strszp="${esc(x.id)}"`, S.p === x.id)).join('')}${stRChip('Nincs tárca', `data-strszp="${PZ_NINCS_TARCA}"`, S.p === PZ_NINCS_TARCA)}</div>` : ''}`,
            gombok: `<button type="button" class="fo ink" data-stract="ment">${n} tétel mutatása</button>` });
    }
    else if(S.tip === 'pzido'){
        const HO = ['Jan.', 'Febr.', 'Márc.', 'Ápr.', 'Máj.', 'Jún.', 'Júl.', 'Aug.', 'Szept.', 'Okt.', 'Nov.', 'Dec.'];
        h = stRVaz({ cim: 'Időszak', tart: `<span class="cim">Nézet</span><div class="seg">${[['ho', 'Hónap'], ['ev', 'Év'], ['idoszak', 'Tól–ig']].map(([k, t]) => `<button type="button" class="${S.hat === k ? 'on' : ''}" data-strhat="${k}">${t}</button>`).join('')}</div>
            ${S.hat === 'idoszak' ? `<div class="alvido"><label><span>Tól</span><input type="date" id="stRTol" value="${esc(S.tol)}"></label><i>→</i><label><span>Ig</span><input type="date" id="stRIg" value="${esc(S.ig)}"></label></div>`
            : `<div class="evsor"><button type="button" data-strev="-1" aria-label="Előző év">‹</button><b>${S.ev}</b><button type="button" data-strev="1" aria-label="Következő év">›</button></div>
               ${S.hat === 'ho' ? `<div class="hok">${HO.map((n, i) => { const h2 = `${S.ev}-${String(i + 1).padStart(2, '0')}`; return `<button type="button" class="${h2 === pzTHo && pzKerHat === 'ho' ? 'on' : ''}" data-strho="${h2}">${n}</button>`; }).join('')}</div>` : ''}`}
            <span class="cim">Megjelenítés</span><div class="seg">${[['lista', 'Lista'], ['naptar', 'Naptár']].map(([k, t]) => `<button type="button" class="${(pzStNaptar ? 'naptar' : 'lista') === k ? 'on' : ''}" data-strnez="${k}">${t}</button>`).join('')}</div>`,
            gombok: S.hat === 'ho' ? '' : `<button type="button" class="fo ink" data-stract="ment">${S.hat === 'ev' ? `${S.ev} egész éve` : 'Alkalmaz'}</button>` });
    }
    else if(S.tip === 'pzkez'){
        const tg = new Set(Object.values(pzTranz).flat().flatMap(t => pzTg(t)));
        const sor = (n, at, j) => `<button type="button" class="kez" ${at}><span>${n}</span>${j ? `<em>${j}</em>` : ''}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`;
        h = stRVaz({ cim: 'Kezelés', tart: `<span class="cim">Beállítások</span><div class="lista">
            ${sor('Kategóriák', 'data-strkez="kat"', pzLista('ki').length + pzLista('bev').length)}${sor('Szabályok', 'data-strkez="szab"', '')}${sor('Címkék', 'data-strkez="tg"', tg.size || '')}
            ${sor('Ikonok', 'data-strkez="ikon"', '')}${sor('Importálás', 'data-strkez="imp"', 'CSV')}${sor('Duplikátumok', 'data-strkez="dupla"', '')}</div>`, gombok: '' });
    }
    else if(S.tip === 'esemeny'){
        const napok = [[ma, 'Ma'], [ezPlusz(ma, 1), 'Holnap'], ...[2, 3, 4].map(i => [ezPlusz(ma, i), EZ_NAP[ezNapIdx(ezPlusz(ma, i))]])];
        const dd = ezD(S.d), dSzo = (napok.find(x => x[0] === S.d) || [, `${EZ_HO_R[dd.getMonth()]} ${dd.getDate()}.`])[1];
        if(S.lep === 0) h = stRVaz({ kicker: 'Esemény · 1/2', cim: 'Mi lesz?', lepes: [0, 2], tart: `<input type="text" class="inp" id="stREsN" value="${esc(S.n)}" placeholder="pl. Fogorvos" maxlength="80">
            <span class="cim">Nap</span><div class="chips">${napok.map(([d, n]) => stRChip(n, `data-strd="${d}"`, S.d === d)).join('')}<label class="ch${napok.some(x => x[0] === S.d) ? '' : ' on'}">Más nap…<input type="date" id="stRDat" value="${S.d}" min="${ma}"></label></div>
            <span class="cim">Időpont</span><div class="chips">${['08:00', '10:00', '14:30', '18:00'].map(t => stRChip(t, `data-strido="${t}"`, S.ido === t)).join('')}${stRChip('Egész nap', 'data-strido=""', !S.ido)}</div>`,
            gombok: `<button type="button" class="fo" data-stract="tov">Tovább</button>` });
        else { const EL = [[0, 'Aznap'], [1, '1 nappal előtte'], [3, '3 nappal előtte'], [7, '1 héttel előtte']];
            h = stRVaz({ kicker: 'Esemény · 2/2', cim: `${esc(S.n || 'Esemény')} · ${esc(dSzo.toLowerCase())}${S.ido ? ' ' + S.ido : ''}`, vissza: true, lepes: [1, 2], tart: `<div class="sorok">
                ${stRSor('Emlékeztető', `<button type="button" class="pill a" data-strelore>${(EL.find(x => x[0] === S.elore) || EL[0])[1]}</button>`)}
                ${stRSor('Ismétlődés', `<button type="button" class="pill" data-strism2>${S.ism ? 'Évente' : 'Nincs'}</button>`)}
                ${stRSor('Jegyzet', `<button type="button" class="pill" data-strmegj>${S.megj ? esc(S.megj.slice(0, 18)) : '+ Hozzáad'}</button>`)}</div>`,
                gombok: `<button type="button" class="fo" data-stract="ment">Mentés</button>` }); }
    }
    p.innerHTML = h; p.classList.toggle('fo', S.tip === 'fo');
}
// --- napló: hangulat és tevékenységek a szövegből ---
const NL_HANG_RE = [[5, /(szuper|kiraly|fantasztikus|csodalatos|tokeletes|nagyszeru|zsenialis|legjobb nap|imadtam|fenomenalis|eszmeletlen)/g],
    [4, /(jo nap|jol (ment|telt|ereztem|sikerult)|jo volt|orulok|boldog|halas|elegedett|sikeres|pozitiv|klassz|vidam|jokedv)/g],
    [3, /(\boke\b|semleges|atlagos|\bmeh\b|elment|olyan amilyen|vegyes|se jo se rossz)/g],
    [2, /(farad|rossz|vacak|stressz|ideges|szomoru|nyugtalan|lehangolt|nem ment|unalmas|kimerult|feszult|szorong)/g],
    [1, /(szornyu|borzalmas|\bszar\b|pocsek|katasztrofa|legrosszabb|kibirhatatlan|tragikus)/g]];
const NL_SZINONIMA = [[/\b(edz|gym|sulyz|kondi|crossfit)/, /kondi|edz|gym/], [/\b(fut|kocog)/, /fut/], [/\b(alud|alv|alszo|aludt)/, /alv/], [/\b(csalad|anyu|apu|gyerek|tesom)/, /csalad/],
    [/\b(film|sorozat|netflix|mozi)/, /film/], [/\b(takarit|porszi|rendet rak)/, /takarit/], [/\b(fozt|fozok|fozes|fozni)/, /foz/], [/\b(olvas|konyv)/, /olvas/], [/\b(setal|seta)/, /seta|setal/],
    [/\b(pihen|lazit|relax)/, /pihen/], [/\b(meditál|medit)/, /medit/], [/\b(halogat|halasztot)/, /halogat/], [/\b(ovb|ugyfel|irodaban)/, /^ovb$/], [/\b(sport|foci|kosar|tenisz|padel)/, /sport/]];
function stNlFelismer(szoveg){
    const t = ' ' + nlNorm(szoveg) + ' ', S = stR || {}, B = S.B || {};
    let h = 0, best = 0; for(const [lv, re] of NL_HANG_RE){ const n = (t.match(re) || []).length; if(n > best){ best = n; h = lv; } }
    const tev = [];
    for(const x of B.tev || []){ const n = nlNorm(x.n), szavak = n.split(' ').filter(w => w.length >= 4);
        const toves = szavak.length && szavak.every(w => new RegExp('\\b' + w.slice(0, Math.max(3, w.length - 2)).replace(/[.*+?^${}()|[\]\\]/g, '')).test(t));
        const szin = NL_SZINONIMA.some(([tr, nr]) => nr.test(n) && tr.test(t));
        if(toves || szin) tev.push(x.id); }
    return { h, tev };
}
function stNlFelHtml(){
    const S = stR; if(!S || !(S.megj || '').trim()) return '';
    const f = stNlFelismer(S.megj), B = S.B || {}, H = (B.hang && B.hang.length > 5 ? B.hang : ['', 'Szörnyű', 'Vacak', 'Meh', 'Jó', 'Király']);
    if(!f.h && !f.tev.length) return '';
    return `<span class="cim">Felismertem a szövegből</span><div class="chips">${f.h ? `<button type="button" class="ch hg${S.h === f.h ? ' on' : ''}" data-strnlh="${f.h}" style="--c:${NL_SZ[f.h] || '#6b7894'}"><i></i>Hangulat: ${esc(String(H[f.h] || '').replace(/^./, c => c.toUpperCase()))}</button>` : ''}${f.tev.map(id => { const x = (B.tev || []).find(y => y.id === id); return x ? stRChip((S.tev.includes(id) ? '✓ ' : '+ ') + esc(x.n), `data-strnlt="${esc(id)}"`, S.tev.includes(id)) : ''; }).join('')}</div>`;
}
function stNlAlkalmaz(){ const S = stR; if(!S) return; const f = stNlFelismer(S.megj || ''); if(f.h && !S.h) S.h = f.h; for(const id of f.tev) if(!S.tev.includes(id)) S.tev.push(id); }
function stNlDikt(){
    const S = stR; if(!S || S.tip !== 'naplo') return;
    if(S.dikt){ stRDiktR && stRDiktR._leall(); return; }
    const alap = (S.megj || '').trim(); S.dikt = true; stRRajz();
    stRDiktInd(() => { if(stR !== S) return; S.dikt = false; stNlAlkalmaz(); stRRajz(); },
        (v, koz) => { if(stR !== S) return; S.megj = [alap, v, koz].filter(Boolean).join(' '); const t = document.getElementById('stRMegj'); if(t) t.value = S.megj; const f = document.getElementById('stRNlF'); if(f) f.innerHTML = stNlFelHtml(); },
        err => { S.dikt = false; stRRajz(); stRToast('A diktálás itt nem érhető el', err === 'not-allowed' ? 'Engedélyezd a mikrofont' : 'Használd a billentyűzet mikrofonját'); });
}
document.addEventListener('click', e => {
    const S = stR; if(!S || S.tip !== 'naplo' || !e.target.closest('#stRog')) return; let b;
    if(e.target.closest('[data-strnlmond]')){ S.lep = 2; stRRajz(); return stNlDikt(); }
    if(e.target.closest('[data-strnldikt]')) return stNlDikt();
    if((b = e.target.closest('[data-strnlh]'))){ const v = +b.dataset.strnlh; S.h = S.h === v ? 0 : v; return stRRajz(); }
    if((b = e.target.closest('[data-strnlt]'))){ const id = b.dataset.strnlt; S.tev = S.tev.includes(id) ? S.tev.filter(x => x !== id) : [...S.tev, id]; return stRRajz(); }
});
document.addEventListener('input', e => { if(stR && stR.tip === 'naplo' && e.target.id === 'stRMegj'){ clearTimeout(stNlFelHtml._t); stNlFelHtml._t = setTimeout(() => { const f = document.getElementById('stRNlF'); if(f) f.innerHTML = stNlFelHtml(); }, 350); } });
// --- „Hol költötted?” javaslatok: hely → kategória · tárca (a legutóbbi alapján) ---
function stRHolJavas(){
    const S = stR, f = pzNorm(S.ker || '').trim(), db = new Map();
    for(const t of Object.values(pzTranz).flat()){ if(!t || !t.m || t.t !== 'ki') continue; const n = pzNevTiszta(t.m).trim(); if(!n) continue; const k = pzNorm(n);
        const x = db.get(k) || { n, db: 0, t }; x.db++; if(String(t.d) >= String(x.t.d)) x.t = t; db.set(k, x); }
    return [...db.entries()].filter(([k]) => !f || k.includes(f)).sort((a, b) => (f ? b[0].startsWith(f) - a[0].startsWith(f) : 0) || b[1].db - a[1].db).slice(0, 4).map(e => e[1]);
}
function stRJavHtml(l){
    const S = stR, ker = (S.ker || '').trim();
    const logo = x => { const k = pzKatOf('ki', x.t.k) || {}; return pzNevLogo(x.n, 'pz-ikon') || (typeof pzTetelIkHtml === 'function' && pzTetelIkHtml(x.t, k, 'pz-a-av')) || pzIk(k.i || 'cimke', k.c || 'szurke'); };
    return l.map(x => `<button type="button" class="${pzNorm(x.n) === pzNorm(S.m) ? 'on' : ''}" data-strhol="${esc(x.n)}"><i class="lg">${logo(x)}</i><span><b>${esc(x.n)}</b><em>${esc([x.t.k, (pzTarcaOf(x.t.p) || {}).n].filter(Boolean).join(' · '))}</em></span><i>${x.db}×</i></button>`).join('')
        + (ker && !l.some(x => pzNorm(x.n) === pzNorm(ker)) ? `<button type="button" data-strhol="${esc(ker)}"><i class="lg uj">+</i><span><b>„${esc(ker)}” új helyként</b><em>Kategória a következő lépésben</em></span></button>` : '');
}
// --- mentések ---
async function stRMent(){
    const S = stR, ma = ezMa();
    if(S.tip === 'pzszur'){ pzKerTip = S.kt; pzSz.kat = S.kat.slice(); pzSz.al = S.al.filter(a => S.kat.includes(a.split('|')[0])); pzNTarca = S.p; stRZar(); renderPzNaplo(); return; }
    if(S.tip === 'pzido'){ if(S.hat === 'ev'){ pzKerHat = 'ev'; pzTHo = `${S.ev}-${pzTHo.slice(5)}`; } else if(S.hat === 'idoszak'){ pzKerHat = 'idoszak'; pzKerTol = S.tol; pzKerIg = S.ig; } stRZar(); pzFrissit(); return; }
    if(S.tip === 'koltes' || S.tip === 'bevetel'){
        const o = +S.o || 0; if(!o) return;
        const ho = S.d.slice(0, 7); await pzLoadTranz(ho);
        const be = S.tip === 'bevetel', k = S.k || (be ? (pzLista('bev')[0] || {}).n : (pzKatOf('ki', 'Egyéb') ? 'Egyéb' : (pzLista('ki')[0] || {}).n)) || 'Egyéb';
        const uj = { id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: be ? 'bev' : 'ki', d: S.d, ...(S.d === pzMaStr() ? { ido: pzMostIdo() } : {}), k, a: S.k ? S.a : '', m: (S.m || '').trim(), o, ...(S.p ? { p: S.p } : {}), ...(S.megj ? { megj: S.megj } : {}) };
        pzTranz[ho] = pzTranz[ho] || []; pzTranz[ho].push(uj); pzSaveTranz(ho);
        let tz = pzTarcaHat(uj, 1); if(uj.m){ try { if(pzSzolgFelvesz(uj.m)) tz = true; } catch(_){} } if(tz) pzSaveTorzs(); pzSyncTervezo(ho);
        if(uj.p){ pzGyTarca = uj.p; try { localStorage.setItem('sf_pz_tarca_' + pzUid(), uj.p); } catch(_){} }
        if(!be) stRIsmMent({ tip: 'koltes', cim: `${uj.m || uj.k} · ${pzFt(o)} Ft`, t: { k: uj.k, a: uj.a, m: uj.m, o, p: uj.p } });
        stRZar(); stRUtan();
        stRToast(`${be ? 'Bevétel' : 'Költés'} mentve · ${be ? '+' : ''}${pzFt(o)} Ft`, [uj.k, (pzTarcaOf(uj.p) || {}).n].filter(Boolean).join(' · '), async () => {
            pzTranz[ho] = (pzTranz[ho] || []).filter(x => x.id !== uj.id); pzSaveTranz(ho); if(pzTarcaHat(uj, -1)) pzSaveTorzs(); pzSyncTervezo(ho); stRUtan(); });
        return;
    }
    if(S.tip === 'edzes'){
        const SPN = { ero:'Erősítés', fut:'Futás', bri:'Kerékpár', usz:'Úszás', mob:'Jóga', egy:'Séta' };
        const l = ezNapLista(ma), terv = l.find(e => e.sport === S.sport && !['ok', 'resz'].includes(e.st));
        let uj;
        if(terv){ uj = { ...terv, st: 'ok', tp: S.perc, ...(S.fok ? { fok: S.fok } : {}), erz: S.erz, ...(S.megj ? { megj: S.megj } : {}) }; ezNapSet(ma, l.map(e => e === terv ? uj : e)); }
        else { uj = { id: 'e' + Date.now().toString(36), sport: S.sport, n: S.fok ? `${SPN[S.sport]} – ${S.fok.toLowerCase()}` : SPN[S.sport], perc: S.perc, tp: S.perc, st: 'ok', ...(S.fok ? { fok: S.fok } : {}), erz: S.erz, ...(S.megj ? { megj: S.megj } : {}) }; ezNapSet(ma, [...l, uj]); }
        ezMent(ma.slice(0, 4));
        stRIsmMent({ tip: 'edzes', cim: `${S.fok || SPN[S.sport]} · ${S.perc} perc`, t: { sport: S.sport, fok: S.fok, perc: S.perc } });
        stRZar(); stRUtan();
        stRToast(`Edzés mentve · ${S.perc} perc`, uj.n, async () => { ezNapSet(ma, terv ? ezNapLista(ma).map(e => e.id === terv.id ? terv : e) : ezNapLista(ma).filter(e => e.id !== uj.id)); ezMent(ma.slice(0, 4)); stRUtan(); });
        return;
    }
    if(S.tip === 'alvas'){
        const y = ma.slice(0, 4), doc = await nlEv(y), eg = doc.eg || (doc.eg = {}), x = eg[ma] || (eg[ma] = {}), regi = { ...x };
        x.alv = S.alv; x.alvM = S.q; if(S.ido){ x.le = S.le; x.fel = S.fel; } else { delete x.le; delete x.fel; }
        prvMent(nlEvKulcs(y)); stRZar(); stRUtan();
        stRToast(`Alvás mentve · ${Math.floor(S.alv / 60)} ó ${S.alv % 60} p`, '', async () => { eg[ma] = regi; if(!Object.keys(regi).length) delete eg[ma]; prvMent(nlEvKulcs(y)); stRUtan(); });
        return;
    }
    if(S.tip === 'suly'){
        const regi = ezMeresek().slice(), kg = Math.round(S.kg * 10) / 10;
        const l = regi.filter(x => x.d !== ma); const elo = regi.find(x => x.d === ma);
        l.push(ezTiszta({ ...(elo || {}), d: ma, kg })); ezAdat.torzs.meresek = l.sort((a, b) => a.d.localeCompare(b.d)); ezMent('torzs');
        stRZar(); stRUtan();
        stRToast(`Testsúly mentve · ${String(kg).replace('.', ',')} kg`, S.elo ? `legutóbb ${String(S.elo).replace('.', ',')} kg` : '', async () => { ezAdat.torzs.meresek = regi; ezMent('torzs'); stRUtan(); });
        return;
    }
    if(S.tip === 'naplo'){
        const megj = (document.getElementById('stRMegj') || {}).value; if(megj != null) S.megj = megj;
        if(!S.h && !S.tev.length && !S.megj.trim()){ stRZar(); return; }
        const y = ma.slice(0, 4), doc = await nlEv(y);
        const uj = { id: prvUjId(), d: ma, ido: pzMostIdo(), ...(S.h ? { h: S.h } : {}), tev: S.tev.slice(), ...(S.megj.trim() ? { megj: S.megj.trim() } : {}) };
        doc.bej.push(uj); prvMent(nlEvKulcs(y)); stRZar(); stRUtan();
        const szUj = await nlSzokPipa(uj);
        stRToast('Napló mentve', `${S.tev.length} tevékenység${szUj.length ? ' · szokás is ✓' : ''}`, async () => { doc.bej = doc.bej.filter(b => b.id !== uj.id); prvMent(nlEvKulcs(y)); nlSzokVissza(uj.d, szUj); stRUtan(); });
        return;
    }
    if(S.tip === 'kszem'){
        const n = (S.n || '').trim(); if(!n){ S.lep = 0; stRRajz(); return document.getElementById('stRKsz')?.focus(); }
        const d = S.ksz; if(!Array.isArray(d.lista)) d.lista = [];
        const ar = +String(S.ar).replace(/\D/g, '') || 0;
        const uj = { id: prvUjId(), n, kat: S.kat || kszTipp(n), prio: S.prio, d: new Date().toISOString(), ...(ar ? { ar } : {}), ...(S.link ? { link: S.link } : {}), ...(S.megj ? { megj: S.megj } : {}), ...(S.mikorra ? { mikorra: S.mikorra } : {}), ...(S.arfigy ? { arfigy: 10 } : {}) };
        d.lista.unshift(uj); prvMent('kiszemelt'); stRZar(); if(prvLap('kiszemelt')) renderKiszemelt();
        stRToast('Kiszemelt mentve', [(KSZ_KAT.find(k => k[0] === uj.kat) || [])[1], ar ? pzFt(ar) + ' Ft' : ''].filter(Boolean).join(' · '), async () => { d.lista = d.lista.filter(x => x.id !== uj.id); prvMent('kiszemelt'); if(prvLap('kiszemelt')) renderKiszemelt(); });
        return;
    }
    if(S.tip === 'cel'){
        const g = S.g; if(!g.name.trim()){ S.lep = 0; return stRRajz(); }
        if(g.src && g.src !== 'karrier' && String(g.to).trim() === ''){ return; }
        if(g.src === 'karrier' && !g.karrierTier) g.karrierTier = 'fiok';
        if(!g.start && S.gyors) g.start = ezMa();
        if(!g.stat) g.stat = g.start && g.start <= ezMa() ? 'fut' : 'nincs';
        S.mentve = true;
        if(g.due) g.ev = g.due.slice(0, 4);
        let id = '';
        try { id = await window.clStoaLetrehoz({ ...g, name: g.name.trim() }); } catch(err){ stRToast('A cél nem jött létre', err.message || String(err)); return; }
        stRZar(); if(prvLap('privma')) renderPrivMa();
        stRToast('Cél létrehozva', [g.name.trim(), g.due ? pzNapCim(g.due) : ''].filter(Boolean).join(' · '), () => window.clStoaTorol(id));
        return;
    }
    if(S.tip === 'jegyzet'){
        const t = (S.txt || '').trim(); if(!t) return document.getElementById('stRJg')?.focus();
        stRDiktStop();
        try { localStorage.setItem('sf_st_jg_mappa', S.mappa); } catch(_){}
        const sorok = t.split('\n'), cim = sorok[0].slice(0, 80), torzs = sorok.length > 1 ? sorok.slice(1).join('\n').trim() : (sorok[0].length > 80 ? t : '');
        let id = '', fel = null;
        try { id = await window.sfJegyzetUj({ title: cim, body: torzs, tags: S.mappa ? [S.mappa] : [] }); } catch(err){ alert('Nem sikerült menteni a jegyzetet: ' + (err.message || err)); return; }
        if(S.emlek){ try { const [dd, tt] = S.emlek.split('T'); const u = await tdMentUjak([{ n: cim, d: dd, ido: (tt || '').slice(0, 5), l: 'Személyes', eml: true }]); document.getElementById('stRToast')?.remove(); fel = { tdId: u[0].id }; } catch(_){} }
        stRZar();
        stRToast('Jegyzet mentve', S.mappa + (fel ? ' · emlékeztető' : ''), async () => { await window.sfJegyzetTorol(id); if(fel && fel.tdId){ const d = await prvBetolt('teendok'); d.lista = d.lista.filter(y => y.id !== fel.tdId); prvMent('teendok'); } });
        return;
    }
    if(S.tip === 'link'){
        const u = ((document.getElementById('stRLink') || {}).value || '').trim(); if(!u) return document.getElementById('stRLink')?.focus();
        const x = await mtUj({ ...mtBontas(u), t: S.cimke ? [S.cimke] : [] }, true); stRZar(); stRUtan();
        stRToast('Link mentve a Jegyzetekbe', S.cimke || 'Később', async () => { const d = await prvBetolt('mentesek'); d.lista = (d.lista || []).filter(y => y !== x); prvMent('mentesek'); if(x && x.jg && window.sfJegyzetTorol) await window.sfJegyzetTorol(x.jg).catch(() => {}); stRUtan(); });
        return;
    }
    if(S.tip === 'esemeny'){
        const d = S.em; if(!Array.isArray(d.esem)) d.esem = [];
        const dd = ezD(S.d), uj = { id: prvUjId(), n: S.n || 'Esemény', t: 'prog', h: dd.getMonth() + 1, nap: dd.getDate(), ...(S.ism ? {} : { ev: dd.getFullYear() }), ism: !!S.ism, ...(S.ido ? { ido: S.ido } : {}), elore: S.elore, megj: S.megj || '' };
        d.esem.push(uj); prvMent('emberek'); stRZar(); stRUtan();
        stRToast('Esemény mentve', `${pzNapCim(S.d)}${S.ido ? ' ' + S.ido : ''}`, async () => { d.esem = d.esem.filter(x => x.id !== uj.id); prvMent('emberek'); stRUtan(); });
    }
}
// link → olvasható név (a webshop oldalát a böngésző nem töltheti le, így a link útvonalából)
const stRDomain = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch(_){ return ''; } };
function stRLinkNev(u){
    try { const x = new URL(u), r = x.pathname.split('/').map(decodeURIComponent).filter(y => /[a-záéíóöőúüű]{3,}/i.test(y) && !/^(p|product|termek|termekek|hu|item|dp|shop)$/i.test(y));
        const sz = (r.sort((a, b) => b.length - a.length)[0] || '').replace(/\.[a-z]{2,5}$/i, '').replace(/[-_+]+/g, ' ').replace(/\b[a-z0-9]*\d[a-z0-9]*\b/gi, '').replace(/\s+/g, ' ').trim();
        const n = sz.split(' ').slice(0, 5).join(' '); return n ? n[0].toUpperCase() + n.slice(1) : stRDomain(u); } catch(_){ return ''; }
}
// jegyzetmappák (címkék) a privát jegyzetekből, a leggyakoribb elöl
async function stRJgMappak(){
    let l = []; try { l = window.sfJegyzetLista ? (await window.sfJegyzetLista()).filter(n => n.ter === 'priv') : []; } catch(_){}
    const db = new Map(); for(const n of l) for(const t of n.tags || []) db.set(t, (db.get(t) || 0) + 1);
    const m = [...db.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]).filter(x => x !== 'olvasás');
    for(const a of ['Ötletek', 'Munka', 'Bevásárlás', 'Személyes']) if(!m.includes(a)) m.push(a);
    return m;
}
// diktálás (Web Speech API) – ahol a böngésző támogatja
const stRSR = () => window.SpeechRecognition || window.webkitSpeechRecognition || null;
let stRDiktR = null;
function stRDiktStop(){ try { stRDiktR && stRDiktR.stop(); } catch(_){} stRDiktR = null; if(stR) stR.dikt = false; }
function stRDiktInd(kesz, kozben, hiba){
    const SR = stRSR(); if(!SR){ hiba && hiba('nincs'); return null; }
    stRDiktStop();
    const r = new SR(); r.lang = 'hu-HU'; r.continuous = true; r.interimResults = true; let vegleges = '', fut = true;
    r.onresult = ev => { let koz = ''; for(let i = ev.resultIndex; i < ev.results.length; i++){ const x = ev.results[i]; if(x.isFinal) vegleges += (vegleges ? ' ' : '') + x[0].transcript.trim(); else koz += x[0].transcript; } kozben && kozben(vegleges, koz.trim()); };
    r.onerror = ev => { if(ev.error === 'no-speech' || ev.error === 'aborted') return; fut = false; hiba && hiba(ev.error); };
    r.onend = () => { if(fut && stRDiktR === r){ try { r.start(); } catch(_){ fut = false; } } else kesz && kesz(vegleges); };
    r._leall = () => { fut = false; try { r.stop(); } catch(_){} };
    try { r.start(); } catch(err){ hiba && hiba('not-allowed'); return null; }
    stRDiktR = r; return r;
}
document.addEventListener('click', e => {
    const ov = document.getElementById('stRog'); if(!ov || !ov.contains(e.target) || !stR) return;
    const S = stR, g = sel => e.target.closest(sel); let b;
    if((b = g('[data-strkszk]'))){ S.kat = b.dataset.strkszk; return stRRajz(); }
    if((b = g('[data-strkszp]'))){ S.prio = b.dataset.strkszp; return stRRajz(); }
    if(g('[data-strkszaf]')){ S.arfigy = !S.arfigy; return stRRajz(); }
    if((b = g('[data-strjgm]'))){ S.mappa = b.dataset.strjgm; return stRRajz(); }
    if(g('[data-strjgmuj]')){ const v = (prompt('Új mappa neve:') || '').trim(); if(v){ S.mappa = v; S.mappak = [v, ...S.mappak]; } return stRRajz(); }
    if(g('[data-strjgdikt]')){
        if(S.dikt){ stRDiktR && stRDiktR._leall(); S.dikt = false; return stRRajz(); }
        const alap = (S.txt || '').trim();
        S.dikt = true; stRRajz();
        stRDiktInd(() => { if(stR === S){ S.dikt = false; stRRajz(); } }, (v, koz) => { if(stR !== S) return; S.txt = [alap, v, koz].filter(Boolean).join(' '); const t = document.getElementById('stRJg'); if(t) t.value = S.txt; },
            err => { S.dikt = false; stRRajz(); stRToast('A diktálás itt nem érhető el', err === 'not-allowed' ? 'Engedélyezd a mikrofont' : 'Használd a billentyűzet mikrofonját'); });
        return; }
});
document.addEventListener('input', e => { if(!stR) return;
    if(e.target.id === 'stRKsz'){ const v = e.target.value.trim(); if(/^https?:\/\//i.test(v)){ stR.link = v; stR.n = stRLinkNev(v); stR.kat = stR.kat || kszTipp(stR.n); stRRajz(); setTimeout(() => document.getElementById('stRKsz')?.focus(), 30); } else { stR.n = e.target.value; if(!stR.katKezi) stR.kat = v ? kszTipp(v) : ''; const ch = document.querySelectorAll('#stRog [data-strkszk]'); ch.forEach(c => c.classList.toggle('on', c.dataset.strkszk === stR.kat)); } }
    if(e.target.id === 'stRKszAr') stR.ar = e.target.value;
    if(e.target.id === 'stRJg') stR.txt = e.target.value;
});
document.addEventListener('change', e => { if(!stR) return;
    if(e.target.id === 'stRKszMik'){ stR.mikorra = e.target.value; stRRajz(); }
    if(e.target.id === 'stRKszAr'){ stRRajz(); }
    if(e.target.id === 'stRJgEml'){ stR.emlek = e.target.value; stRRajz(); }
});
document.addEventListener('click', e => { if(stR && e.target.closest('#stRog [data-strkszk]')) stR.katKezi = true; }, true);
document.addEventListener('click', e => {
    const S = stR; if(!S || S.tip !== 'cel' || !e.target.closest('#stRog')) return; const g = S.g; let b;
    if((b = e.target.closest('[data-strcter]'))){ const k = b.dataset.strcter; if(!S.terKezi){ S.terKezi = true; g.ter = [k]; return stRRajz(); } g.ter = g.ter.includes(k) ? (g.ter.length > 1 ? g.ter.filter(x => x !== k) : g.ter) : [...g.ter, k]; return stRRajz(); }
    if((b = e.target.closest('[data-strctip]'))){ g.tip = b.dataset.strctip; return stRRajz(); }
    if((b = e.target.closest('[data-strchor]'))){ g.hor = b.dataset.strchor; return stRRajz(); }
    if((b = e.target.closest('[data-strcneh]'))){ g.neh = +b.dataset.strcneh; return stRRajz(); }
    if((b = e.target.closest('[data-strchat]'))){ const [k, d] = b.dataset.strchat.split('|'); S.hat = k; g.due = d; return stRRajz(); }
    if((b = e.target.closest('[data-strcst]'))){ g.start = b.dataset.strcst === 'ma' ? ezMa() : ''; return stRRajz(); }
    if((b = e.target.closest('[data-strcsrc]'))){ g.src = b.dataset.strcsrc; return stRRajz(); }
    if((b = e.target.closest('[data-strcstat]'))){ g.stat = b.dataset.strcstat; return stRRajz(); }
    if((b = e.target.closest('[data-strckar]'))){ g.karrierTier = b.dataset.strckar; return stRRajz(); }
    if((b = e.target.closest('[data-strckap]'))){ const id = b.dataset.strckap; g.kapcs = g.kapcs.includes(id) ? g.kapcs.filter(x => x !== id) : [...g.kapcs, id]; return stRRajz(); }
    if(e.target.closest('[data-strckeptor]')){ if(g.kep) window.clStoaKepTorol(g.kep); g.kep = ''; S.kepUrl = ''; return stRRajz(); }
    if(e.target.closest('[data-stract="celreszl"]')){ S.gyors = false; S.lep = 1; return stRRajz(); }
});
document.addEventListener('input', e => { const S = stR; if(!S || S.tip !== 'cel') return; const g = S.g, id = e.target.id;
    if(id === 'stRCelN'){ g.name = e.target.value; const t = document.querySelector('#stRog [data-stract="tov"]'); if(t) t.disabled = !g.name.trim(); }
    if(id === 'stRCelTo'){ g.to = e.target.value; const t = document.querySelector('#stRog [data-stract="tov"]'); if(t) t.disabled = !g.to.trim(); }
    if(id === 'stRCelFrom') g.from = e.target.value; if(id === 'stRCelUnit') g.unit = e.target.value; if(id === 'stRCelMiert') g.leiras = e.target.value; });
document.addEventListener('change', e => { const S = stR; if(!S || S.tip !== 'cel') return;
    if(e.target.id === 'stRCelDue' && e.target.value){ S.hat = 'datum'; S.g.due = e.target.value; stRRajz(); }
    if(e.target.id === 'stRCelSt'){ S.g.start = e.target.value; stRRajz(); }
    if(e.target.id === 'stRCelKep'){ const f = e.target.files && e.target.files[0]; if(!f) return; S.kepFel = true; stRRajz();
        window.clStoaKepFel(f).then(({ kid, url }) => { if(stR !== S){ window.clStoaKepTorol(kid); return; } if(S.g.kep) window.clStoaKepTorol(S.g.kep); S.g.kep = kid; S.kepUrl = url; S.kepFel = false; stRRajz(); })
            .catch(err => { S.kepFel = false; stRRajz(); stRToast('A kép feltöltése nem sikerült', err.message || String(err)); }); } });

// ===== Feladatok (Stoa) – hanggal először =====
// privat/{uid}_teendok: { lista: [{ id, n, d ('YYYY-MM-DD' | ''), ido ('HH:MM' | ''), l (lista), ism (null | { t:'napi'|'heti'|'havi', n }), eml, hang, kesz (ISO | ''), kl: [kész napok ismétlődőnél], letr }] }
const TD_LISTAK = ['Otthon', 'Munka', 'Bevásárlás', 'Személyes'];
// listák színe (d.szin: { lista: '#hex' }); ami nincs megadva, a palettából kap egyet a neve alapján
const TD_SZIN_ALAP = { Otthon: '#2f74ea', Munka: '#5f6b78', Bevásárlás: '#c4123a', Személyes: '#9b59d0', Finovate: '#5f6b78', OTP: '#a08a63' };
const TD_PALETTA = ['#2f74ea', '#a08a63', '#5f6b78', '#c4123a', '#2e9e6b', '#9b59d0', '#d6417c', '#e0a030'];
const tdSzin = l => { const d = PRV.teendok; const s = (d && d.szin && d.szin[l]) || TD_SZIN_ALAP[l]; if(s) return s; let h = 0; for(const c of String(l || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TD_PALETTA[h % TD_PALETTA.length]; };
let tdSzuro = '', tdKeszNyit = false, tdUjak = new Set();
const tdD = () => (PRV.teendok && Array.isArray(PRV.teendok.lista)) ? PRV.teendok : null;
const tdMa = () => ezMa();
function tdFejSzov(){ const d = tdD(); if(!d) return ''; const ma = tdMa();
    const hatra = d.lista.filter(x => !x.kesz && x.d && x.d <= ma).length, kesz = d.lista.filter(x => (x.kesz || '').slice(0, 10) === ma || (x.kl || []).includes(ma)).length;
    return `Ma ${hatra} hátra · ${kesz} kész`; }
const TD_NAP = ['vasárnap', 'hétfő', 'kedd', 'szerda', 'csütörtök', 'péntek', 'szombat'];
const TD_HO = ['jan', 'feb', 'már', 'ápr', 'máj', 'jún', 'júl', 'aug', 'sze', 'okt', 'nov', 'dec'];
function tdNapSzo(d){ if(!d) return ''; const ma = tdMa(); if(d === ma) return 'Ma'; if(d === ezPlusz(ma, 1)) return 'Holnap'; if(d === ezPlusz(ma, -1)) return 'Tegnap';
    const x = ezD(d), k = Math.round((x - ezD(ma)) / 864e5); if(k > 1 && k < 7) return TD_NAP[x.getDay()].replace(/^./, c => c.toUpperCase());
    if(k >= 7 && k < 14 && x.getDay() === 1) return 'Jövő hét'; return `${EZ_HO_R[x.getMonth()].replace(/^./, c => c.toUpperCase())} ${x.getDate()}`; }
const tdIsmSzo = i => !i ? '' : i.t === 'napi' ? 'naponta' : i.t === 'heti' ? 'hetente' : `havonta`;
// a következő előfordulás egy ismétlődő feladatnál
function tdKov(x){ const i = x.ism, d = x.d || tdMa(); if(!i) return '';
    if(i.t === 'napi') return ezPlusz(d, 1); if(i.t === 'heti') return ezPlusz(d, 7);
    const y = ezD(d); const n = i.n || y.getDate(); const k = new Date(y.getFullYear(), y.getMonth() + 1, 1); const h = new Date(k.getFullYear(), k.getMonth() + 1, 0).getDate();
    k.setDate(Math.min(n, h)); return `${k.getFullYear()}-${String(k.getMonth() + 1).padStart(2, '0')}-${String(k.getDate()).padStart(2, '0')}`; }

// --- mondat → feladatok (időpont, lista, ismétlődés kiolvasása) ---
const TD_RE = {
    ism: /\b(minden\s+(?:hónap(?:ban)?|hó)\s+(\d{1,2})[\.\-]?\s*(?:-?(?:én|án|jén|ján|ei|ai))?|havonta(?:\s+(\d{1,2})[\.\-]?\s*(?:-?(?:én|án|jén|ján))?)?|minden\s+héten|hetente|minden\s+(hétfő|kedd|szerda|csütörtök|péntek|szombat|vasárnap)n?|minden\s+nap|naponta|mindennap)\b/i,
    ido: /\b(?:(reggel|délelőtt|délben|délután|este)\s*)?(\d{1,2})(?:[:.](\d{2}))?\s*(?:-?kor|-?ra|-?re|\s*órakor|\s*óra(?:kor)?)\b|\b(délben)\b/i,
    nap: /\b(ma|holnapután|holnap|jövő\s+héten?|(?:jövő\s+)?(?:hétfő|kedd|szerda|csütörtök|péntek|szombat|vasárnap)(?:n|i|re)?|(jan|feb|márc?|ápr|máj|jún|júl|aug|szept?|okt|nov|dec)\w*\.?\s+(\d{1,2})[\.\-]?\s*(?:-?(?:én|án|jén|ján|ig|re|ra))?|(\d{1,2})[\.\-]?\s*-?(?:én|án|jén|ján))\b/i,
    lista: /\b(bevásárlás(?:ra|hoz|ba)?|bevásárló\s*listára|munká(?:hoz|ba|ban|ra)|munka(?:helyen)?|otthon(?:ra)?|itthon|személyes)\b/i
};
const TD_IGE = /^(?:fel|meg|be|ki|el|le|át|vissza|oda|össze)?(?:hív|vegy|ve(?:nn|gy)|vásárol|fizes|fizet|intéz|vigy|vidd|vigyem|hozz|hozd|küld|írj|írd|néz|foglal|mos|takarít|men|adj|add|rendel|cserél|szól|beszél|keres|nyiss|zár|pakol|tölts|töltsd|kapcsol|ellenőriz|válts|váltsd|igényel|újít|hosszabbít|szerezz|főzz|vágj|javíts|rak|tegy|tedd|vedd|készíts)/i;
function tdBont(szoveg){
    const mondatok = String(szoveg || '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?;])\s+/);
    const darab = [];
    for(const m of mondatok){
        const r = m.split(/\s*,\s*|\s+(?=(?:és|aztán|majd|meg)\s)/i);
        let akt = '';
        for(let f of r){ f = f.trim(); if(!f) continue;
            const tiszta = f.replace(/^(?:és|aztán|majd|meg|ja,?)\s+/i, '');
            const ige = TD_IGE.test(tiszta) || /^(?:ne felejtsem|emlékeztess)/i.test(tiszta), sajatIdo = TD_RE.nap.test(tiszta) || TD_RE.ido.test(tiszta) || TD_RE.ism.test(tiszta);
            const felsorol = akt && /^(?:vegyek|vegyünk|venni|vennem)\b/i.test(akt) && !ige && !sajatIdo;
            const kotoszo = /^(?:és|meg)\s/i.test(f);
            if(akt && (ige || (!felsorol && !kotoszo))){ darab.push(akt); akt = tiszta; }
            else akt = akt ? akt + (kotoszo ? ' ' : ', ') + f : tiszta;
        }
        if(akt) darab.push(akt);
    }
    return darab.map(tdErtelmez).filter(x => x.n);
}
function tdErtelmez(f){
    const ma = tdMa(); let t = ' ' + f.replace(/[.!?;]+$/, '') + ' ', d = '', ido = '', ism = null, l = '';
    const vag = re => { const m = t.match(re); if(m) t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length); return m; };
    let m = vag(TD_RE.ism);
    if(m){ const s = m[0].toLowerCase();
        if(/nap/.test(s) && !/hónap|hó /.test(s)) ism = { t: 'napi' };
        else if(/hét|hetente|hétfő|kedd|szerda|csütörtök|péntek|szombat|vasárnap/.test(s)){ ism = { t: 'heti' }; const nn = TD_NAP.findIndex(n => s.includes(n)); if(nn >= 0){ let k = 0; while(ezD(ezPlusz(ma, k)).getDay() !== nn) k++; d = ezPlusz(ma, k); } }
        else { const n = +(m[2] || m[3] || 0) || 0; ism = { t: 'havi', ...(n ? { n } : {}) }; if(n){ const y = ezD(ma); let c = new Date(y.getFullYear(), y.getMonth(), n); if(c < y) c = new Date(y.getFullYear(), y.getMonth() + 1, n); d = `${c.getFullYear()}-${String(c.getMonth() + 1).padStart(2, '0')}-${String(c.getDate()).padStart(2, '0')}`; } } }
    m = vag(TD_RE.ido);
    if(m){ if(m[4] || /délben/i.test(m[1] || '')) ido = m[2] ? `${String(+m[2]).padStart(2, '0')}:${m[3] || '00'}` : '12:00';
        else { let h = +m[2]; if(/délután|este/i.test(m[1] || '') && h < 12) h += 12; ido = `${String(h).padStart(2, '0')}:${m[3] || '00'}`; } }
    m = vag(TD_RE.nap);
    if(m && !d){ const s = m[0].toLowerCase().trim();
        if(/^ma\b/.test(s)) d = ma; else if(/holnapután/.test(s)) d = ezPlusz(ma, 2); else if(/holnap/.test(s)) d = ezPlusz(ma, 1);
        else if(/jövő\s+hét(en)?$/.test(s)){ let k = 1; while(ezD(ezPlusz(ma, k)).getDay() !== 1) k++; d = ezPlusz(ma, k); }
        else if(m[2]){ const ho = ['jan', 'feb', 'már', 'ápr', 'máj', 'jún', 'júl', 'aug', 'sze', 'okt', 'nov', 'dec'].findIndex(h => m[2].toLowerCase().startsWith(h)); const y = ezD(ma); let c = new Date(y.getFullYear(), ho, +m[3]); if(c < y) c.setFullYear(c.getFullYear() + 1); d = `${c.getFullYear()}-${String(c.getMonth() + 1).padStart(2, '0')}-${String(c.getDate()).padStart(2, '0')}`; }
        else if(m[4]){ const y = ezD(ma); let c = new Date(y.getFullYear(), y.getMonth(), +m[4]); if(c < y) c = new Date(y.getFullYear(), y.getMonth() + 1, +m[4]); d = `${c.getFullYear()}-${String(c.getMonth() + 1).padStart(2, '0')}-${String(c.getDate()).padStart(2, '0')}`; }
        else { const nn = TD_NAP.findIndex(n => s.includes(n)); if(nn >= 0){ let k = 1; while(ezD(ezPlusz(ma, k)).getDay() !== nn) k++; if(/jövő/.test(s) && k < 7) k += 7; d = ezPlusz(ma, k); } } }
    else if(m && d){ /* az ismétlődés már adott napot */ }
    m = vag(TD_RE.lista);
    if(m){ const s = m[0].toLowerCase(); l = /bevásárl/.test(s) ? 'Bevásárlás' : /munk/.test(s) ? 'Munka' : /személyes/.test(s) ? 'Személyes' : 'Otthon'; }
    t = t.replace(/\s+(?:a|az)\s+(?=\s|$)/g, ' ').replace(/\s{2,}/g, ' ').trim().replace(/^(?:és|aztán|majd|meg|hogy)\s+/i, '').replace(/[,\s]+$/, '');
    const bev = /^(?:vegyek|vegyünk|vennem kell|venni kell|vásároljak)\s+/i;
    if(bev.test(t) || (!l && /\b(tej|tojás|kenyér|vaj|sajt|kávé|zöldség|gyümölcs|banán|alma)\w*/i.test(t))){
        const tet = t.replace(bev, '').replace(/^még\s+/i, '').split(/\s*,\s*|\s+(?:meg|és)\s+/).map(x => x.trim()).filter(Boolean)
            .map(w => w.split(' ').map(s => /[aeoö]t$/i.test(s) && s.length > 4 ? s.slice(0, -2) : /([áéóőúűaeiou]|[szlrnj])t$/i.test(s) && s.length > 3 ? s.slice(0, -1) : s).join(' '));
        t = tet.join(', '); l = l || 'Bevásárlás'; if(!d) d = ma;
    }
    if(!l) l = /\b(jelentés|meeting|megbeszél|ügyfél|prezent|email|e-mail|projekt|iroda|kolléga|főnök|határidő|riport|számlá?z)/i.test(t) ? 'Munka' : /\b(anya|apa|szülinap|születésnap|barát|ajándék)/i.test(t) ? 'Személyes' : 'Otthon';
    if(ido && !d) d = ma;
    const n = t ? t[0].toUpperCase() + t.slice(1) : '';
    return { n, d, ido, l, ism, eml: !!ido };
}
// élő színezés diktálás közben: időpont kék, lista korall, ismétlődés zöld
function tdSzinez(sz){
    let h = esc(sz);
    const jel = (re, cls) => { h = h.replace(new RegExp(re.source, 'gi'), x => `<mark class="${cls}">${x}</mark>`); };
    jel(TD_RE.ism, 'z'); jel(/\b(?:(?:reggel|délelőtt|délután|este)\s*)?\d{1,2}(?:[:.]\d{2})?\s*(?:-?kor|-?ra|-?re|\s*órakor)\b|\bdélben\b/i, 'k'); jel(/\b(ma|holnapután|holnap|jövő\s+héten?|(?:hétfő|kedd|szerda|csütörtök|péntek|szombat|vasárnap)n)\b/i, 'k'); jel(TD_RE.lista, 'c');
    return h;
}

// --- egyszeri import: a korábbi emlékeztetők (Finovate, OTP, Otthon) – csak a tulajdonos fiókjában (az e-mail lenyomata alapján) ---
const TD_IMP_H = '460bcd38d5981f5c0205030f9934da9f79d49d85611bf9e032c99eae8040f2e6';
const TD_IMP_1 = [
    ['Finovate', 'Felvenni a kapcsolatot a konzul hogy jövőre náluk szeretnék lenni', '2026-12-01'],
    ['Finovate', 'Kitölteni az IDBC óra számokat', '2026-11-25', '', 'havi', 2, '', 1],
    ['Finovate', 'Havi Adó Befizetése 🏦', '2026-12-10', '', 'havi', 3],
    ['Finovate', 'Számla kiállítás - IDBC-nek 😎💶', '2026-12-06', '', 'havi', 3],
    ['Finovate', 'Útnyilvántartás elkészítése 🚘', '2026-11-28', '', 'havi', 2, '600 - 800K'],
    ['Finovate', 'Könyvelő Fizetéste', '2026-12-08', '', 'havi', 2],
    ['Finovate', 'Áfa Utalás 🌪️', '2026-11-20', '', 'havi', 3],
    ['Finovate', 'KFT regisztrációk', ''],
    ['OTP', 'Timesheet kitöltése az adott honapra - Jelenléti', '2026-11-28', '', 'havi', 3],
    ['OTP', 'Timesheet kitöltése - OTP 🫡🧭', '2026-11-06', '14:30', 'heti', 3],
    ['OTP', 'Naptár Egyeztetés 📅♋️', '2026-11-13', '14:30', 'heti', 2, 'Megnézni hogy a héten az OTP-s dolgok hogy lesznek'],
    ['OTP', 'Home Office - Kivétel', '2026-11-20', '14:30', 'heti', 2],
    ['Otthon', 'Vitamin 💊🚰', '2026-11-15', '', 'napi', 2],
    ['Otthon', 'Sport Tervezés a hónapra 🏋️', '2026-12-03', '', 'havi', 2],
    ['Otthon', 'Kutya Biztosítás', '', '', '', 2],
    ['Otthon', 'Laptop File-ok rendberakása', ''],
    ['Otthon', 'Költségvetés Tervezése / Lezárása', '2026-12-01', '', 'havi']];
async function tdImport(d){
    if((d.imp || []).includes('emlek1') || (typeof prvNemFriss === 'function' && prvNemFriss('teendok'))) return false;
    const em = String((window.sfCurrentUser || {}).email || '').trim().toLowerCase(); if(!em || !(window.crypto && crypto.subtle)) return false;
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(em)))].map(b => b.toString(16).padStart(2, '0')).join('');
    if(h !== TD_IMP_H || (d.imp || []).includes('emlek1')) return false;
    const most = new Date().toISOString(), van = new Set(d.lista.map(x => (x.l + '|' + x.n).toLowerCase()));
    TD_IMP_1.forEach(([l, n, dd, ido, ism, pr, megj, zas], i) => { if(van.has((l + '|' + n).toLowerCase())) return;
        d.lista.push({ id: 'imp' + i + prvUjId(), n, d: dd || '', ido: ido || '', l, ism: ism ? { t: ism, ...(ism === 'havi' && dd ? { n: +dd.slice(8) } : {}) } : null, eml: !!ido, hang: false, kesz: '', letr: most, ...(pr ? { p: pr } : {}), ...(megj ? { megj } : {}), ...(zas ? { zas: true } : {}) }); });
    d.imp = [...(d.imp || []), 'emlek1']; d.szin = { Finovate: '#5f6b78', OTP: '#a08a63', Otthon: '#2f74ea', ...(d.szin || {}) }; prvMent('teendok');
    return true;
}

// ===== Magán feladatok a Google Tasksban =====
// Az átköltöztetés után (d.gt.kesz) a feladatok a Google Tasks „magán” listáin élnek – így a
// Sikerfüzet naptárában is megjelennek, és a Google Tasks appban is látszanak. A privát oldal
// kódja továbbra is a megszokott d.lista tömbbel dolgozik: ezt a Google-ből építjük (tdGtKapu,
// a prvBetolt hívja), a módosításokat pedig a prvMent → tdGtMent írja vissza (tdGtSzinkron).
// Ami nem fér a Google Tasksba (óra, prioritás, ismétlődés, emlékeztető, zászló), az a Sikerfüzet
// közös feladat-mellékadatai (task_meta) közé kerül. A Firestore-ban a költözés előtti lista
// változatlanul megmarad tartaléknak (d.lista; memóriában d._tartalek).
const TD_GT_PR = { 3: 'Magas', 2: 'Közepes', 1: 'Alacsony' };
const tdGtP = s => ({ Magas: 3, 'Közepes': 2, Alacsony: 1 })[s] || 0;
const tdIsmRep = i => !i ? '' : i.t === 'napi' ? 'nap' : i.t === 'heti' ? 'het' : 'honap';
function tdRepIsm(rep, d){ const r = String(rep || ''); if(!r) return null;
    const f = r.startsWith('egyedi:') ? r.split(':')[1] : r;
    if(f === 'nap' || f === 'munkanap') return { t: 'napi' };
    if(f === 'het' || f === 'ket_het') return { t: 'heti' };
    if(f === 'honap') return { t: 'havi', ...(d ? { n: +d.slice(8, 10) } : {}) };
    return null; }
const tdGtB = () => window.sfGtMagan || null;
const tdGtMod = d => !!(d && d.gt && d.gt.kesz);
let tdGtD = null, tdGtPill = new Map(), tdGtSor = Promise.resolve(), tdGtPiszkos = false, tdGtFut = 0, tdGtEpitve = false, tdGtLetolt = 0, tdGtProba = 0, tdGtFrissFut = false, tdGtHiba = '';
// Google-feladat + mellékadat → a privát oldal megszokott eleme
function tdGtElem(t, m, l){
    const d = t.due ? String(t.due).slice(0, 10) : '';
    const repIsm = tdRepIsm(m.rep, d);
    const ism = repIsm ? (m.ism && m.ism.t === repIsm.t ? m.ism : repIsm) : null;
    const x = { id: t.id, n: t.title || '', d, ido: m.hm || '', l, ism, eml: !!m.eml, hang: !!m.hang,
        kesz: t.status === 'completed' ? (m.kz || t.completed || t.updated || new Date().toISOString()) : '', letr: m.letr || t.updated || '' };
    if(Array.isArray(m.kl) && m.kl.length) x.kl = m.kl.slice();
    const p = tdGtP(m.p); if(p) x.p = p;
    if(m.zas) x.zas = true;
    if(m.at) x.at = m.at;
    if(t.notes) x.megj = t.notes;
    return x; }
// az összevetéshez: csak a mentendő mezők, egységes alakban
const tdGtNorm = x => ({ n: x.n || '', d: x.d || '', ido: x.ido || '', l: x.l || '', ism: x.ism ? JSON.stringify(x.ism) : '', eml: !!x.eml, hang: !!x.hang,
    k: !!x.kesz, kl: (x.kl || []).join(','), p: x.p || 0, zas: !!x.zas, megj: x.megj || '', at: x.at || 0 });
const tdGtBody = x => ({ title: x.n || '', ...(x.d ? { due: x.d + 'T00:00:00.000Z' } : {}), ...(x.megj ? { notes: x.megj } : {}), ...(x.kesz ? { status: 'completed' } : {}) });
const tdGtMeta = x => ({ hm: x.ido || '', p: TD_GT_PR[x.p] || '', rep: tdIsmRep(x.ism), ism: x.ism || null, eml: !!x.eml, hang: !!x.hang, zas: !!x.zas,
    kl: x.kl || [], letr: x.letr || new Date().toISOString(), kz: x.kesz || '', at: x.at || 0 });
const tdGtHibaSzov = e => { const s = String((e && e.message) || e || ''); return (e && e.status === 401) || /hozzáférés/i.test(s) ? 'Nincs Google-kapcsolat' : (s || 'ismeretlen hiba'); };
function tdGtUjrarajz(){
    if(prvLap('teendok')) renderTeendok();
    if(prvLap('privma') && typeof renderPrivMa === 'function') renderPrivMa();
    window.tdBadge && window.tdBadge(); }
// A lista újraépítése a Google-adatból – HELYBEN: a tömb és a megmaradó elemek objektuma ugyanaz
// marad, így a nyitott szerkesztőlap vagy egy „Visszavonás” továbbra is a jó elemre mutat.
function tdGtEpit(d){
    const B = tdGtB(); if(!B) return false;
    const lc = new Map(B.listak().map(l => [l.id, l.title]));
    const elotte = JSON.stringify(d.lista);
    const regi = new Map(d.lista.map(x => [x.id, x]));
    const ki = B.feladatok().filter(t => lc.has(t.listId)).map(t => { const x = tdGtElem(t, B.meta(t.id), lc.get(t.listId) || ''), o = regi.get(x.id);
        if(!o) return x; Object.keys(o).forEach(k => delete o[k]); return Object.assign(o, x); });
    d.lista.splice(0, d.lista.length, ...ki);
    tdGtPill = new Map(d.lista.map(x => [x.id, tdGtNorm(x)])); tdGtEpitve = true;
    return elotte !== JSON.stringify(d.lista); }
// prvBetolt('teendok') után fut (10-edzes.js): Google-módban a listát a Google-ből adja
window.tdGtKapu = async function(d){
    if(!tdGtMod(d)) return d;
    // a tartalék (költözés előtti) lista sosem látszik: helyette azonnal a legutóbb épített Google-lista
    if(!d._gtKesz){ d._tartalek = d.lista; d.lista = tdGtD && tdGtD !== d ? tdGtD.lista : []; d._gtKesz = true; }
    tdGtD = d;
    // a Google-híd a modul.js-ben van, ami később töltődik be – addig várunk rá
    for(let i = 0; i < 50 && !tdGtB(); i++) await new Promise(r => setTimeout(r, 100));
    if(!tdGtB()) return d;
    if(tdGtPiszkos || tdGtFut) return d;   // épp írunk a Google-be – a helyi lista a friss
    const B = tdGtB();
    if(!tdGtEpitve){
        if(Date.now() - tdGtProba < 15000) return d;
        tdGtProba = Date.now();
        try { await B.betolt(false, false); tdGtLetolt = Date.now(); tdGtHiba = ''; if(!tdGtPiszkos && !tdGtFut) tdGtEpit(d); }
        catch(e){ tdGtHiba = tdGtHibaSzov(e); }
        return d;
    }
    // a naptárban vagy a Google Tasks appban történt változások: helyből azonnal, a Google-ből percenként
    tdGtEpit(d);
    if(Date.now() - tdGtLetolt > 60000 && !tdGtFrissFut){ tdGtFrissFut = true;
        B.betolt(true, false).then(() => { tdGtLetolt = Date.now(); tdGtHiba = ''; if(tdGtPiszkos || tdGtFut || PRV.teendok !== d) return; if(tdGtEpit(d)) tdGtUjrarajz(); })
            .catch(e => { tdGtHiba = tdGtHibaSzov(e); }).finally(() => { tdGtFrissFut = false; }); }
    return d; };
// prvMent('teendok') hívja Google-módban: a változásokat sorban, összevonva írjuk ki
window.tdGtMent = function(d){
    tdGtPiszkos = true;
    tdGtSor = tdGtSor.then(() => tdGtSzinkron(d)).catch(e => {
        console.warn('Google Tasks mentés:', e); tdGtPiszkos = false; tdGtHiba = tdGtHibaSzov(e);
        stRToast('Nem sikerült menteni a Google Tasksba', tdGtHiba + ' – a lista a Google-ben lévő állapotra frissül.');
        tdGtLetolt = 0; tdGtB() && tdGtB().betolt(true, false).then(() => { if(tdGtEpit(d)) tdGtUjrarajz(); }).catch(() => {});
    }); };
async function tdGtListaId(nev){
    const B = tdGtB(); nev = nev || 'Otthon';
    const l = B.listak().find(x => x.title === nev); if(l) return l.id;
    return (await B.ujLista(nev)).id; }
function tdGtIdCsere(regi, uj){
    if(tdNyitId === regi) tdNyitId = uj;
    if(tdUjak.has(regi)){ tdUjak.delete(regi); tdUjak.add(uj); } }
async function tdGtSzinkron(d){
    if(!tdGtPiszkos) return;
    tdGtPiszkos = false; tdGtFut++;
    const B = tdGtB(); let idValt = false;
    try {
        const tart = new Set((d._tartalek || []).map(x => x.id)), most = new Set();
        for(const x of d.lista.slice()){
            const regi = tdGtPill.get(x.id), uj = tdGtNorm(x);
            if(!regi){
                if(tart.has(x.id)){ most.add(x.id); continue; }   // a tartalékból ide tévedt elem – nem új feladat
                const t = await B.uj(await tdGtListaId(x.l), tdGtBody(x));
                await B.metaSet(t.id, tdGtMeta(x));
                tdGtIdCsere(x.id, t.id); x.id = t.id; idValt = true;
                tdGtPill.set(t.id, tdGtNorm(x)); most.add(t.id); continue;
            }
            most.add(x.id);
            if(JSON.stringify(regi) === JSON.stringify(uj)) continue;
            let t = B.task(x.id); if(!t){ tdGtPill.delete(x.id); continue; }   // közben máshol törölték
            if(regi.l !== uj.l){ const regiId = x.id; t = await B.athelyez(t, await tdGtListaId(x.l)); tdGtPill.delete(regiId); tdGtIdCsere(regiId, t.id); x.id = t.id; idValt = true; most.add(t.id); }
            const body = {};
            if(regi.n !== uj.n) body.title = x.n || '';
            if(regi.d !== uj.d) body.due = x.d ? x.d + 'T00:00:00.000Z' : null;
            if(regi.megj !== uj.megj) body.notes = x.megj || '';
            if(regi.k !== uj.k) Object.assign(body, uj.k ? { status: 'completed' } : { status: 'needsAction', completed: null });
            if(Object.keys(body).length) await B.modosit(t, body);
            const mp = {};
            if(regi.ido !== uj.ido) mp.hm = x.ido || '';
            if(regi.p !== uj.p) mp.p = TD_GT_PR[x.p] || '';
            if(regi.ism !== uj.ism){ mp.rep = tdIsmRep(x.ism); mp.ism = x.ism || null; }
            ['eml', 'hang', 'zas'].forEach(k => { if(regi[k] !== uj[k]) mp[k] = !!x[k]; });
            if(regi.kl !== uj.kl) mp.kl = x.kl || [];
            if(regi.k !== uj.k) mp.kz = x.kesz || '';
            if(Object.keys(mp).length) await B.metaSet(t.id, mp);
            tdGtPill.set(t.id, uj);
        }
        // törlés: ami eddig megvolt, de már nincs a listában. Ha egyszerre gyanúsan sok tűnne el
        // (pl. egy hibás újratöltés miatt), inkább nem törlünk semmit, és a Google-ből frissítünk.
        const torl = [...tdGtPill.keys()].filter(id => !most.has(id));
        if(torl.length > 5 && torl.length > tdGtPill.size / 2){ console.warn('Túl sok törlés egyszerre – kihagyva:', torl.length); tdGtLetolt = 0; }
        else for(const id of torl){ const t = B.task(id); if(t) await B.torol(t); tdGtPill.delete(id); }
    } finally { tdGtFut--; }
    if(tdGtPiszkos) return tdGtSzinkron(d);
    if(idValt) tdGtUjrarajz();
}

// --- egyszeri átköltöztetés: a Firestore-ban tárolt lista → Google Tasks (magán listák) ---
// Megszakadás után újraindítható: ami már átment, azt a d.gt.map jegyzi (régi id → Google id).
let tdGtKoltozik = false;
async function tdGtAtkoltoz(){
    const B = tdGtB(); if(!B || tdGtKoltozik) return;
    const d = await prvBetolt('teendok'); if(tdGtMod(d)) return;
    if(prvNemFriss('teendok')){ alert('A feladataid még nem töltődtek le teljesen a szerverről. Próbáld újra pár másodperc múlva.'); return; }
    try { await B.betolt(true, true); }
    catch(e){ alert('Nem sikerült kapcsolódni a Google Tasks-hoz: ' + tdGtHibaSzov(e)); return; }
    const lista = d.lista.filter(x => x && String(x.n || '').trim());
    const nev = x => x.l || 'Otthon';
    const nevek = [...new Set(lista.map(nev))];
    // ha a Google-ben már van ugyanilyen nevű (nem magán) lista, a magán feladatok külön listába kerülnek
    const cel = Object.fromEntries(nevek.map(n => [n, B.listak().some(l => l.title === n) || !B.osszesLista().some(l => l.title === n) ? n : n + ' (magán)']));
    const sorok = nevek.map(n => { const l = lista.filter(x => nev(x) === n);
        return `• ${cel[n]}: ${l.filter(x => !x.kesz).length} nyitott, ${l.filter(x => x.kesz).length} kész` + (cel[n] !== n ? `\n   (a Google-ben már van „${n}” lista, ezért ez külön listába kerül)` : ''); });
    if(!confirm(`Feladatok átköltöztetése a Google Tasksba\n\n${lista.length} feladat kerül át:\n${sorok.join('\n')}\n\nUtána a feladataid a Google Tasksban élnek: a Sikerfüzet naptárában és a Google Tasks appban is látszanak. A mostani lista tartaléknak megmarad.\n\nIndulhat?`)) return;
    tdGtKoltozik = true;
    const ov = document.createElement('div'); ov.className = 'modal-overlay td-gt-ov';
    ov.innerHTML = '<div class="modal td-gt-mod"><div class="modal-body"><b>Átköltöztetés a Google Tasksba…</b><p data-tdgtall>Előkészítés</p><div class="td-gt-sav"><i></i></div><small>Ne zárd be az appot, amíg tart.</small></div></div>';
    document.body.appendChild(ov);
    const all = (sz, pct) => { ov.querySelector('[data-tdgtall]').textContent = sz; if(pct != null) ov.querySelector('.td-gt-sav i').style.width = Math.round(pct) + '%'; };
    d.gt = Object.assign({}, d.gt, { map: Object.assign({}, (d.gt || {}).map) });
    const folytatas = Object.keys(d.gt.map).length > 0;
    let meta = {}, kesz = 0;
    const ment = async () => { const m = meta; meta = {}; if(Object.keys(m).length) await B.metaTobb(m); prvMent('teendok'); };
    try {
        const listaId = {};
        for(const n of nevek){ const c = cel[n];
            const l = B.listak().find(x => x.title === c) || await B.ujLista(c); listaId[n] = l.id;
            if(c !== n){ d.szin = { ...(d.szin || {}) }; if(!d.szin[c]) d.szin[c] = tdSzin(n); } }
        const hatra = lista.filter(x => !d.gt.map[x.id]);
        const foglalt = new Set(Object.values(d.gt.map));
        let i = 0, hiba = null;
        // három szálon; az első hibánál mindegyik megáll (a már elindult kérés még befejeződik)
        const munkas = async () => {
            while(i < hatra.length && !hiba){ const x = hatra[i++], lid = listaId[nev(x)];
                try {
                    // újrakezdéskor: ha a feladat már átment, de a jegyzés elmaradt, nem hozzuk létre még egyszer
                    let t = folytatas ? B.feladatok().find(y => y.listId === lid && !foglalt.has(y.id) && (y.title || '') === x.n && String(y.due || '').slice(0, 10) === (x.d || '')) : null;
                    if(!t) t = await B.uj(lid, tdGtBody(x));
                    foglalt.add(t.id); d.gt.map[x.id] = t.id; meta[t.id] = tdGtMeta(x); kesz++;
                    all(`${kesz} / ${hatra.length} feladat átvive`, kesz / Math.max(1, hatra.length) * 100);
                    if(Object.keys(meta).length >= 10) await ment();
                } catch(e){ hiba = hiba || e; }
            } };
        await Promise.all([munkas(), munkas(), munkas()]);
        if(hiba) throw hiba;
        await ment();
        d.gt.kesz = new Date().toISOString(); prvMent('teendok');
        all('Kész!', 100);
        tdGtEpitve = false; tdGtProba = 0; tdNyitId = '';
        setTimeout(() => { ov.remove(); renderTeendok(); stRToast('Átköltöztetve a Google Tasksba', `${lista.length} feladat – a naptárban is látszanak`); }, 600);
    } catch(e){
        try { await ment(); } catch(_){}
        ov.remove();
        alert('Az átköltöztetés megszakadt: ' + tdGtHibaSzov(e) + `\n\n${kesz} feladat már átment. Nyomd meg újra az „Átköltöztetés” gombot – onnan folytatja, ahol abbamaradt, duplikálás nélkül.`);
    } finally { tdGtKoltozik = false; }
}
// a Feladatok oldal tetején: költözés vagy kapcsolódás
function tdGtSav(d){
    if(typeof ezMasNezet === 'function' && ezMasNezet()) return '';
    if(!tdGtB()) return '';
    if(!tdGtMod(d)) return `<div class="td-gt-sav-b"><span class="td-gt-ik">G</span><div><b>Feladatok a Google Tasksban</b><span>Költöztesd át a feladataidat: a Sikerfüzet naptárában és a Google Tasks appban is látszanak majd.</span></div><button type="button" class="btn primary" data-tdgtkolt>Átköltöztetés</button></div>`;
    if(tdGtHiba && !tdGtEpitve) return `<div class="td-gt-sav-b hiba"><span class="td-gt-ik">!</span><div><b>A Google Tasks nem érhető el</b><span>${esc(tdGtHiba)} – a feladataid a Google Tasksban vannak, kapcsolódj újra.</span></div><button type="button" class="btn primary" data-tdgtkapcs>Kapcsolódás</button></div>`;
    return ''; }
document.addEventListener('click', async e => {
    if(e.target.closest('[data-tdgtkolt]')){ e.preventDefault(); return tdGtAtkoltoz(); }
    const k = e.target.closest('[data-tdgtkapcs]'); if(!k) return;
    e.preventDefault(); k.disabled = true;
    try { await tdGtB().kapcsol(); tdGtHiba = ''; tdGtProba = 0; tdGtEpitve = false; tdGtLetolt = 0; }
    catch(err){ tdGtHiba = tdGtHibaSzov(err); }
    renderTeendok(); });
// --- lista ---
// ===== Feladatok – új elrendezés (ugyanaz, mint a Sikerfüzetben): nézetek + listák · fejléc · Mind / Aktív / Kész · csoportok · részletek =====
let tdUjLap = false, tdSzLap = false;   // telefon: az új feladat sora és a „Nézet és szűrés” lap nyitva
let tdUjListak = new Set(), tdNezet = 'ma', tdTab = 'mind', tdRend = 'datum', tdNyitId = '', tdKer = '', tdCsuk = new Set();
try { const m = JSON.parse(localStorage.getItem('sf_tdtk') || '{}'); tdTab = m.tab || 'mind'; tdRend = m.rend || 'datum'; tdCsuk = new Set(m.csuk || []); } catch(_){}
const tdTkMent = () => { try { localStorage.setItem('sf_tdtk', JSON.stringify({ tab: tdTab, rend: tdRend, csuk: [...tdCsuk] })); } catch(_){} };
const TD_TK_SVG = {
    stat: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
    ma: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="M9.5 14.5h5"/>',
    kozelgo: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="M10 13l2.5 2.5L10 18"/>',
    aktiv: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="m9 15 2 2 4-4"/>',
    lejart: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.3"/>', kesz: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    ker: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>', plusz: '<path d="M12 5v14M5 12h14"/>', rend: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    nyil: '<path d="m6 9 6 6 6-6"/>', nap: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4M8.5 14h.01M12 14h.01M15.5 14h.01"/>',
    ora: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', ism: '<path d="M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3"/>',
    zaszlo: '<path d="M5 21V4.5h12l-2 4 2 4H5"/>', lista: '<path d="M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01"/>',
    harang: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>', kuka: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>', pipa: '<path d="m6 12.5 4 4 8-9"/>' };
const tdIk = (k, sw) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw || 1.9}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TD_TK_SVG[k]}</svg>`;
// telefon: a fejléc „Nézet és szűrés” gombja (a #tdBody-n kívül van)
document.addEventListener('click', e => { if(!e.target.closest || !e.target.closest('#stFej .szu[data-tdszlap]')) return; tdSzLap = !tdSzLap; tdUjLap = false; renderTeendok(); });
const TD_TK_NEZET = [['ma', 'Ma'], ['kozelgo', 'Közelgő'], ['aktiv', 'Mind'], ['lejart', 'Lejárt'], ['kesz', 'Kész'], ['stat', 'Statisztika']];
const TD_PR = { 3: ['Magas', '#e5484d'], 2: ['Közepes', '#f5a524'], 1: ['Alacsony', '#3b82f6'] };
const tdKeszE = (x, ma) => !!x.kesz || (x.kl || []).includes(ma);
function tdTkHtml(d, listak, MIC){
    const ma = tdMa(), q = tdKer.trim().toLowerCase();
    const keres = x => !q || [x.n, x.megj, x.l].some(v => String(v || '').toLowerCase().includes(q));
    const nezetben = (x, k) => { const kz = tdKeszE(x, ma);
        if(k === 'ma') return kz ? ((x.kesz || '').slice(0, 10) === ma || (x.kl || []).includes(ma)) : !!x.d && x.d <= ma;
        if(k === 'kozelgo') return !kz && !!x.d && x.d > ma;
        if(k === 'lejart') return !kz && !!x.d && x.d < ma;
        if(k === 'kesz') return kz;
        if(k === 'stat') return false;
        return true; };
    const dbN = k => k === 'kesz' ? 0 : d.lista.filter(x => !tdKeszE(x, ma) && nezetben(x, k)).length;
    const alap = d.lista.filter(x => (tdSzuro ? x.l === tdSzuro : nezetben(x, tdNezet)) && keres(x));
    const nyitott = alap.filter(x => !tdKeszE(x, ma)), keszek = alap.filter(x => tdKeszE(x, ma)).sort((a, b) => String(b.kesz || '').localeCompare(String(a.kesz || '')));
    const het = ezPlusz(ma, -7), friss = keszek.filter(x => (x.kl || []).includes(ma) || !x.kesz || x.kesz.slice(0, 10) >= het);
    // a kész feladatok csak a Ma (ma kipipáltak) és a Kész nézetben látszanak; máshol csak a nyitottak
    const keszFul = !tdSzuro && tdNezet === 'ma';
    // a Ma nézet mindig a nyitottakat és a ma kipipáltakat együtt mutatja (a Mind/Aktív/Kész fülek kikerültek)
    const tab = !tdSzuro && tdNezet === 'kesz' ? 'kesz' : keszFul ? 'mind' : 'aktiv';
    const fulDb = { mind: nyitott.length + friss.length, aktiv: nyitott.length, kesz: keszek.length };
    const nyl = tab === 'kesz' ? [] : nyitott, kl = tab === 'aktiv' ? [] : tab === 'kesz' ? keszek.slice(0, 200) : friss;
    const datumSor = (a, b) => (a.d || '9999').localeCompare(b.d || '9999') || (a.ido || '99').localeCompare(b.ido || '99');
    let csop;
    if(tdRend === 'prio') csop = [['p3', 'Magas prioritás', nyl.filter(x => x.p === 3)], ['p2', 'Közepes prioritás', nyl.filter(x => x.p === 2)], ['p1', 'Alacsony prioritás', nyl.filter(x => x.p === 1)], ['p0', 'Prioritás nélkül', nyl.filter(x => !x.p)]].map(([k, n, l]) => [k, n, l.sort(datumSor)]);
    else if(tdRend === 'nev') csop = [['abc', 'Feladatok', nyl.slice().sort((a, b) => String(a.n).localeCompare(String(b.n), 'hu'))]];
    else csop = [['lej', 'Lejárt', nyl.filter(x => x.d && x.d < ma).sort(datumSor)], ['ma', 'Ma', nyl.filter(x => x.d === ma).sort(datumSor)], ['kes', 'Később', nyl.filter(x => x.d && x.d > ma).sort(datumSor).concat(nyl.filter(x => !x.d))]];
    csop.push(['kesz', 'Kész', kl]);
    const sor = x => { const kz = tdKeszE(x, ma), lej = !kz && x.d && x.d < ma, mai = !kz && x.d === ma;
        const al = [x.megj ? esc(x.megj) : '', x.ism ? '↻ ' + esc(tdIsmSzo(x.ism)) : '', tdUjak.has(x.id) ? 'új' : ''].filter(Boolean).join(' · ');
        return `<div class="tk-sor${kz ? ' done' : ''}${lej ? ' lej' : ''}${tdNyitId === x.id ? ' open' : ''}" data-tdid="${esc(x.id)}" data-tdreszl="${esc(x.id)}" style="--lc:${tdSzin(x.l)}">
            <button type="button" class="tk-kor" data-tdpipa="${esc(x.id)}" aria-label="${kz ? 'Visszaállítás' : 'Kész'}"><i${kz ? ' class="on"' : ''}>${tdIk('pipa', 3)}</i></button>
            <span class="tk-dat${lej ? ' lej' : mai ? ' ma' : ''}">${x.d ? `<span>${esc(tdNapSzo(x.d))}</span>${x.ido ? `<small>${esc(x.ido)}</small>` : ''}` : ''}</span>
            <span class="tk-cim"><b>${x.p ? `<s class="tk-pr p${x.p}" title="${TD_PR[x.p][0]} prioritás">${'!'.repeat(x.p)}</s>` : ''}${esc(x.n)}</b>${al ? `<small>${al}</small>` : ''}</span>
            <span class="tk-lc">${!tdSzuro && x.l ? `<i style="background:${tdSzin(x.l)}"></i>${esc(x.l)}` : ''}</span></div>`; };
    // a Ma nézetben, ha minden mai feladat kész: kedves üzenet a lista helyén
    const maKesz = !tdSzuro && tdNezet === 'ma' && tab !== 'kesz' && !nyitott.length && !q;
    const statN = !tdSzuro && tdNezet === 'stat';
    const csopHtml = statN ? tdStatHtml(d, ma) : (maKesz ? `<div class="tk-maKesz"><span class="tk-maKesz-ik">${tdIk('kesz', 2.4)}</span><b>Mára mindent letudtál!</b><span>Szép munka volt – pihenj egy kicsit, megérdemled. 🌿</span></div>` : '') + csop.filter(x => x[2].length).map(([k, n, l]) => { const cs = tdCsuk.has(k);
        const ik = k === 'lej' ? '<i class="tk-cs-pont"></i>' : k === 'kesz' ? `<i class="tk-cs-pipa">${tdIk('pipa', 3)}</i>` : `<i class="tk-cs-nyil">${tdIk('nyil', 2.4)}</i>`;
        return `<section class="tk-cs tk-cs-${k}${cs ? ' csuk' : ''}"><button type="button" class="tk-cs-fej" data-tdcsuk="${k}" aria-expanded="${!cs}">${ik}<span>${n}</span><em>${l.length}</em></button>${cs ? '' : `<div class="tk-cs-l">${l.map(sor).join('')}</div>`}</section>`; }).join('')
        || `<div class="tk-ures">${window.stoaIllu ? window.stoaIllu('check', { size: 84, seed: 3, tone: 'a' }) : tdIk('aktiv', 1.6)}<b>${q ? 'Nincs találat.' : tab === 'kesz' ? 'Még nincs kész feladat.' : d.lista.length ? 'Minden kész' : 'Még nincs feladat'}</b><span>${tab === 'kesz' ? '' : matchMedia('(max-width:760px)').matches ? 'Új feladatot a fenti ＋ gombbal veszel fel – írd be vagy mondd el, egy mondatból több feladat is lehet.' : 'Az „Új feladat” gombbal írd be vagy mondd el – egy mondatból több feladat is lehet.'}</span></div>`;
    const cim = tdSzuro || (TD_TK_NEZET.find(x => x[0] === tdNezet) || [, 'Mind'])[1];
    const fejSzin = tdSzuro ? tdSzin(tdSzuro) : tdNezet === 'lejart' ? '#e5484d' : tdNezet === 'kesz' ? '#2e9e6b' : '';
    const lejDb = nyitott.filter(x => x.d && x.d < ma).length;
    const ot = tdNyitId && d.lista.find(x => x.id === tdNyitId);
    const osszNy = d.lista.filter(x => !tdKeszE(x, ma)).length, osszLej = dbN('lejart');
    const szl = (attr, on, cim) => `<button type="button" class="tk-szl-c${on ? ' on' : ''}" ${attr}>${cim}</button>`;
    const szLap = !tdSzLap ? '' : `<div class="tk-szl-h" data-tdszlap></div><div class="tk-szl" role="dialog" aria-label="Nézet és szűrés"><span class="tk-szl-fog" aria-hidden="true"></span>
        <div class="tk-szl-fej"><b>Nézet és szűrés</b>${tdSzuro ? '<button type="button" class="tk-szl-x" data-tdnezet="aktiv">Szűrés törlése</button>' : ''}</div>
        <h4>Rendezés</h4><div class="tk-szl-cs">${[['datum', 'Dátum'], ['prio', 'Prioritás'], ['nev', 'Név']].map(([k, n]) => szl(`data-tdrendg="${k}"`, tdRend === k, n)).join('')}</div>
        <h4>Lista</h4><div class="tk-szl-cs">${szl('data-tdnezet="aktiv"', !tdSzuro && tdNezet !== 'kesz', 'Összes')}${listak.map(l => szl(`data-tdszuro="${esc(l)}"`, tdSzuro === l, `<i class="tk-lp" style="background:${tdSzin(l)}"></i>${esc(l)}`)).join('')}${szl('data-tdnezet="kesz"', !tdSzuro && tdNezet === 'kesz', '✓ Kész')}${szl('data-tdujlista', false, '+ Új lista')}</div>
        ${tdSzuro ? `<div class="tk-szl-m"><label class="tk-szl-szin">A(z) „${esc(tdSzuro)}” lista színe<button type="button" class="tk-szin" data-tdszin="${esc(tdSzuro)}" aria-label="Lista színe" style="background:${tdSzin(tdSzuro)}"></button></label></div>` : ''}
        <button type="button" class="btn primary tk-szl-ok" data-tdszlap>${fulDb[tab]} feladat mutatása</button></div>`;
    return `<div class="tk tk-stoa${ot ? ' tk-nyitott' : ''}${tdUjLap ? ' td-uj' : ''}">${szLap}
        <div class="tk-fej">
            <div class="tk-fej-t"><h2>Feladatok</h2><p>${osszNy} hátra${osszLej ? ` · <b>${osszLej} lejárt</b>` : ''} · ${esc(tdFejSzov())}</p></div>
            <div class="tk-eszk">
                <label class="tk-ker">${tdIk('ker', 2)}<input type="search" data-tdker placeholder="Keresés a feladatok között…" value="${esc(tdKer)}" aria-label="Keresés a feladatok között"></label>
                <button type="button" class="tk-ikg tk-stat-g${!tdSzuro && tdNezet === 'stat' ? ' on' : ''}" data-tdnezet="stat" title="Statisztika" aria-label="Statisztika" aria-pressed="${!tdSzuro && tdNezet === 'stat'}">${tdIk('stat')}</button>
                <button type="button" class="tk-ikg" data-tdmic title="Diktálás" aria-label="Diktálás">${MIC}</button>
                <button type="button" class="tk-uj" data-tdujfeladat>${tdIk('plusz', 2.6)}<span>Új feladat</span></button>
            </div>
        </div>
        <div class="tk-racs">
        <nav class="tk-bal" aria-label="Feladat-nézetek">
            <section class="tk-doboz"><div class="tk-bal-c"><span>Nézetek</span></div><div class="tk-doboz-b">
            ${TD_TK_NEZET.filter(([k]) => k !== 'stat').map(([k, n]) => { const c = dbN(k); return `<button type="button" class="tk-bg${!tdSzuro && tdNezet === k ? ' on' : ''}${k === 'lejart' ? ' lej' : ''}${k === 'kesz' ? ' tk-bg-kesz' : ''}" data-tdnezet="${k}"><span class="tk-bg-ik">${tdIk(k)}</span><span class="tk-bg-n">${n}</span>${c ? `<em>${c}</em>` : ''}</button>`; }).join('')}
            </div></section>
            <section class="tk-doboz tk-doboz-lista"><div class="tk-bal-c"><span>Listák</span><button type="button" class="tk-ujlista" data-tdujlista title="Új lista" aria-label="Új lista">${tdIk('plusz', 2.2)}</button></div><div class="tk-doboz-b">
            ${listak.map(l => { const n = d.lista.filter(x => x.l === l && !tdKeszE(x, ma)).length;
                return `<button type="button" class="tk-bg${tdSzuro === l ? ' on' : ''}" data-tdszuro="${esc(l)}" title="${esc(l)}"><span class="tk-bg-ik"><i class="tk-lp" style="background:${tdSzin(l)}"></i></span><span class="tk-bg-n">${esc(l)}</span>${n ? `<em>${n}</em>` : ''}</button>`; }).join('')}
            ${listak.length ? '' : '<div class="tk-doboz-ures">Még nincs lista</div>'}</div></section>
        </nav>
        <section class="tk-kozep">
            <div class="tk-kfej">
                <span class="tk-kfej-ik"${fejSzin ? ` style="--tkf:${fejSzin}"` : ''}>${tdIk('pipa', 2.8)}</span>
                <b>${esc(cim)}</b>${tdSzuro ? `<button type="button" class="tk-szin" data-tdszin="${esc(tdSzuro)}" aria-label="Lista színe" title="Lista színe" style="background:${tdSzin(tdSzuro)}"></button>` : ''}<em>${keszFul ? `${nyitott.length} hátra${friss.length ? ` · ${friss.length} kész` : ''}${lejDb ? ` · <i>${lejDb} lejárt</i>` : ''}` : `${fulDb[tab]} feladat${lejDb && tab !== 'kesz' ? ` · <i>${lejDb} lejárt</i>` : ''}`}</em>
                <span class="tk-fulek-he"></span>
                <label class="tk-rend">${tdIk('rend', 2)}<span>${{ datum: 'Dátum szerint', prio: 'Prioritás szerint', nev: 'Név szerint' }[tdRend]}</span><select data-tdrend aria-label="Rendezés">${[['datum', 'Dátum szerint'], ['prio', 'Prioritás szerint'], ['nev', 'Név szerint']].map(([k, n]) => `<option value="${k}"${tdRend === k ? ' selected' : ''}>${n}</option>`).join('')}</select>${tdIk('nyil', 2.4)}</label>
            </div>
            <div class="tk-lista">${csopHtml}</div>
            ${tdUjLap ? '<div class="td-uj-h" data-tdujzar></div>' : ''}<form class="td-be tk-be" data-tdbe><button type="button" class="td-uj-x" data-tdujzar aria-label="Bezárás">${tdIk('x', 2.2)}</button><input type="text" data-tdinp placeholder="Új feladat – írd vagy mondd… (pl. „holnap 9-kor szerelő hívása”)" autocomplete="off" enterkeyhint="done" maxlength="300"><button type="submit" class="kuld" aria-label="Hozzáadás" title="Hozzáadás"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button><button type="button" class="mic" data-tdmic aria-label="Diktálás">${MIC}</button></form>
        </section>
        ${ot ? `<div class="tk-r-hatter" data-tdzar></div><aside class="tk-r" role="dialog" aria-label="Részletek">${tdTkReszl(ot, listak, ma)}</aside>`
            : `<aside class="tk-r tk-r-ures" aria-label="Részletek"><div class="tk-r-ures-b">
                <span class="tk-r-ures-ik">${tdIk('aktiv', 1.7)}</span><b>Nincs kiválasztott feladat</b><span>Kattints egy feladatra – itt látod és szerkesztheted a dátumát, időpontját, prioritását és listáját.</span>
                <div class="tk-r-ossz">${[['ma', 'Ma esedékes'], ['lejart', 'Lejárt'], ['kozelgo', 'Közelgő']].map(([k, n]) => `<button type="button" data-tdnezet="${k}"${k === 'lejart' && dbN(k) ? ' class="lej"' : ''}><span>${tdIk(k)}</span>${n}<em>${dbN(k)}</em></button>`).join('')}</div>
                <button type="button" class="tk-uj tk-uj-k" data-tdujfeladat>${tdIk('plusz', 2.6)}<span>Új feladat</span></button></div></aside>`}
        </div>
    </div>`;
}
// ---- Feladat-statisztika: elvégzett feladatok, napi átlag, határidőhöz képest, mikor végzed el ----
// Forrás: a feladatlista (Google-módban a Google Tasks): d = határidő, kesz = elvégzés ideje (ISO), kl = ismétlődőnél a kész napok, letr = létrehozás.
let tdStatNap = 30;
function tdStatHtml(d, ma){
    const N = tdStatNap, tol = ezPlusz(ma, -(N - 1)), eTol = ezPlusz(tol, -N), napOf = iso => { const t = new Date(iso); return isNaN(t) ? '' : ezS(t); };
    const ev = [];   // elvégzések: { nap, ora (0–23 | null), d (határidő), x }
    for(const x of d.lista){
        if(x.kesz && !x.ism){ const t = new Date(x.kesz); if(!isNaN(t)) ev.push({ nap: ezS(t), ora: t.getHours(), d: x.d || '', x }); }
        for(const k of x.kl || []) ev.push({ nap: k, ora: null, d: k, x });
    }
    const ben = (s, a, b) => s >= a && s <= b, most = ev.filter(e => ben(e.nap, tol, ma)), elozo = ev.filter(e => ben(e.nap, eTol, ezPlusz(tol, -1)));
    const napok = Array.from({ length: N }, (_, i) => ezPlusz(tol, i));
    const keszNap = new Map(napok.map(s => [s, 0])); most.forEach(e => keszNap.set(e.nap, (keszNap.get(e.nap) || 0) + 1));
    // ütemezett: aznapra esedékes feladatok (egyszeri határidő + ismétlődő kész napok)
    const utem = new Map(napok.map(s => [s, 0]));
    d.lista.forEach(x => { if(!x.ism && x.d && utem.has(x.d)) utem.set(x.d, utem.get(x.d) + 1); (x.kl || []).forEach(k => { if(utem.has(k)) utem.set(k, utem.get(k) + 1); }); });
    const utemDb = [...utem.values()].reduce((a, b) => a + b, 0);
    // elvégzési arány: a már esedékes (határidős, egyszeri) feladatokból mennyi lett kész
    const esed = d.lista.filter(x => !x.ism && x.d && ben(x.d, tol, ma)), esedK = esed.filter(x => x.kesz);
    // határidőhöz képest
    const hat = most.filter(e => e.d && !e.x.ism).map(e => Math.round((ezD(e.nap) - ezD(e.d)) / 864e5));
    const elore = hat.filter(v => v < 0).length, idoben = hat.filter(v => v === 0).length, kesve = hat.filter(v => v > 0), hatN = hat.length;
    const lejNyit = d.lista.filter(x => !tdKeszE(x, ma) && x.d && x.d < ma).length;
    // átfutás: létrehozástól az elvégzésig
    const atf = most.filter(e => e.x.letr && !e.x.ism).map(e => (new Date(e.x.kesz) - new Date(e.x.letr)) / 864e5).filter(v => v >= 0 && v < 400);
    // mikor: napszak és a hét napja
    const SZAK = [['Reggel', 5, 11], ['Délután', 11, 17], ['Este', 17, 22], ['Éjjel', 22, 29]];
    const szak = SZAK.map(([n, a, b]) => [n, most.filter(e => e.ora != null && ((e.ora >= a && e.ora < b) || (e.ora + 24 >= a && e.ora + 24 < b))).length]);
    const HET = ['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'], het = HET.map((n, i) => [n, most.filter(e => (ezD(e.nap).getDay() + 6) % 7 === i).length]);
    const atl = v => String(Math.round(v * 10) / 10).replace('.', ',');
    // sorozat: hány egymást követő napon végeztél el legalább egy feladatot (ma még lehet pótolni, ezért tegnaptól is számít)
    const keszNapok = new Set(ev.map(e => e.nap));
    let sor = 0; for(let s0 = keszNapok.has(ma) ? ma : ezPlusz(ma, -1); keszNapok.has(s0); s0 = ezPlusz(s0, -1)) sor++;
    let leg = 0, fut = 0; [...keszNapok].sort().forEach((s0, i, l) => { fut = i && ezPlusz(l[i - 1], 1) === s0 ? fut + 1 : 1; leg = Math.max(leg, fut); });
    // átütemezések (a mezőt ettől a verziótól számoljuk)
    const atL = d.lista.filter(x => x.at > 0), atOssz = atL.reduce((a, x) => a + x.at, 0), atTop = atL.slice().sort((a, b) => b.at - a.at).slice(0, 3);
    // bontás: listák és prioritás szerint – nyitott, elvégzett, késés, lejárt
    const bont = kulcs => { const m = new Map();
        const g = k => m.get(k) || (m.set(k, { ny: 0, lej: 0, k: 0, kes: 0, hat: 0, csu: 0, at: 0 }), m.get(k));
        d.lista.forEach(x => { const o = g(kulcs(x)); if(!tdKeszE(x, ma)){ o.ny++; if(x.d && x.d < ma) o.lej++; } o.at += x.at || 0; });
        most.forEach(e => { const o = g(kulcs(e.x)); o.k++; if(e.d && !e.x.ism){ const v = Math.round((ezD(e.nap) - ezD(e.d)) / 864e5); o.hat++; if(v > 0){ o.kes++; o.csu += v; } } });
        return [...m.entries()].filter(([, o]) => o.ny || o.k); };
    const nehez = o => o.lej * 2 + o.kes + o.at;   // minél nagyobb, annál több a gond vele
    const bontHtml = (l, nev, szin, sorrend) => { const mx = Math.max(1, ...l.map(([, o]) => o.ny + o.k)), top = l.length > 1 ? l.slice().sort((a, b) => nehez(b[1]) - nehez(a[1]))[0] : null;
        return `<div class="tk-st-bt">${(sorrend ? l.sort(sorrend) : l.sort((a, b) => (b[1].ny + b[1].k) - (a[1].ny + a[1].k))).map(([k, o]) => `<div class="tk-st-bs${top && top[0] === k && nehez(o) > 0 ? ' gond' : ''}">
            <span class="n"><i style="background:${szin(k)}"></i>${esc(nev(k))}</span>
            <span class="b"><u class="k" style="width:${(o.k / mx * 100).toFixed(0)}%"></u><u class="o" style="width:${(o.ny / mx * 100).toFixed(0)}%"></u></span>
            <span class="d"><b>${o.ny}</b> nyitott · <b>${o.k}</b> kész${o.lej ? ` · <em>${o.lej} lejárt</em>` : ''}${o.hat ? ` · ${pct(o.kes, o.hat)}% késve${o.kes ? ` (átl. ${atl(o.csu / o.kes)} nap)` : ''}` : ''}${o.at ? ` · ${o.at}× átütemezve` : ''}</span></div>`).join('')}</div>
            ${top && nehez(top[1]) > 0 ? `<p class="tk-st-m">Itt csúszol a legtöbbet: <b>${esc(nev(top[0]))}</b>${top[1].lej ? ` – ${top[1].lej} lejárt feladat` : ''}${top[1].kes ? `, ${top[1].kes} késve elvégzett` : ''}.</p>` : ''}`; };
    const listaB = bont(x => x.l || 'Lista nélkül'), prioB = bont(x => x.p || 0);
    const PR_N = k => k ? TD_PR[k][0] + ' prioritás' : 'Prioritás nélkül', PR_SZ = k => k ? TD_PR[k][1] : '#c3ccd9';
    const vlt = elozo.length ? Math.round((most.length - elozo.length) / elozo.length * 100) : null;
    const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
    const sav = (l, szin) => { const mx = Math.max(1, ...l.map(x => x[1])); return `<div class="tk-st-sav">${l.map(([n, v]) => `<div><span>${n}</span><i><u style="width:${(v / mx * 100).toFixed(0)}%;background:${szin}"></u></i><b>${v}</b></div>`).join('')}</div>`; };
    const mxN = Math.max(1, ...keszNap.values(), ...utem.values());
    const graf = `<div class="tk-st-graf" role="img" aria-label="Elvégzett és ütemezett feladatok naponta">${napok.map(s => { const k = keszNap.get(s), u = utem.get(s);
        return `<span title="${esc(tdNapSzo(s))}: ${k} kész · ${u} ütemezve"><i class="u" style="height:${(u / mxN * 100).toFixed(0)}%"></i><i class="k" style="height:${(k / mxN * 100).toFixed(0)}%"></i></span>`; }).join('')}</div>
        <div class="tk-st-jel"><span><i class="k"></i>elvégzett</span><span><i class="u"></i>ütemezett</span></div>`;
    const kpi = (n, v, al, cls) => `<div class="tk-st-k${cls ? ' ' + cls : ''}"><small>${n}</small><b>${v}</b>${al ? `<em>${al}</em>` : ''}</div>`;
    const hatSav = hatN ? `<div class="tk-st-hat"><i class="e" style="flex:${elore}"></i><i class="i" style="flex:${idoben}"></i><i class="l" style="flex:${kesve.length}"></i></div>
        <div class="tk-st-hatl"><span><i class="e"></i>Előre ${pct(elore, hatN)}%</span><span><i class="i"></i>Aznap ${pct(idoben, hatN)}%</span><span><i class="l"></i>Késve ${pct(kesve.length, hatN)}%${kesve.length ? ` · átlag ${atl(kesve.reduce((a, b) => a + b, 0) / kesve.length)} nap` : ''}</span></div>` : '<p class="tk-st-u">Ebben az időszakban nem volt határidős feladat kész.</p>';
    return `<div class="tk-stat">
        <div class="tk-st-per">${[7, 30, 90].map(n => `<button type="button" data-tdstatnap="${n}" class="${n === N ? 'on' : ''}">${n} nap</button>`).join('')}</div>
        <div class="tk-st-kpi">
            ${kpi('Elvégzett', most.length, vlt == null ? `az elmúlt ${N} napban` : `${vlt >= 0 ? '▲ +' : '▼ '}${vlt}% az előző ${N} naphoz képest`)}
            ${kpi('Naponta elvégzett', atl(most.length / N), 'átlagosan')}
            ${kpi('Naponta ütemezett', atl(utemDb / N), 'feladat átlagosan')}
            ${kpi('Elvégzési arány', esed.length ? pct(esedK.length, esed.length) + '%' : '—', esed.length ? `${esedK.length} / ${esed.length} esedékesből` : 'nincs esedékes', esed.length && pct(esedK.length, esed.length) >= 80 ? 'jo' : '')}
        </div>
        <section class="tk-st-c"><h4>Naponta</h4>${graf}</section>
        <section class="tk-st-c"><h4>A határidőhöz képest</h4>${hatSav}
            <p class="tk-st-m">${lejNyit ? `Most <b>${lejNyit}</b> lejárt, még nyitott feladatod van.` : 'Most nincs lejárt, nyitott feladatod.'}${atf.length ? ` Létrehozástól az elvégzésig átlagosan <b>${atl(atf.reduce((a, b) => a + b, 0) / atf.length)} nap</b>.` : ''}</p></section>
        <div class="tk-st-ket">
            <section class="tk-st-c"><h4>Sorozat</h4><div class="tk-st-sor"><b>${sor}</b><span>${sor === 1 ? 'nap' : 'nap egymás után'}${keszNapok.has(ma) ? '' : sor ? ' – ma még nem pipáltál ki semmit' : ''}</span></div>
                <p class="tk-st-m">Leghosszabb sorozatod: <b>${leg} nap</b>.</p></section>
            <section class="tk-st-c"><h4>Átütemezések</h4>${atL.length ? `<div class="tk-st-sor"><b>${atOssz}</b><span>alkalommal toltad el egy feladat határidejét</span></div>
                <div class="tk-st-at">${atTop.map(x => `<div><span>${esc(x.n)}</span><b>${x.at}×</b></div>`).join('')}</div>` : '<p class="tk-st-u">Mostantól számolja, ha egy feladat határidejét későbbre teszed – az első átütemezés után itt látod.</p>'}</section>
        </div>
        <section class="tk-st-c"><h4>Listák szerint</h4>${listaB.length ? bontHtml(listaB, k => k, k => tdSzin(k)) : '<p class="tk-st-u">Nincs adat.</p>'}
            <div class="tk-st-jel"><span><i class="k"></i>elvégzett az időszakban</span><span><i class="o"></i>nyitott</span></div></section>
        <section class="tk-st-c"><h4>Prioritás szerint</h4>${prioB.length ? bontHtml(prioB, PR_N, PR_SZ, (a, b) => b[0] - a[0]) : '<p class="tk-st-u">Nincs adat.</p>'}</section>
        <div class="tk-st-ket">
            <section class="tk-st-c"><h4>Napszak</h4>${most.some(e => e.ora != null) ? sav(szak, 'var(--tk-a)') : '<p class="tk-st-u">Még nincs időponttal kipipált feladat.</p>'}</section>
            <section class="tk-st-c"><h4>A hét napjai</h4>${sav(het, '#2e9e6b')}</section>
        </div>
    </div>`;
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#tdBody [data-tdstatnap]'); if(!b) return; tdStatNap = +b.dataset.tdstatnap || 30; renderTeendok(); });
function tdTkReszl(x, listak, ma){
    const kz = tdKeszE(x, ma), ert = (sel, felirat, elo) => `<span class="tk-ert">${elo || ''}<span>${esc(felirat)}</span>${tdIk('nyil', 2.2)}${sel}</span>`;
    const sor = (ik, cim, jobb) => `<div class="tk-r-sor"><span class="tk-r-ik">${ik}</span><b>${cim}</b><span class="tk-r-j">${jobb}</span></div>`;
    const ism = x.ism ? x.ism.t : '';
    return `<div class="tk-r-b" data-tdreszlet="${esc(x.id)}">
        <div class="tk-r-fej"><button type="button" class="tk-x" data-tdzar aria-label="Bezárás" title="Bezárás (Esc)">${tdIk('x', 2)}</button></div>
        <div class="tk-r-cimsor"><button type="button" class="tk-r-kor${kz ? ' on' : ''}" data-tdpipa="${esc(x.id)}" aria-label="${kz ? 'Visszaállítás' : 'Kész'}">${tdIk('pipa', 3)}</button>
            <textarea class="tk-r-cim" data-tdf="n" rows="1" maxlength="300" aria-label="Feladat">${esc(x.n)}</textarea></div>
        <textarea class="tk-r-jegyz" data-tdf="megj" rows="2" placeholder="Jegyzetek és leírás…">${esc(x.megj || '')}</textarea>
        <div class="tk-r-tul">
            ${sor(tdIk('nap'), 'Dátum', `<label class="tk-pill${x.d ? ' on' : ' ures'}">${esc(x.d ? tdNapSzo(x.d) : 'Nincs')}<input type="date" data-tdf="d" value="${esc(x.d || '')}" aria-label="Dátum"></label>${x.d ? `<button type="button" class="tk-torl" data-tdtorol="d" title="Dátum törlése">${tdIk('x', 2.2)}</button>` : ''}`)}
            ${sor(tdIk('ora'), 'Időpont', `<label class="tk-pill${x.ido ? ' on' : ' ures'}">${esc(x.ido || 'Nincs')}<input type="time" data-tdf="ido" value="${esc(x.ido || '')}" aria-label="Időpont"></label>${x.ido ? `<button type="button" class="tk-torl" data-tdtorol="ido" title="Időpont törlése">${tdIk('x', 2.2)}</button>` : ''}`)}
            ${sor(tdIk('ism'), 'Ismétlés', ert(`<select data-tdf="ism">${[['', 'Soha'], ['napi', 'Naponta'], ['heti', 'Hetente'], ['havi', 'Havonta']].map(([k, n]) => `<option value="${k}"${k === ism ? ' selected' : ''}>${n}</option>`).join('')}</select>`, { '': 'Soha', napi: 'Naponta', heti: 'Hetente', havi: 'Havonta' }[ism]))}
            ${sor(`<span style="color:${x.p ? TD_PR[x.p][1] : 'var(--tk-mute)'}">${tdIk('zaszlo')}</span>`, 'Prioritás', ert(`<select data-tdf="p"><option value="0"${x.p ? '' : ' selected'}>Nincs</option>${[3, 2, 1].map(k => `<option value="${k}"${x.p === k ? ' selected' : ''}>${TD_PR[k][0]}</option>`).join('')}</select>`, x.p ? TD_PR[x.p][0] : 'Nincs', x.p ? `<i class="tk-pont" style="background:${TD_PR[x.p][1]}"></i>` : ''))}
            ${sor(tdIk('lista'), 'Lista', ert(`<select data-tdf="l">${[...new Set([...listak, x.l].filter(Boolean))].map(l => `<option${l === x.l ? ' selected' : ''}>${esc(l)}</option>`).join('')}<option value="__uj">Új lista…</option></select>`, x.l || '', `<i class="tk-pont" style="background:${tdSzin(x.l)}"></i>`))}
            ${sor(tdIk('harang'), 'Emlékeztető', `<button type="button" class="tk-kapcs${x.eml ? ' on' : ''}" data-tdeml role="switch" aria-checked="${!!x.eml}" aria-label="Emlékeztető"><i></i></button>`)}
        </div>
        <div class="tk-r-alj"><span class="fx-r-allapot">${x.letr ? 'Létrehozva: ' + esc(tdNapSzo(String(x.letr).slice(0, 10)) || '') : ''}</span><button type="button" class="tk-ikg tk-kuka" data-tdtorl="${esc(x.id)}" title="Törlés" aria-label="Törlés">${tdIk('kuka')}</button></div>
    </div>`;
}
// a részletek mentése: minden változás azonnal
async function tdTkMezo(id, k, v){
    const d = await prvBetolt('teendok'), x = d.lista.find(y => y.id === id); if(!x) return;
    if(k === 'n'){ v = String(v || '').trim(); if(!v) return renderTeendok(); x.n = v; }
    else if(k === 'megj'){ v = String(v || '').trim(); if(v) x.megj = v; else delete x.megj; }
    else if(k === 'd'){ if(x.d && v && v !== x.d && !x.kesz) x.at = (x.at || 0) + 1;   // átütemezés (a statisztikához)
        x.d = v || ''; if(!v){ x.ido = ''; x.ism = null; } else if(x.ism && x.ism.t === 'havi') x.ism = { t: 'havi', n: +v.slice(8) }; }
    else if(k === 'ido'){ x.ido = v || ''; if(v && !x.d) x.d = tdMa(); x.eml = !!v || !!x.eml; }
    else if(k === 'ism'){ if(!v) x.ism = null; else { if(!x.d) x.d = tdMa(); x.ism = { t: v, ...(v === 'havi' ? { n: +x.d.slice(8) } : {}) }; } }
    else if(k === 'p'){ v = +v || 0; if(v) x.p = v; else delete x.p; }
    else if(k === 'l'){ if(v === '__uj'){ v = (prompt('Az új lista neve:') || '').trim(); if(!v) return renderTeendok(); } x.l = v; }
    else if(k === 'eml') x.eml = !x.eml;
    prvMent('teendok'); renderTeendok(); window.tdBadge && window.tdBadge();
}
document.addEventListener('change', e => { const r = e.target.closest && e.target.closest('#tdBody [data-tdrend]'); if(r){ tdRend = r.value; tdTkMent(); renderTeendok(); return; } });
document.addEventListener('change', e => { const el = e.target.closest && e.target.closest('#tdBody [data-tdf]'); if(!el) return;
    const box = el.closest('[data-tdreszlet]'); if(box) tdTkMezo(box.dataset.tdreszlet, el.dataset.tdf, el.value); });
document.addEventListener('input', e => { const el = e.target.closest && e.target.closest('#tdBody [data-tdker]'); if(!el) return;
    tdKer = el.value; const poz = el.selectionStart; renderTeendok().then(() => { const i = document.querySelector('#tdBody [data-tdker]'); if(i){ i.focus(); try { i.setSelectionRange(poz, poz); } catch(_){} } }); });
document.addEventListener('keydown', e => {
    const ta = e.target.closest && e.target.closest('#tdBody .tk-r-cim'); if(ta && e.key === 'Enter'){ e.preventDefault(); ta.blur(); return; }
    if(e.key === 'Escape' && tdUjLap && prvLap('teendok')){ tdUjLap = false; renderTeendok(); return; }
    if(e.key === 'Escape' && tdNyitId && prvLap('teendok') && !document.querySelector('#stRog')){ tdNyitId = ''; renderTeendok(); } });
document.addEventListener('click', async e => {
    if(!e.target.closest('#tdBody')) return;
    let b;
    if((b = e.target.closest('[data-tdnezet]'))){ tdNezet = b.dataset.tdnezet; tdSzuro = ''; tdNyitId = ''; if(tdNezet !== 'kesz' && tdTab === 'kesz') tdTab = 'mind'; return renderTeendok(); }
    if((b = e.target.closest('[data-tdtab]'))){ tdTab = b.dataset.tdtab; if(!tdSzuro && tdNezet === 'kesz' && tdTab !== 'kesz') tdNezet = 'aktiv'; tdTkMent(); return renderTeendok(); }
    if((b = e.target.closest('[data-tdcsuk]'))){ const k = b.dataset.tdcsuk; if(tdCsuk.has(k)) tdCsuk.delete(k); else tdCsuk.add(k); tdTkMent(); return renderTeendok(); }
    if(e.target.closest('[data-tdzar]')){ tdNyitId = ''; return renderTeendok(); }
    if(e.target.closest('[data-tdszlap]')){ tdSzLap = !tdSzLap; return renderTeendok(); }
    if((b = e.target.closest('[data-tdrendg]'))){ tdRend = b.dataset.tdrendg; tdTkMent(); return renderTeendok(); }
    if(e.target.closest('[data-tdujzar]')){ tdUjLap = false; return renderTeendok(); }
    if(e.target.closest('[data-tdujfeladat]')){ tdUjLap = false; tdSzLap = false; tdUjAblak(); return; }
    if(e.target.closest('[data-tdujlista]')){ const v = (prompt('Az új lista neve:') || '').trim(); if(!v) return; tdUjListak.add(v); tdSzuro = v; tdNyitId = ''; tdSzLap = false; tdUjLap = false;
        await renderTeendok(); tdUjAblak({ l: v }); return; }
    if((b = e.target.closest('[data-tdtorol]'))){ const box = b.closest('[data-tdreszlet]'); if(box) tdTkMezo(box.dataset.tdreszlet, b.dataset.tdtorol, ''); return; }
    if(e.target.closest('[data-tdeml]')){ const box = e.target.closest('[data-tdreszlet]'); if(box) tdTkMezo(box.dataset.tdreszlet, 'eml'); return; }
    if((b = e.target.closest('[data-tdtorl]'))){ const d = await prvBetolt('teendok'), id = b.dataset.tdtorl, ix = d.lista.findIndex(y => y.id === id); if(ix < 0) return;
        const [x] = d.lista.splice(ix, 1); tdNyitId = ''; prvMent('teendok'); renderTeendok(); window.tdBadge && window.tdBadge();
        stRToast('Feladat törölve', x.n, () => { d.lista.splice(ix, 0, x); prvMent('teendok'); renderTeendok(); }); return; }
    if(e.target.closest('[data-tdpipa], .tk-r, input, select, textarea, label')) return;
    if((b = e.target.closest('[data-tdreszl]'))){ const id = b.dataset.tdreszl;
        // telefonon a megszokott alsó szerkesztőlap nyílik, gépen a jobb oldali részletek
        if(window.matchMedia && matchMedia('(max-width:860px)').matches){ const d = await prvBetolt('teendok'), x = d.lista.find(y => y.id === id); if(x) stRogNyit('fszerk', { x, tet: [{ ...x }] }); return; }
        tdNyitId = tdNyitId === id ? '' : id; return renderTeendok(); }
});
async function renderTeendok(){
    const host = document.getElementById('tdBody'); if(!host) return;
    if(typeof ezMasNezet === 'function' && ezMasNezet()){ host.innerHTML = '<div class="card pv-ures">A feladatok privátak.</div>'; return; }
    const d = await prvBetolt('teendok'); if(!Array.isArray(d.lista)) d.lista = [];
    try { await tdImport(d); } catch(_){}
    if(!prvLap('teendok')) return;
    const listak = [...new Set([...d.lista.map(x => x.l).filter(Boolean), ...tdUjListak])];
    if(tdSzuro && !listak.includes(tdSzuro)) tdSzuro = '';
    const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
    if(tdNyitId && !d.lista.some(x => x.id === tdNyitId)) tdNyitId = '';
    host.innerHTML = tdGtSav(d) + tdTkHtml(d, listak, MIC);
    if(typeof stFejFrissit === 'function') stFejFrissit();
    window.tdBadge && window.tdBadge();
}
window.renderTeendok = renderTeendok;
// a Feladatok menüpontra koppintva mindig a „Ma” nézet nyílik (gépen és telefonon is)
window.tdMaNezet = () => { tdNezet = 'ma'; tdSzuro = ''; tdNyitId = ''; tdKer = ''; tdSzLap = false; tdUjLap = false; if(tdTab === 'kesz') tdTab = 'mind'; };
// Ma oldal, mai edzés: „Strava ellenőrzés” – lekéri a friss Strava-aktivitásokat, és megmondja, teljesült-e
document.addEventListener('click', async e => {
    const b = e.target.closest('[data-mastrava]'); if(!b) return;
    const id = b.dataset.mastrava, ma = ezMa(), regi = b.textContent; b.disabled = true; b.textContent = 'Ellenőrzés…';
    try { await ezStravaSzinkron(true); } catch(_){}
    const ed = ezNapLista(ma).find(x => x.id === id), er = ed ? ezEr(ed, ma) : null;
    if(er && ['ok', 'resz'].includes(er.a)) stRToast('Strava: megvan ✓', `${ed.n} · ${ezAllCim(er)}${er.akt && er.akt.length ? ' · ' + er.akt.map(x => x.n).join(', ') : ''}`);
    else stRToast('Még nincs Strava-aktivitás', 'Ha már edzettél, várj pár percet, amíg a Strava feltölti – vagy jelöld késznek az Edzés oldalon.');
    b.disabled = false; b.textContent = regi; if(typeof renderPrivMa === 'function' && prvLap('privma')) renderPrivMa();
});
// jelvény az alsó sávon (és a fejlécnél): a mai és a lejárt, még nyitott feladatok száma
let tdBadgeToltes = false;
window.tdBadge = function(){
    const gomb = document.querySelector('#szAlso [data-szmenj="teendok"]');
    const d = PRV.teendok;
    if(!d && !tdBadgeToltes && typeof prvBetolt === 'function' && window.sfCurrentUser && typeof szTer === 'function' && szTer() === 'priv'){ tdBadgeToltes = true; prvBetolt('teendok').then(() => window.tdBadge()).catch(() => {}); }
    const ma = ezMa(), n = d && Array.isArray(d.lista) ? d.lista.filter(x => !x.kesz && x.d && x.d <= ma).length : 0;
    const lejart = n && d.lista.some(x => !x.kesz && x.d && x.d < ma);
    // a bal menüben is, a céges Feladatok jelvényével azonos módon (piros, ha van lejárt; különben semleges)
    const link = document.querySelector('.nav a[data-page="teendok"]');
    if(link){ let nb = link.querySelector('.nav-badge');
        if(!n){ if(nb) nb.remove(); }
        else { if(!nb){ nb = document.createElement('span'); nb.className = 'nav-badge'; link.appendChild(nb); }
            nb.classList.toggle('semleges', !lejart); const sz = n > 99 ? '99+' : String(n); if(nb.textContent !== sz) nb.textContent = sz;
            nb.title = `${n} feladat mára vagy lejárt` + (lejart ? ' (van köztük lejárt)' : ''); } }
    if(!gomb) return;
    let b = gomb.querySelector('.szm-badge');
    if(!n){ if(b) b.remove(); gomb.removeAttribute('aria-description'); return; }
    if(!b){ b = document.createElement('b'); b.className = 'szm-badge'; gomb.appendChild(b); }
    const t = n > 9 ? '9+' : String(n); if(b.textContent !== t) b.textContent = t; b.classList.toggle('lej', !!lejart);
    gomb.setAttribute('aria-description', `${n} feladat ma vagy lejárt`);
};
// gyakrabban, hogy pipálás / felvétel után a jelvény magától igazodjon (csak a memóriából számol)
setInterval(() => window.tdBadge(), 3000);
window.addEventListener('sf-ter', () => setTimeout(() => window.tdBadge(), 0));
async function tdMentUjak(l, toastCim){
    const d = await prvBetolt('teendok'); if(!Array.isArray(d.lista)) d.lista = [];
    const ujak = l.map(x => ({ id: prvUjId() + Math.random().toString(36).slice(2, 5), n: x.n, d: x.d || '', ido: x.ido || '', l: x.l || 'Otthon', ism: x.ism || null, eml: !!x.eml, hang: !!x.hang, kesz: '', letr: new Date().toISOString(), ...(x.p ? { p: x.p } : {}), ...(x.zas ? { zas: true } : {}), ...(x.megj ? { megj: x.megj } : {}) }));
    d.lista.push(...ujak); prvMent('teendok'); setTimeout(() => window.tdBadge && window.tdBadge(), 0);
    ujak.forEach(x => tdUjak.add(x.id)); setTimeout(() => { ujak.forEach(x => tdUjak.delete(x.id)); if(prvLap('teendok')) renderTeendok(); }, 4000);
    if(prvLap('teendok')) renderTeendok(); else if(prvLap('privma')) renderPrivMa();
    const ma = tdMa(), cimk = [...new Set(ujak.map(x => x.ism ? 'Ismétlődő' : x.d === ma ? 'Ma' : x.d ? tdNapSzo(x.d) : 'Később'))].join(' · ');
    stRToast(toastCim || (ujak.length === 1 ? 'Feladat mentve' : `${ujak.length} feladat mentve`), cimk, async () => { const ids = new Set(ujak.map(x => x.id)); d.lista = d.lista.filter(x => !ids.has(x.id)); prvMent('teendok'); if(prvLap('teendok')) renderTeendok(); });
    return ujak;
}
window.tdMentUjak = tdMentUjak;
// Új feladat ablak – ugyanaz a kinézet, mint a Sikerfüzet „Új feladat” ablaka (ügyfél nélkül); gépen és telefonon is
async function tdUjAblak(o = {}){
    if(document.querySelector('.modal.td-evb')) return;
    const d = await prvBetolt('teendok'); if(!Array.isArray(d.lista)) d.lista = [];
    const listak = [...new Set([...d.lista.map(x => x.l).filter(Boolean), ...tdUjListak, 'Otthon'])];
    const l0 = o.l || tdSzuro || (listak.includes('Otthon') ? 'Otthon' : listak[0]);
    const ik = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${{
        lista: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>', naptar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8.5 3v4M15.5 3v4"/>',
        jegyzet: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>' }[k]}</svg>`;
    const ov = document.createElement('div'); ov.className = 'modal-overlay td-evb-ov';
    ov.innerHTML = `<div class="modal evb evb-feladat td-evb" role="dialog" aria-labelledby="tdEvbCim">
        <div class="evb-fej"><b id="tdEvbCim">Új feladat</b><button type="button" class="evb-x" data-tdevbx aria-label="Bezárás">&times;</button></div>
        <div class="evb-ket">
            <div class="evb-jobb">
                <input class="evb-cim" data-tdevb="n" placeholder="Mi a teendő?" aria-label="Cím" maxlength="300" autocomplete="off" value="${esc(o.n || '')}">
                <div class="evb-sor evb-naptar"><span class="evb-ik">${ik('lista')}</span>
                    <select class="evb-be" data-tdevb="l" aria-label="Lista">${listak.map(l => `<option${l === l0 ? ' selected' : ''}>${esc(l)}</option>`).join('')}<option value="__uj">Új lista…</option></select>
                    <select class="evb-be evb-prio" data-tdevb="p" aria-label="Prioritás"><option value="0">Prioritás: nincs</option>${[3, 2, 1].map(k => `<option value="${k}">Prioritás: ${TD_PR[k][0]}</option>`).join('')}</select></div>
                <div class="evb-sor"><span class="evb-ik">${ik('naptar')}</span>
                    <div class="evb-ido"><input type="date" data-tdevb="d" value="${esc(o.d != null ? o.d : tdMa())}" aria-label="Nap">
                        <span class="evb-tol" hidden><input type="time" data-tdevb="ido" aria-label="Időpont"></span>
                        <div class="evb-kapcs"><label class="evb-pipa"><input type="checkbox" data-tdevb="egesz" checked> Egész nap</label></div></div></div>
                <div class="evb-sor"><span class="evb-ik">${ik('jegyzet')}</span><textarea class="evb-be" data-tdevb="megj" rows="1" placeholder="Jegyzet" aria-label="Jegyzet"></textarea></div>
            </div>
            <aside class="evb-old"><div class="evb-szak"><div class="evb-szcim">Beállítások</div><div class="ev-adv evb-adv">
                <div class="ev-row-field"><label class="lbl">Ismétlés</label><select class="ev-input" data-tdevb="ism"><option value="">Nem ismétlődik</option><option value="napi">Naponta</option><option value="heti">Hetente</option><option value="havi">Havonta</option></select></div>
                <div class="ev-row"><div class="ev-row-txt"><span class="t1">Emlékeztető</span><span class="t2">Értesítés a megadott időpontban</span></div><label class="ev-switch"><input type="checkbox" data-tdevb="eml"><span></span></label></div>
            </div></div></aside>
        </div>
        <div class="evb-lab"><span class="evb-uzi" data-tdevbuzi role="status"></span><button type="button" class="btn" data-tdevbx>Mégse</button><button type="button" class="btn primary" data-tdevbment>Mentés</button></div>
    </div>`;
    document.body.appendChild(ov);
    const m = ov.querySelector('.td-evb'), f = k => m.querySelector(`[data-tdevb="${k}"]`);
    let erintett = false;   // ha a dátumhoz / időhöz nem nyúltak, a címből is kiolvassuk (pl. „holnap 9-kor szerelő hívása”)
    const zar = () => { ov.remove(); document.removeEventListener('keydown', esc_); };
    const esc_ = e => { if(e.key === 'Escape'){ e.stopPropagation(); zar(); } };
    document.addEventListener('keydown', esc_);
    f('egesz').addEventListener('change', () => { erintett = true; const egesz = f('egesz').checked; m.querySelector('.evb-tol').hidden = egesz; if(egesz) f('ido').value = ''; else { f('ido').focus(); if(!f('d').value) f('d').value = tdMa(); } });
    ['d', 'ido'].forEach(k => f(k).addEventListener('input', () => { erintett = true; }));
    f('l').addEventListener('change', () => { if(f('l').value !== '__uj') return; const v = (prompt('Az új lista neve:') || '').trim();
        if(!v){ f('l').value = l0; return; } tdUjListak.add(v); const op = document.createElement('option'); op.textContent = v; f('l').insertBefore(op, f('l').lastElementChild); f('l').value = v; });
    f('megj').addEventListener('input', () => { const t = f('megj'); t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; });
    ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('[data-tdevbx]')) zar(); });
    const ment = async () => {
        let n = f('n').value.trim(); if(!n){ m.querySelector('[data-tdevbuzi]').textContent = 'Írd be, mi a teendő.'; f('n').focus(); return; }
        let dd = f('d').value || '', ido = f('egesz').checked ? '' : (f('ido').value || ''), ism = f('ism').value;
        if(!erintett){ try { const b = tdBont(n); if(b.length === 1 && b[0].n && (b[0].d || b[0].ido)){ n = b[0].n; dd = b[0].d || dd; ido = b[0].ido || ''; if(!ism && b[0].ism) ism = b[0].ism.t; } } catch(_){} }
        if((ido || ism) && !dd) dd = tdMa();
        const x = { n, d: dd, ido, l: f('l').value === '__uj' ? l0 : f('l').value, p: +f('p').value || 0, eml: f('eml').checked || !!ido,
            ism: ism ? { t: ism, ...(ism === 'havi' ? { n: +dd.slice(8) } : {}) } : null, megj: f('megj').value.trim() };
        zar(); await tdMentUjak([x]);
    };
    m.querySelector('[data-tdevbment]').addEventListener('click', ment);
    f('n').addEventListener('keydown', e => { if(e.key === 'Enter' && !e.isComposing){ e.preventDefault(); ment(); } });
    setTimeout(() => f('n').focus(), 30);
}
window.tdUjAblak = tdUjAblak;
document.addEventListener('submit', e => { if(!e.target.matches('[data-tdbe]')) return; e.preventDefault();
    const i = e.target.querySelector('[data-tdinp]'), v = (i.value || '').trim(); if(!v) return;
    const l = tdBont(v); if(!l.length) return; i.value = '';
    const cel = i.dataset.tdlista || (e.target.closest('.tk') ? tdSzuro : ''); if(cel) l.forEach(x => { x.l = cel; });
    if(l.length > 1) stRogNyit('fell', { tet: l, nyers: v }); else tdMentUjak(l); });
document.addEventListener('click', async e => {
    if(!e.target.closest('#tdBody')) return;
    let b;
    if((b = e.target.closest('[data-tdszuro]'))){ tdSzuro = b.dataset.tdszuro; tdNyitId = ''; return renderTeendok(); }
    if(e.target.closest('[data-tdkesznyit]')){ tdKeszNyit = !tdKeszNyit; return renderTeendok(); }
    if((b = e.target.closest('[data-tdszin]'))){ const d = await prvBetolt('teendok'), l = b.dataset.tdszin, i = TD_PALETTA.indexOf(tdSzin(l)); d.szin = { ...(d.szin || {}), [l]: TD_PALETTA[(i + 1) % TD_PALETTA.length] }; prvMent('teendok'); return renderTeendok(); }
    if((b = e.target.closest('[data-tdpipa]'))){ const d = await prvBetolt('teendok'), x = d.lista.find(y => y.id === b.dataset.tdpipa); if(!x) return; const ma = tdMa(), regi = JSON.stringify(x);
        const sorEl = b.closest('.td-sor, .tk-sor');
        if(x.kesz || (x.kl || []).includes(ma)){ x.kesz = ''; x.kl = (x.kl || []).filter(y => y !== ma); prvMent('teendok'); return renderTeendok(); }
        sorEl && sorEl.classList.add('pipa'); if(navigator.vibrate) try { navigator.vibrate(8); } catch(_){}
        if(x.ism){ x.kl = [...(x.kl || []).slice(-30), ma]; x.d = tdKov(x); } else x.kesz = new Date().toISOString();
        prvMent('teendok'); setTimeout(renderTeendok, 450);
        stRToast(x.ism ? 'Kész – jön a következő' : 'Kész', x.ism ? `${x.n} · ${tdNapSzo(x.d)}` : x.n, () => { Object.assign(x, JSON.parse(regi)); if(!JSON.parse(regi).kl) delete x.kl; prvMent('teendok'); renderTeendok(); }); return; }
    if((b = e.target.closest('[data-tdszerk]'))){ const d = await prvBetolt('teendok'), x = d.lista.find(y => y.id === b.dataset.tdszerk); if(x) stRogNyit('fszerk', { x, tet: [{ ...x }] }); return; }
    if(e.target.closest('[data-tdmic]')){ const v = (document.querySelector('#tdBody [data-tdinp]') || {}).value || ''; await stRogNyit('fdikt', { szov: v.trim() }); tdDiktStart(); return; }
});
// --- diktálás / ellenőrzés / szerkesztés események ---
function tdDiktStart(){
    const S = stR; if(!S || S.tip !== 'fdikt') return;
    const alap = (S.szov || '').trim(); S.hiba = ''; S.t0 = S.t0 || Date.now();
    const r = stRDiktInd(() => { if(stR !== S) return; S.rec = false; if(S.vege) tdDiktKesz(); else stRRajz(); },
        (v, koz) => { if(stR !== S) return; S.szov = [alap, v].filter(Boolean).join(' '); S.koz = koz; const p = document.querySelector('#stRog .td-szov'); if(p) p.innerHTML = `${tdSzinez(S.szov)} <span>${esc(koz)}</span><i class="kur"></i>`; },
        err => { if(stR !== S) return; S.rec = false; S.hiba = err === 'not-allowed' ? 'Koppints a mikrofonra (és engedélyezd), hogy elinduljon.' : 'Nem sikerült elindítani a felvételt – a billentyűzetről is beírhatod lent.'; stRRajz(); });
    if(r){ S.rec = true; clearInterval(S.tick); S.tick = setInterval(() => { const o = document.querySelector('#stRog .td-dikt .ido'); if(o && stR === S) o.innerHTML = `<i></i>${S.rec ? 'Figyelek' : 'Szünet'} · ${stHangIdo()}`; else clearInterval(S.tick); }, 300); }
    stRRajz();
}
function tdDiktKesz(){ const S = stR; if(!S) return; clearInterval(S.tick);
    const t = [S.szov, S.koz].filter(Boolean).join(' ').trim(); S.koz = '';
    if(!t){ S.vege = false; S.hiba = 'Nem hallottam semmit – próbáld újra.'; return stRRajz(); }
    const tet = tdBont(t).map(x => ({ ...x, hang: true }));
    Object.assign(S, { tip: 'fell', tet: [...(S.elozo || []), ...tet], nyers: [S.elozoNyers, t].filter(Boolean).join(' '), dikt: true, lep: 0, vege: false }); stRRajz(); }
document.addEventListener('click', async e => {
    const S = stR; if(!S || !['fdikt', 'fell', 'fszerk'].includes(S.tip) || !e.target.closest('#stRog')) return;
    let b;
    if((b = e.target.closest('[data-tdx]'))){ S.tet.splice(+b.dataset.tdx, 1); return stRRajz(); }
    if((b = e.target.closest('[data-tdfl]'))){ const L = (document.querySelector('#stRog .st-rog').dataset.lst || TD_LISTAK.join('|')).split('|'), x = S.tet[+b.dataset.tdfl]; x.l = L[(L.indexOf(x.l) + 1) % L.length]; return stRRajz(); }
    if((b = e.target.closest('[data-tdfr]'))){ const x = S.tet[+b.dataset.tdfr], k = [null, 'napi', 'heti', 'havi'], i = k.indexOf(x.ism ? x.ism.t : null), u = k[(i + 1) % k.length];
        x.ism = u ? { t: u, ...(u === 'havi' ? { n: ezD(x.d || tdMa()).getDate() } : {}) } : null; if(u && !x.d) x.d = tdMa(); return stRRajz(); }
    if((b = e.target.closest('[data-tdfe]'))){ const x = S.tet[+b.dataset.tdfe]; x.eml = !x.eml; return stRRajz(); }
    if((b = e.target.closest('[data-tdfp]'))){ const x = S.tet[+b.dataset.tdfp]; x.p = ((x.p || 0) + 1) % 4; return stRRajz(); }
    if((b = e.target.closest('[data-tdfz]'))){ const x = S.tet[+b.dataset.tdfz]; x.zas = !x.zas; return stRRajz(); }
    if((b = e.target.closest('[data-tdfpv]'))){ S.tet[0].p = +b.dataset.tdfpv; return stRRajz(); }
    if((b = e.target.closest('[data-tdflv]'))){ S.tet[0].l = b.dataset.tdflv; return stRRajz(); }
    if(!(b = e.target.closest('[data-tdd], [data-stract="tdtov"]'))) return;
    const a = b.dataset.tdd || 'tdtov';
    if(a === 'elvet'){ stRDiktStop(); clearInterval(S.tick); return stRZar(); }
    if(a === 'stop' || a === 'kesz'){ S.vege = true; if(stRDiktR) stRDiktR._leall(); else tdDiktKesz(); return; }
    if(a === 'ujra') return tdDiktStart();
    if(a === 'tdtov'){ S.szov = (document.getElementById('stRTdT') || {}).value || ''; return tdDiktKesz(); }
    if(a === 'meg'){ Object.assign(S, { tip: 'fdikt', elozo: S.tet, elozoNyers: S.nyers, szov: '', koz: '', t0: Date.now() }); return tdDiktStart(); }
    if(a === 'egyben'){ const x = tdErtelmez(S.nyers); stRZar(); return tdMentUjak([{ ...x, n: (S.nyers[0] || '').toUpperCase() + S.nyers.slice(1, 200), hang: !!S.dikt }]); }
    if(a === 'ment' && S.tip === 'fell'){ const l = S.tet.filter(x => (x.n || '').trim()); stRZar(); if(l.length) tdMentUjak(l); return; }
    if(a === 'ment' && S.tip === 'fszerk'){ const d = await prvBetolt('teendok'), x = d.lista.find(y => y.id === S.x.id), u = S.tet[0]; if(x){ if(x.d && u.d && u.d !== x.d && !x.kesz) x.at = (x.at || 0) + 1; Object.assign(x, { n: (u.n || '').trim() || x.n, d: u.d, ido: u.ido, l: u.l, ism: u.ism, eml: u.eml, p: u.p || 0, zas: !!u.zas, megj: (u.megj || '').trim() }); prvMent('teendok'); } stRZar(); return renderTeendok(); }
    if(a === 'torol'){ const d = await prvBetolt('teendok'), i = d.lista.findIndex(y => y.id === S.x.id); if(i < 0) return stRZar(); const [x] = d.lista.splice(i, 1); prvMent('teendok'); stRZar(); renderTeendok();
        stRToast('Feladat törölve', x.n, () => { d.lista.splice(i, 0, x); prvMent('teendok'); renderTeendok(); }); }
});
document.addEventListener('input', e => { const S = stR; if(!S || !S.tet) return; const n = e.target.dataset && e.target.dataset.tdn; if(n != null) S.tet[+n].n = e.target.value; const m = e.target.dataset && e.target.dataset.tdm; if(m != null) S.tet[+m].megj = e.target.value; });
document.addEventListener('change', e => { const S = stR; if(!S || !S.tet) return; const ds = e.target.dataset || {};
    if(ds.tdfd != null){ S.tet[+ds.tdfd].d = e.target.value; stRRajz(); }
    if(ds.tdfi != null){ const x = S.tet[+ds.tdfi]; x.ido = e.target.value; if(x.ido){ x.eml = true; if(!x.d) x.d = tdMa(); } stRRajz(); } });
// a lista mikrofonja nyomva tartva is diktál (elengedve kész)
(function(){ let t = 0, tartva = false;
    document.addEventListener('pointerdown', e => { if(!e.target.closest('#tdBody [data-tdmic]')) return; tartva = false; clearTimeout(t);
        t = setTimeout(async () => { tartva = true; await stRogNyit('fdikt', { szov: '', tartva: true }); tdDiktStart(); }, 380); }, true);
    const fel = () => { clearTimeout(t); if(tartva && stR && stR.tip === 'fdikt' && stR.tartva){ stR.tartva = false; stR.vege = true; if(stRDiktR) stRDiktR._leall(); else tdDiktKesz(); } };
    document.addEventListener('pointerup', fel, true); document.addEventListener('pointercancel', fel, true);
    document.addEventListener('click', e => { if(tartva && e.target.closest('#tdBody [data-tdmic]')){ tartva = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
})();
// ===== Hangjegyzet: a ＋ hosszú nyomására rögtön felvesz; elengedve ment, balra húzva elvet, felfelé húzva rögzül =====
const ST_HANG_TIP = { feladat: 'Teendő', bevas: 'Bevásárlás', otlet: 'Ötletek', jegyzet: 'Jegyzet' };
const stHangIdo = mp => { const m = mp != null ? mp : stR && stR.t0 ? Math.floor(((stR.rec ? Date.now() : stR.tStop || Date.now()) - stR.t0) / 1000) : 0; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
async function stHangNyit(tartva){
    await stRogNyit('hang', { tart: !!tartva, lock: false, rec: false, vegl: '', koz: '', tetelek: [] });
    stHangStart();
}
function stHangStart(){
    const S = stR; if(!S || S.tip !== 'hang') return;
    S.hiba = ''; S.t0 = S.t0 || Date.now();
    const r = stRDiktInd(v => { if(stR !== S) return; S.rec = false; S.tStop = Date.now(); if(S.vege) stHangKesz(); else stRRajz(); },
        (v, koz) => { if(stR !== S) return; S.vegl = v; S.koz = koz; const p = document.querySelector('#stRog .hangk .szov'); if(p) p.innerHTML = `<b>${esc(v)}</b> <span>${esc(koz)}</span>`; },
        err => { if(stR !== S) return; S.rec = false; S.tart = false; S.hiba = err === 'nincs' ? 'Ezen a böngészőn nincs beszédfelismerés – írd be inkább jegyzetként.' : err === 'not-allowed' ? 'Koppints a mikrofonra (és engedélyezd), hogy elinduljon.' : 'Nem sikerült elindítani a felvételt.'; stRRajz(); });
    if(r){ S.rec = true; S.t0 = Date.now(); clearInterval(S.tick); S.tick = setInterval(() => { const o = document.querySelector('#stRog .hangk .ido'); if(o && stR === S) o.innerHTML = `<i></i>${S.rec ? 'Felvétel' : 'Szünet'} · ${stHangIdo()}`; else clearInterval(S.tick); }, 300); }
    stRRajz();
}
function stHangVeg(){ const S = stR; if(!S || S.tip !== 'hang') return; S.vege = true; S.hossz = Math.floor((Date.now() - (S.t0 || Date.now())) / 1000); if(stRDiktR) stRDiktR._leall(); else stHangKesz(); }
function stHangElvet(){ const S = stR; if(!S) return; clearInterval(S.tick); stRDiktStop(); stRZar(); stRToast('Hangjegyzet elvetve', ''); }
function stHangKesz(){
    const S = stR; if(!S || S.tip !== 'hang') return; clearInterval(S.tick);
    const t = [S.vegl, S.koz].filter(Boolean).join(' ').trim(); S.vegl = t; S.koz = '';
    if(!t){ S.vege = false; S.rec = false; S.tart = false; S.hiba = 'Nem hallottam semmit. Koppints a mikrofonra, és próbáld újra.'; return stRRajz(); }
    S.tetelek = stHangBont(t).map(x => ({ ...x, on: true })); S.lep = 1; stRRajz();
}
// az átirat tételekre bontása és besorolása (teendő · bevásárlás · ötlet · jegyzet)
function stHangBont(t){
    const NAGY = x => x ? x[0].toUpperCase() + x.slice(1) : x;
    const BEV = /\b(vegyek|vegyünk|vennem|venni|vásárol|bevásárl|tej|tojás|kenyér|kenyeret|vaj|sajt|felvágott|zöldség|gyümölcs|alma|banán|krumpli|hagyma|liszt|cukor|só|rizs|tészta|hús|csirke|kávé|tea|ásványvíz|wc-papír|mosószer|fogkrém|sampon)/i;
    const FEL = /\b(hív|felhív|intéz|elintéz|fizet|befizet|foglal|időpont|emlékeztess|ne felejt|el kell|meg kell|kell\b|küld|írjak|írj|szólj|beszél|holnap|holnapután|hétfő|kedd|szerda|csütörtök|péntek|szombat|vasárnap|\d{1,2}(:\d{2})?\s*(óra|kor))/i;
    const reszek = t.replace(/\s+/g, ' ').split(/(?<=[.!?;])\s+|,?\s+(?:és|aztán|meg|ja,? és|ja)\s+(?=(?:vegyek|vegyünk|hívjam|hívd|intézzem|ne felejtsem|kell|ötlet|írjak|küldjek|nézzem|fizessem|foglaljak|emlékeztess)\b)|,\s*(?:ja,?\s*)?(?:és\s+)?(?=ötlet)/i).map(x => (x || '').trim().replace(/^[,;.\s]+|[,;.\s]+$/g, '')).filter(x => x && x.length > 1 && !/^(ja|és|meg|aztán|szóval|oké|na|hát|még)$/i.test(x));
    return reszek.map(r => {
        if(/ötlet/i.test(r)){ const c = r.replace(/^.*?ötlet(?:em)?\s*(?:a|az|:)?\s*/i, '') || r; return { tip: 'otlet', cim: 'Ötlet · ' + c.slice(0, 64) + (c.length > 64 ? '…' : ''), al: 'jegyzet', szov: c }; }
        if(BEV.test(r) && !/\bhív/i.test(r)){
            const l = r.replace(/^.*?\b(vegyek|vegyünk|vennem kell|venni kell|vásárolj?ak|bevásárolni)\b\s*(még\s+)?/i, '').split(/\s*(?:,|\bmeg\b|\bés\b)\s*/).map(x => x.trim()).filter(Boolean)
                .map(w => w.split(' ').map(s => /[aeoö]t$/i.test(s) && s.length > 4 ? s.slice(0, -2) : /([áéóőúűaeiou]|[szlrnj])t$/i.test(s) && s.length > 3 ? s.slice(0, -1) : s).join(' '));
            return { tip: 'bevas', cim: NAGY(l.join(', ')), al: `${l.length} tétel`, lista: l };
        }
        if(FEL.test(r)){ const ido = (r.match(/\b(holnapután|holnap|ma|hétfő|kedd|szerda|csütörtök|péntek|szombat|vasárnap)\w*/i) || [])[0], ora = (r.match(/\b\d{1,2}(:\d{2})?\b(?=\s*(óra|kor|-kor|-ra))/i) || [])[0];
            return { tip: 'feladat', cim: NAGY(r.replace(/^(holnap|holnapután|ma)\s+/i, '').slice(0, 80)), al: [ido, ora && (ora.includes(':') ? ora : ora + ':00')].filter(Boolean).join(' ') + (ido || ora ? ' · emlékeztető' : 'teendő'), szov: r }; }
        return { tip: 'jegyzet', cim: NAGY(r.slice(0, 70)) + (r.length > 70 ? '…' : ''), al: 'jegyzet', szov: r };
    });
}
async function stHangMent(csak){
    const S = stR; if(!S) return;
    const mappa = (() => { try { return localStorage.getItem('sf_st_jg_mappa') || 'Ötletek'; } catch(_){ return 'Ötletek'; } })();
    const visz = [], hibak = [];
    stRZar();
    const jg = async (cim, body, tag) => { const id = await window.sfJegyzetUj({ title: cim, body, tags: [tag] }); visz.push(() => window.sfJegyzetTorol(id)); };
    try {
        if(csak) await jg(S.vegl.slice(0, 60), S.vegl.length > 60 ? S.vegl : '', mappa);
        else for(const x of S.tetelek.filter(y => y.on)){
            try {
                if(x.tip === 'feladat'){ const ujak = await tdMentUjak(tdBont(x.szov || x.cim).map(y => ({ ...y, hang: true })), ''); document.getElementById('stRToast')?.remove(); const d = PRV.teendok; visz.push(async () => { const ids = new Set(ujak.map(y => y.id)); d.lista = d.lista.filter(y => !ids.has(y.id)); prvMent('teendok'); if(prvLap('teendok')) renderTeendok(); }); }
                else if(x.tip === 'bevas') await jg('Bevásárlás · ' + pzNapCim(ezMa()), (x.lista || [x.cim]).map(y => '- ' + y).join('\n'), 'Bevásárlás');
                else if(x.tip === 'otlet') await jg(x.cim, x.szov && x.szov !== x.cim ? x.szov : '', 'Ötletek');
                else if(x.tip === 'feladat') await jg(x.cim, '', 'Teendők');
                else await jg(x.cim, x.szov && x.szov !== x.cim ? x.szov : '', mappa);
            } catch(err){ hibak.push(x.cim); }
        }
    } catch(err){ hibak.push('jegyzet'); }
    const n = visz.length;
    stRToast(hibak.length ? `${n} mentve, ${hibak.length} nem sikerült` : n === 1 ? 'Mentve' : `${n} tétel mentve`, csak ? mappa : [...new Set(S.tetelek.filter(y => y.on).map(y => ST_HANG_TIP[y.tip]))].join(' · '), n ? async () => { for(const f of visz) try { await f(); } catch(_){} } : null);
}
document.addEventListener('click', e => {
    const S = stR; if(!S || S.tip !== 'hang' || !e.target.closest('#stRog')) return;
    const b = e.target.closest('[data-sthang]'), on = e.target.closest('[data-sthangon]'), tp = e.target.closest('[data-sthangtip]');
    if(on){ const x = S.tetelek[+on.dataset.sthangon]; x.on = !x.on; return stRRajz(); }
    if(tp){ const x = S.tetelek[+tp.dataset.sthangtip], k = Object.keys(ST_HANG_TIP); x.tip = k[(k.indexOf(x.tip) + 1) % k.length]; if(x.tip === 'bevas' && !x.lista) x.lista = [x.cim]; return stRRajz(); }
    if(!b) return; const a = b.dataset.sthang;
    if(a === 'elvet') return stHangElvet();
    if(a === 'mic'){ if(S.rec) return stHangVeg(); S.tart = false; S.lock = true; return stHangStart(); }
    if(a === 'lock'){ S.lock = true; return stRRajz(); }
    if(a === 'kesz') return S.rec ? stHangVeg() : stHangKesz();
    if(a === 'szoveg'){ S.szovNyit = !S.szovNyit; return stRRajz(); }
    if(a === 'csak') return stHangMent(true);
    if(a === 'ment') return stHangMent(false);
});
// tartott nyomás közben: elengedés = mentés, balra húzás = elvetés, felfelé húzás = rögzítés (elengedhető)
(function(){
    let x0 = 0, y0 = 0;
    document.addEventListener('pointerdown', e => { if(e.target.closest('#szGomb')){ x0 = e.clientX; y0 = e.clientY; } }, true);
    document.addEventListener('pointermove', e => { const S = stR; if(!S || S.tip !== 'hang' || !S.tart || S.lock) return;
        const dx = e.clientX - x0, dy = e.clientY - y0;
        if(dx < -80){ S.tart = false; stHangElvet(); } else if(dy < -80){ S.lock = true; stRRajz(); } }, true);
    const fel = () => { const S = stR; if(!S || S.tip !== 'hang' || !S.tart) return; S.tart = false; if(S.lock) return stRRajz(); stHangVeg(); };
    document.addEventListener('pointerup', fel, true); document.addEventListener('pointercancel', fel, true);
})();
function stRUtan(){ try { if(typeof prvFrissit === 'function') prvFrissit(); const pg = document.getElementById('page-penzugyek'); if(pg && !pg.hidden) pzFrissit(); if(prvLap && prvLap('edzes')) renderEdz(); } catch(_){} }
async function stRViz(){
    stRZar(true);
    await nlEv(ezMa().slice(0, 4)).catch(() => null); maEgValt('viz', 1);
    const v = nlNapViz(ezMa());
    stRToast('Víz rögzítve', `${v} / ${NL_VIZ_CEL} pohár ma`, async () => { maEgValt('viz', -1); });
    if(prvLap('privma')) renderPrivMa();
}
async function stRIsmetel(){
    const x = stRIsm(); if(!x) return;
    if(x.tip === 'koltes'){ stR = { tip: 'koltes', ...x.t, o: x.t.o, d: pzMaStr(), megj: '' }; await Promise.all([pzLoadKat(), pzLoadTorzs(), pzLoadTranz(pzMaHo())]).catch(() => null); return stRMent(); }
    if(x.tip === 'edzes'){ stR = { tip: 'edzes', ...x.t, erz: 'jo', megj: '' }; await Promise.all([ezBetolt('torzs'), ezEvekBetolt(ezMa())]).catch(() => null); return stRMent(); }
}
// --- események ---
document.addEventListener('click', async e => {
    const ov = document.getElementById('stRog'); if(!ov || !ov.contains(e.target) || !stR) return;
    const S = stR, g = sel => e.target.closest(sel); let b;
    if(e.target === ov || g('[data-strzar]')) return stRZar();
    if(g('[data-strvissza-l]')){ S.lep = Math.max(0, S.lep - 1); S.nyit = ''; return stRRajz(); }
    if((b = g('[data-strtip]'))){ const t = b.dataset.strtip; return t === 'viz' ? stRViz() : stRogNyit(t); }
    if((b = g('[data-strmod]'))) return stRModul(b.dataset.strmod);
    if((b = g('[data-strirany]'))){ const t = b.dataset.strirany; if(t !== S.tip){ S.tip = t; if(t === 'bevetel' && S.k && !pzKatOf('bev', S.k)) S.k = ''; } return stRRajz(); }
    if(g('[data-strism]')){ stRZar(true); return stRIsmetel(); }
    if(g('[data-stredzism]')){ const ut = stREdzUtolso(); if(ut){ Object.assign(S, { sport: ut.sport, fok: ut.fok, perc: ut.perc }); return stRMent(); } }
    if((b = g('[data-strbill]'))){ const v = b.dataset.strbill; S.o = v === '⌫' ? String(S.o || '').slice(0, -1) : (String(S.o || '') + v).replace(/^0+/, '').slice(0, 10); return stRRajz(); }
    if((b = g('[data-stract]'))){ const a = b.dataset.stract;
        if(a === 'ment') return stRMent();
        if(a === 'tov'){ if(S.tip === 'naplo' && S.lep === 2) return stRMent(); S.lep++; S.nyit = (S.tip === 'koltes' && S.lep === 2 && !S.k) ? 'k' : ''; stRRajz(); if(S.tip === 'koltes' && S.lep === 1) setTimeout(() => document.getElementById('stRHol')?.focus(), 60); return; } }
    if((b = g('[data-strhol]'))){ const n = b.dataset.strhol; S.m = n; S.ker = '';
        const t = Object.values(pzTranz).flat().filter(x => x && x.t === 'ki' && x.m && pzNorm(pzNevTiszta(x.m)) === pzNorm(n)).sort((a, c) => String(c.d).localeCompare(String(a.d)))[0];
        if(t){ if(t.k && pzKatOf('ki', t.k)){ S.k = t.k; S.a = t.a || ''; } if(t.p && pzTarcaOf(t.p)) S.p = t.p; }
        return stRRajz(); }
    if((b = g('[data-strnyit]'))){ S.nyit = S.nyit === b.dataset.strnyit ? '' : b.dataset.strnyit; stRRajz(); if(S.nyit === 'm') setTimeout(() => document.getElementById('stRMegj')?.focus(), 40); return; }
    if((b = g('[data-strk]'))){ S.k = b.dataset.strk; S.a = ''; const kk = pzKatOf(S.tip === 'bevetel' ? 'bev' : 'ki', S.k); if(!(kk && (kk.al || []).length) && S.tip === 'koltes') S.nyit = '';
        const t0 = document.querySelector('#stRog .tart'), sc = t0 ? t0.scrollTop : 0; stRRajz();
        const t = document.querySelector('#stRog .tart'), al = t && t.querySelector('.alkat');
        if(t){ t.scrollTop = sc; if(al) requestAnimationFrame(() => t.scrollTo({ top: al.offsetTop - t.offsetTop - 8, behavior: 'smooth' })); }
        return; }
    if((b = g('[data-stra]'))){ S.a = b.dataset.stra; S.nyit = ''; return stRRajz(); }
    if((b = g('[data-strp]'))){ S.p = b.dataset.strp; if(S.tip === 'koltes') S.nyit = ''; return stRRajz(); }
    if((b = g('[data-strd]'))){ S.d = b.dataset.strd; if(S.tip === 'koltes') S.nyit = ''; return stRRajz(); }
    if((b = g('[data-strsp]'))){ S.sport = b.dataset.strsp; S.fok = ''; return stRRajz(); }
    if((b = g('[data-strfok]'))){ S.fok = S.fok === b.dataset.strfok ? '' : b.dataset.strfok; return stRRajz(); }
    if((b = g('[data-strerz]'))){ S.erz = b.dataset.strerz; return stRRajz(); }
    if((b = g('[data-strlep]'))){ const [m, d] = b.dataset.strlep.split('|'), n = +d;
        if(m === 'perc') S.perc = Math.max(5, Math.min(600, S.perc + n * 5));
        if(m === 'alv'){ S.alv = Math.max(30, Math.min(16 * 60, S.alv + n * 10)); S.ido = false; S.idoNy = false; }
        if(m === 'kg') S.kg = Math.max(20, Math.min(400, Math.round((S.kg + n * .1) * 10) / 10));
        return stRRajz(); }
    if((b = g('[data-strq]'))){ S.q = +b.dataset.strq; return stRRajz(); }
    if(g('[data-stralvido]')){ S.idoNy = !S.idoNy; return stRRajz(); }
    if(g('[data-stralvonb]')){ try { localStorage.setItem('stoa_alv_onb', '1'); } catch(_){} return stRRajz(); }
    if(g('[data-strehgy]')){ S.ehgy = !S.ehgy; return stRRajz(); }
    if(g('[data-strmegj]')){ const v = prompt('Jegyzet:', S.megj || ''); if(v != null){ S.megj = v.trim(); stRRajz(); } return; }
    if((b = g('[data-strsz]'))){ szValt(S.sz, b.dataset.strsz, ma0()); stRRajz(); try { if(navigator.vibrate) navigator.vibrate(8); } catch(_){} return; }
    if((b = g('[data-strh]'))){ S.h = +b.dataset.strh; S.lep = 1; return stRRajz(); }
    if((b = g('[data-strkt]'))){ S.kt = b.dataset.strkt; return stRRajz(); }
    if((b = g('[data-strszk]'))){ const k = b.dataset.strszk; S.kat = S.kat.includes(k) ? S.kat.filter(x => x !== k) : [...S.kat, k]; S.al = S.al.filter(a => S.kat.includes(a.split('|')[0])); return stRRajz(); }
    if((b = g('[data-strsza]'))){ const a = b.dataset.strsza; S.al = S.al.includes(a) ? S.al.filter(x => x !== a) : [...S.al, a]; return stRRajz(); }
    if(g('[data-strszmind]')){ S.mind = true; return stRRajz(); }
    if((b = g('[data-strszp]'))){ S.p = S.p === b.dataset.strszp ? '' : b.dataset.strszp; return stRRajz(); }
    if(g('[data-strszalap]')){ S.kt = 'mind'; S.kat = []; S.al = []; S.p = ''; return stRRajz(); }
    if((b = g('[data-strhat]'))){ S.hat = b.dataset.strhat; return stRRajz(); }
    if((b = g('[data-strev]'))){ S.ev += +b.dataset.strev; return stRRajz(); }
    if((b = g('[data-strho]'))){ pzTHo = b.dataset.strho; pzKerHat = 'ho'; stRZar(); pzFrissit(); return; }
    if((b = g('[data-strnez]'))){ pzStNaptar = b.dataset.strnez === 'naptar'; if(pzStNaptar) pzKerHat = 'ho'; if(!pzStNaptar) pzStNap = ''; stRZar(); renderPzNaplo(); return; }
    if((b = g('[data-strkez]'))){ const k = b.dataset.strkez; stRZar();
        if(k === 'kat') pzKatModal(); else if(k === 'szab') Promise.all([pzLoadKat(), pzLoadTorzs()]).then(pzSzabalyModal); else if(k === 'ikon') pzIkonModal();
        else if(k === 'imp') window.pzOpenTranzImport && window.pzOpenTranzImport(); else if(k === 'dupla') pzOpenDuplaKereso(); else if(k === 'tg') pzCimkeOsszesito('');
        return; }
    if((b = g('[data-strcs]'))){ const k = b.dataset.strcs; S.nyitCs = S.nyitCs === k ? '' : k; return stRRajz(); }
    if((b = g('[data-strtev]'))){ const id = b.dataset.strtev; S.tev = S.tev.includes(id) ? S.tev.filter(x => x !== id) : [...S.tev, id]; return stRRajz(); }
    if((b = g('[data-strq2]'))){ const t = document.getElementById('stRMegj'); if(t){ t.value = (t.value ? t.value.trimEnd() + '\n' : '') + b.dataset.strq2 + ' '; S.megj = t.value; t.focus(); } return; }
    if((b = g('[data-strcimke]'))){ S.cimke = b.dataset.strcimke; return stRRajz(); }
    if(g('[data-strcimkeuj]')){ const v = (prompt('Új gyűjtemény neve:') || '').trim(); if(v){ S.cimke = v; S.u = (document.getElementById('stRLink') || {}).value || S.u; S.mt.lista = [...(S.mt.lista || []), { t: [v] }]; stRRajz(); } return; }
    if((b = g('[data-strido]'))){ S.ido = b.dataset.strido; S.n = (document.getElementById('stREsN') || {}).value ?? S.n; return stRRajz(); }
    if(g('[data-strelore]')){ const L = [0, 1, 3, 7]; S.elore = L[(L.indexOf(S.elore) + 1) % L.length]; return stRRajz(); }
    if(g('[data-strism2]')){ S.ism = !S.ism; return stRRajz(); }
});
const ma0 = () => ezMa();
// Billentyűzet: a látható terület (visualViewport) aljára igazítjuk a panelt, és a magasságát hozzá szabjuk
(function(){
    const vv = window.visualViewport; if(!vv) return;
    const igazit = () => { const ov = document.getElementById('stRog'); if(!ov) return;
        const kb = window.innerHeight - vv.height > 120;
        ov.classList.toggle('kb', kb);
        if(kb){ ov.style.top = vv.offsetTop + 'px'; ov.style.height = vv.height + 'px'; ov.style.bottom = 'auto'; }
        else { ov.style.top = ''; ov.style.height = ''; ov.style.bottom = ''; }
        const f = document.activeElement; if(kb && f && ov.contains(f) && f.scrollIntoView) setTimeout(() => f.scrollIntoView({ block: 'nearest' }), 30);
    };
    vv.addEventListener('resize', igazit); vv.addEventListener('scroll', igazit);
    document.addEventListener('focusin', () => setTimeout(igazit, 60)); document.addEventListener('focusout', () => setTimeout(igazit, 120));
})();
document.addEventListener('input', e => {
    if(!stR) return;
    if(e.target.id === 'stRHol'){ stR.ker = e.target.value; stR.m = e.target.value.trim(); const j = document.getElementById('stRJav'); if(j) j.innerHTML = stRJavHtml(stRHolJavas()); }
    if(e.target.id === 'stRMegj') stR.megj = e.target.value;
    if(e.target.id === 'stREsN') stR.n = e.target.value;
    if(e.target.id === 'stRLink') stR.u = e.target.value;
});
document.addEventListener('change', e => { if(stR && (e.target.id === 'stRLe' || e.target.id === 'stRFel') && e.target.value){ stR[e.target.id === 'stRLe' ? 'le' : 'fel'] = e.target.value; stR.ido = true; stR.alv = stRAlvPerc(stR.le, stR.fel); stRRajz(); } });
document.addEventListener('input', e => { if(stR && e.target.id === 'stRQ'){ const elso = stR.q == null; stR.q = +e.target.value; if(elso){ stRRajz(); return; } const o = nlAlvMOszt(stR.q), b = e.target.closest('.alvq').querySelector('.f b'); b.textContent = `${stR.q}% · ${nlAlvMSzo(stR.q)}`; b.className = 'q-' + o; e.target.className = 'q-' + o; const m = document.querySelector('#stRog [data-stract="ment"]'); if(m) m.disabled = false; } });
document.addEventListener('change', e => { if(stR && (e.target.id === 'stRTol' || e.target.id === 'stRIg') && e.target.value){ stR[e.target.id === 'stRTol' ? 'tol' : 'ig'] = e.target.value; } });
document.addEventListener('change', e => { if(stR && e.target.id === 'stRDat' && e.target.value){ stR.d = e.target.value; stR.n = (document.getElementById('stREsN') || {}).value ?? stR.n; if(stR.tip === 'koltes') stR.nyit = ''; stRRajz(); } });
document.addEventListener('keydown', e => {
    if(!stR || !document.getElementById('stRog')) return;
    if(e.key === 'Escape') return stRZar();
    if(stR.lep === 0 && ['koltes', 'bevetel'].includes(stR.tip) && !/INPUT|TEXTAREA/.test(e.target.tagName)){
        if(/^[0-9]$/.test(e.key)){ stR.o = (String(stR.o || '') + e.key).replace(/^0+/, '').slice(0, 10); stRRajz(); }
        else if(e.key === 'Backspace'){ stR.o = String(stR.o || '').slice(0, -1); stRRajz(); }
        else if(e.key === 'Enter' && +stR.o){ stR.lep = 1; stRRajz(); }
    }
    if(e.target.id === 'stRHol' && e.key === 'Enter'){ e.preventDefault(); const b = document.querySelector('#stRJav [data-strhol]'); if(b) b.click(); }
});
// ===== Stoa illusztráció (szem-design/handoff/illu.dc.html): színes formák + Lucide ikon egy körben =====
// mod: 'jelenet' (Ikon-jelenet, alap) | 'matrica'; tone: 'a' (kék) | 'a2' (korall); seed: 0–3 az elrendezés.
const STOA_ILLU_ARR = [
    [[0, .14, .7, .7, '999px', 0], [.58, 0, .36, .36, '999px', 1], [.4, .68, .54, .22, '999px', 2, -18], [.1, .06, .12, .12, '999px', 2]],
    [[.08, .2, .84, .62, '50% 50% 42% 42% / 62% 62% 38% 38%', 0], [0, 0, .34, .34, '999px', 1], [.66, .62, .3, .3, '999px', 2], [.72, .1, .1, .1, '999px', 2]],
    [[.04, .22, .6, .6, '999px', 0], [.38, .08, .56, .56, '999px', 3], [.64, .56, .18, .42, '999px', 2], [.16, .8, .12, .12, '999px', 1]],
    [[.14, .12, .72, .86, '999px 999px 22% 22%', 0], [.6, 0, .32, .32, '999px', 2], [0, .68, .5, .18, '999px', 1, 12], [.8, .7, .1, .1, '999px', 1]]];
const STOA_ILLU_MATR = [[.16, .2, .7, .7, '28%', 2, 8], [.1, .1, .7, .7, '28%', 4, -6, 'inset 0 0 0 3px var(--oc-tx)'], [.74, .02, .16, .16, '999px', 1]];
window.stoaIllu = function(ik, o = {}){
    const size = o.size || 92, seed = (o.seed || 0) % 4, a2 = o.tone === 'a2', matr = o.mod === 'matrica';
    const C = a2 ? ['var(--oc-ac2-200)', 'var(--oc-ac300)', 'var(--oc-ac2)', 'var(--oc-ac2-100)', 'var(--oc-bg)']
                 : ['var(--oc-ac200)', 'var(--oc-ac2-3)', 'var(--oc-ac)', 'var(--oc-ac100)', 'var(--oc-bg)'];
    const pct = v => Math.round(v * 100) + '%';
    const formak = (matr ? STOA_ILLU_MATR : STOA_ILLU_ARR[seed]).map(([x, y, w, h, r, c, rot, b]) =>
        `<i style="left:${pct(x)};top:${pct(y)};width:${pct(w)};height:${pct(h)};border-radius:${r};background:${C[c]};${rot ? `transform:rotate(${rot}deg);` : ''}${b ? `box-shadow:${b};` : ''}"></i>`).join('');
    const svg = (window.LUCIDE && window.LUCIDE[ik]) || ik || '';
    const isz = Math.round(size * (matr ? .32 : .26));
    return `<span class="st-illu${matr ? ' matr' : ''}${a2 ? ' a2' : ''}" style="width:${size}px;height:${size}px" aria-hidden="true">${formak}<span class="d"><svg viewBox="0 0 24 24" width="${isz}" height="${isz}">${svg}</svg></span></span>`;
};
// ===================== MA (privát kezdőlap) =====================
// Mai szokások listaként: elöl a hátralévők, a végén (halványan) a kész ma; soronként pipa, név, sorozat.
function maSzokSorok(sz, l, ma){
    // gyűrűk: szokásonként egy kör (4 fér el egy sorban, a többi oldalra húzható) + az elmúlt 7 nap csíkja
    const all = szNapiAllas(sz, ma), db = all.kesz, es = all.es;
    const K = 2 * Math.PI * 23, kor = (a, c, h, w) => `<circle cx="27" cy="27" r="23" fill="none" stroke="${h}" stroke-width="${w}"/>${a > 0 ? `<circle cx="27" cy="27" r="23" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(K * Math.min(1, a)).toFixed(1)} ${K.toFixed(1)}" transform="rotate(-90 27 27)"/>` : ''}`;
    const korok = l.map(h => {
        const t = prvTer(h.ter), on = szKesz(sz, h, ma), n = szSorozat(sz, h);
        const al = szHeti(h) ? `${szHetDb(sz, h, ma)}/${h.het} a héten` : n >= 2 ? `${sfIkon('lang', 'sz-lang')} ${n}` : '';
        return `<button type="button" class="ma-szg-g${on ? ' on' : ''}" data-szpipa="${esc(h.id)}" data-sznap="${ma}" aria-pressed="${on}" aria-label="${esc(h.n)}${on ? ' – kész' : ''}" style="--c:${t.c};--b:${t.b}">
            <span class="ma-szg-r"><svg viewBox="0 0 54 54" aria-hidden="true">${kor(on ? 1 : 0, t.c, t.b, 4)}</svg><i>${on ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>' : szIkSvg(h.ik)}</i></span>
            <span class="ma-szg-c">${esc(h.n)}</span><em>${al || '&nbsp;'}</em></button>`;
    }).join('');
    const NAP = ['V', 'H', 'K', 'Sz', 'Cs', 'P', 'Sz'];
    const het = [6, 5, 4, 3, 2, 1, 0].map(i => { const n = ezPlusz(ma, -i), x = szNapiAllas(sz, n), a = x.es ? x.kesz / x.es : 0;
        return `<div class="${i ? '' : 'ma'}">${NAP[new Date(n + 'T12:00').getDay()]}<i><b style="width:${Math.round(a * 100)}%"></b></i></div>`; }).join('');
    // az összesítő gyűrű nem kell: a kártya fölötti napi körök között már ott a szokások állása
    return `<div class="ma-szg-sor">${korok}</div><div class="ma-szg-het">${het}</div>`;
}
async function renderPrivMa(){
    const host = document.getElementById('privMaBody'); if(!host) return;
    if(ezMasNezet()){ host.innerHTML = `<div class="card pv-ures">A Ma oldal privát – ránézés módban nem látszik.</div>`; return; }
    if(!host.innerHTML) host.innerHTML = sfVaz();
    const ma = ezMa(), ho = pzMaHo();
    const [sz, em, , , , , , celok, oiA] = await Promise.all([
        prvBetolt('szokasok'), prvBetolt('emberek'), ezBetolt('torzs'), ezBetolt('strava'), ezEvekBetolt(ma),
        pzLoadKat().catch(() => null), Promise.all([pzLoadTorzs(), pzLoadTranz(ho)]).catch(() => null),
        // a célok összegzése ne tartsa fel a lapot: ha lassú, nélküle rajzolunk, és megérkezéskor frissítünk
        (p => sfVarakozik(p).then(v => v !== null ? v : (p.then(() => sfKesoFrissit()), [])))((window.sfCelokOsszegzes ? window.sfCelokOsszegzes() : Promise.resolve([])).catch(() => [])),
        prvBetolt('onismeret').catch(() => null),
    ]);
    if(!prvLap('privma')) return;
    const dt = new Date(), ora = dt.getHours();
    const nev = (n => /@/.test(n) ? '' : n.split(/\s+/)[0])(((window.sfCurrentUser && (window.sfCurrentUser.name || window.sfCurrentUser.displayName)) || '').trim()) || '';
    const koszon = ora < 10 ? 'Jó reggelt' : ora < 18 ? 'Szép napot' : 'Jó estét';
    // szokások
    // a heti szokások, amelyek a heti célt már elérték (és ma nincsenek pipálva), a sor végére kerülnek
    const szl = szAktiv(sz).filter(h => szEsedekes(h, ma)).map((h, i) => [h, i]).sort((a, b) => szSzamit(sz, b[0], ma) - szSzamit(sz, a[0], ma) || a[1] - b[1]).map(x => x[0]);
    const szAll = szNapiAllas(sz, ma), szKeszDb = szAll.kesz;
    // edzés
    const edz = ezNapLista(ma).filter(e => e.sport !== 'pih'), pih = ezNapLista(ma).some(e => e.sport === 'pih');
    // pénz: keret maradék és a következő napok fix fizetései
    const lista = pzTranz[ho] || [];
    const keretesKat = new Set(pzLista('ki').filter(k => (k.k || 0) > 0).map(k => k.n));
    const keret = pzKeretOssz(), kolt = lista.reduce((s, t) => s + (pzKi(t) && keretesKat.has(t.k || 'Egyéb') ? (t.o || 0) : 0), 0);
    const hossz = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate(), hatra = hossz - dt.getDate() + 1;
    const maradt = keret - kolt;
    const fiz = pzFixek(ho).map(x => ({ ...x, h: pzHatra(x.nap), kesz: !!pzFixTetel(x, ho) })).filter(x => !x.kesz && x.h <= 7).sort((a, b) => a.h - b.h).slice(0, 4);
    // mai költések: a mai kiadás-tételek, és a nap elején elkölthető összeg (a mai keretes költés előtti maradék / hátralévő napok)
    const maTet = lista.filter(t => pzKi(t) && t.d === ma).sort((a, b) => String(b.id).localeCompare(String(a.id)));
    const maOssz = maTet.reduce((a, t) => a + (t.o || 0), 0);
    const maKeretes = maTet.reduce((a, t) => a + (keretesKat.has(t.k || 'Egyéb') ? (t.o || 0) : 0), 0);
    const napiKeret = keret ? Math.max(0, maradt + maKeretes) / hatra : 0;
    const maKoltHtml = `<div class="ma-penz"><b class="${keret && maKeretes > napiKeret ? 'neg' : ''}">${pzFt(maOssz)} Ft</b>
            <span>${maTet.length ? `${maTet.length} tétel ma` : 'Ma még nem rögzítettél költést'}${keret ? ` · a napi kb. <b>${pzFt(napiKeret)} Ft</b>-ból` : ''}</span>
            ${keret ? `<span class="ma-csik"><i style="width:${Math.min(100, napiKeret ? maKeretes / napiKeret * 100 : 0).toFixed(0)}%" class="${maKeretes > napiKeret ? 'tul' : maKeretes > napiKeret * .85 ? 'fig' : ''}"></i></span>` : ''}</div>
        ${maTet.length ? `<div class="ma-lista">${maTet.slice(0, 6).map(t => { const k = pzKatOf('ki', t.k) || {}; return `<button type="button" class="ma-sor ma-sor-g" data-matetel="${esc(t.id)}">${pzTetelIkHtml(t, k, 'pz-a-av') || pzIk(k.i || 'cimke', k.c || 'szurke')}
            <span class="t"><b>${esc(pzNevTiszta(t.m) || t.a || t.k || 'Kiadás')}</b><span>${esc([t.k, t.a].filter(Boolean).join(' › ') || 'Egyéb')}${t.p && pzTarcaOf(t.p) ? ' · ' + esc(pzTarcaOf(t.p).n) : ''}</span></span><span class="o">−${pzFt(t.o)} Ft</span></button>`; }).join('')}
            ${maTet.length > 6 ? `<p class="pv-megj">+${maTet.length - 6} további tétel</p>` : ''}</div>` : ''}
        <button type="button" class="pv-kapsz ma-uj-kolt" data-mauj>+ Költés rögzítése</button>`;
    // napló: mai fókusz (a tegnap esti top 3) és esti zárás
    const nlK = await nlMaAdat().catch(() => null);
    await nlEv(ma.slice(0, 4)).catch(() => null);
    const emlek = await nlEmlekHtml().catch(() => '');
    // olvasás
    const kv = await prvBetolt('konyvek').catch(() => null), kvOlvas = kv ? kvLista(kv).filter(k => k.st === 'olvas').slice(0, 2) : [];
    // események
    const esem = emKozelgo(em).filter(x => x.k.nap <= Math.max(14, x.ev.elore ?? 7)).slice(0, 4);
    // testsúly
    const mer = ezMeresek().slice().sort((a, b) => a.d.localeCompare(b.d)), utM = mer[mer.length - 1];
    const osszesito = [szAll.es ? `${szKeszDb}/${szAll.es} szokás` : '', edz.length ? `${edz.length} edzés` : '', fiz.length ? `${fiz.length} fizetés a héten` : '', esem.length && esem[0].k.nap <= 7 ? `${esem[0].ev.n}: ${emNapSzo(esem[0].k.nap)}` : ''].filter(Boolean);
    const kartya = (cim, lap, belso, cls) => `<section class="card pv-kartya ${cls || ''}"><h4 class="pv-cim">${cim}${lap ? `<button type="button" class="pv-link" data-mamenj="${lap}">${lap === 'szokasok' || lap === 'emberek' || lap === 'konyvek' || lap === 'enaplo' ? 'Mind' : 'Megnyitás'} ›</button>` : ''}</h4>${belso}</section>`;
    const edzHtml = edz.length ? edz.map(e => { const er = ezEr(e, ma);
        return `<div class="ma-edz">${ezIk(e.sport)}<span class="t"><b>${e.ido ? `<em class="ezw-ido">${esc(e.ido)}</em>` : ''}${esc(e.n)}</b><span>${esc(ezCel(e))}</span></span>
            ${er.a === 'terv' ? `<button type="button" class="pv-kapsz" data-maedzok="${esc(e.id)}">Kész ✓</button>` : `<span class="ez-pill ez-st-${er.a}">${ezAllCim(er)}</span>`}</div>`; }).join('')
        : `<p class="pv-megj">${pih ? 'Pihenőnap – a regeneráció is az edzés része.' : 'Mára nincs betervezett edzés.'}</p>`;
    // A Ma oldal kártyái: azonosító → HTML (üres, ha nincs mit mutatni). A sorrend és a
    // láthatóság a privát beállításokban él (privat/{uid}_beall → ma: { sor:[…], rejt:[…], esti }).
    const nlKartya = nlK ? kartya(nlK.kesz ? 'Mai napló' : 'Esti zárás', 'enaplo', nlK.zaras, 'ma-nl-k') : '';
    // három gyűrű: mai szokások, a heti edzések (H–V), a havi keret felhasználása
    const hetNap = n => { const d = new Date(ma + 'T00:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    let edzHet = 0, edzKesz = 0;
    for(let i = 0; i < 7; i++){ const n = hetNap(i); ezNapLista(n).filter(e => e.sport !== 'pih').forEach(e => { edzHet++; if(['ok', 'resz'].includes(ezEr(e, n).a)) edzKesz++; }); }
    const gyuru = (arany, szin, hatter, fo, al, lap) => { const k = 2 * Math.PI * 22, a = Math.max(0, Math.min(1, arany || 0));
        return `<button type="button" class="ma-gy" data-mamenj="${lap}"><span class="ma-gy-r"><svg viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="22" fill="none" stroke="${hatter}" stroke-width="6"/>
            ${a > 0 ? `<circle cx="27" cy="27" r="22" fill="none" stroke="${szin}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(k * a).toFixed(1)} ${k.toFixed(1)}" transform="rotate(-90 27 27)"/>` : ''}</svg>
            <b>${fo}</b></span><span class="ma-gy-c">${al[0]}</span><span class="ma-gy-a">${al[1]}</span></button>`; };
    const keretArany = keret ? kolt / keret : 0;
    const edzMa = edz.length, edzMaKesz = edz.filter(e => ['ok', 'resz'].includes(ezEr(e, ma).a)).length;
    const nlKesz = !!(nlK && nlK.kesz);
    const rovidFt = n => n >= 10000 ? `${Math.round(n / 1000)}e` : pzFt(n);
    const gyurukHtml = `<section class="card pv-kartya ma-gy-k"><div class="ma-gyuruk">
        ${gyuru(szAll.es ? szKeszDb / szAll.es : 0, '#2f55a4', '#ffffff', szAll.es ? `${szKeszDb}/${szAll.es}` : '—', ['Szokások', szAll.es ? (szKeszDb >= szAll.es ? 'mind kész' : `még ${szAll.es - szKeszDb}`) : 'nincs mára'], 'szokasok')}
        ${gyuru(edzMa ? edzMaKesz / edzMa : (edzHet ? edzKesz / edzHet : 0), '#1d4a60', '#ffffff', edzMa ? `${edzMaKesz}/${edzMa}` : pih ? sfIkon('level') : '—', ['Edzés ma', edzHet ? `héten ${edzKesz}/${edzHet}` : 'nincs terv'], 'edzes')}
        ${gyuru(keretArany, keretArany > 1 ? '#b8513a' : '#c4123a', '#ffffff', rovidFt(maOssz), ['Költés ma', keret ? `keret ${Math.round(keretArany * 100)}%` : 'nincs keret'], 'penzugyek')}
        ${gyuru(nlKesz ? 1 : 0, '#5b8fa8', '#ffffff', nlKesz ? '✓' : '—', ['Napló', nlKesz ? 'megírva' : 'még nincs'], 'enaplo')}</div></section>`;
    const K = {
        gyuruk: gyurukHtml,
        idezet: `<section class="card pv-kartya ma-idezet-k">${maIdezetHtml()}</section>`,
        fokusz: nlK && nlK.fokuszHtml ? kartya('Mai fókusz', '', nlK.fokuszHtml, 'ma-fok-k') : '',
        emlek: emlek ? kartya('Ezen a napon', '', emlek, 'ma-emlek-k') : '',
        szokas: kartya('Mai szokások', 'szokasok', szl.length
            ? `<div class="ma-szl">${maSzokSorok(sz, szl, ma)}</div>`
            : `<p class="pv-megj">Még nincs mára esedékes szokás. <button type="button" class="pv-link" data-mamenj="szokasok">Szokás felvétele ›</button></p>`, 'ma-szok-k'),
        vallalas: (h => h ? kartya(`Havi vállalások<span class="pv-szam">${(v => `${v.filter(([k]) => oiVallKesz(oiVallHo(oiA, ma.slice(0, 7)), ma, k)).length} / ${v.length}`)(OI_VALL.filter(([k]) => (oiVallHo(oiA, ma.slice(0, 7)).v || {})[k]))}</span>`, '', `<div data-mavall>${h}</div><button type="button" class="pv-link ma-vall-l" data-oivugr>Havi áttekintés ›</button>`, 'ma-vall-k') : '')(oiA ? oiVallMaHtml(oiA) : ''),
        edzes: kartya('Mai edzés', 'edzes', edzHtml, 'ma-edz-k'),
        penz: kartya('Pénz', 'penzugyek', `${keret ? `<div class="ma-penz"><b class="${maradt < 0 ? 'neg' : ''}">${maradt < 0 ? '−' : ''}${pzFt(Math.abs(maradt))} Ft</b><span>${maradt < 0 ? 'túllépés a havi keretekben' : `maradt a havi keretekből · kb. <b>${pzFt(Math.max(0, maradt) / hatra)} Ft</b> naponta`}</span>
                <span class="ma-csik"><i style="width:${Math.min(100, keret ? kolt / keret * 100 : 0).toFixed(0)}%" class="${kolt > keret ? 'tul' : kolt > keret * .85 ? 'fig' : ''}"></i></span></div>` : '<p class="pv-megj">Nincs beállított havi keret.</p>'}
            ${fiz.length ? `<div class="ma-lista">${fiz.map(x => `<div class="ma-sor">${(pzNevLogo(x.n, 'pz-ikon') || pzIk(x.ik, x.c))}<span class="t"><b>${esc(x.n)}</b><span>${pzHatraSzo(x.h)}</span></span><span class="o">${pzFt(x.o)} Ft</span></div>`).join('')}</div>` : ''}`),
        kolt: kartya('Mai költések', 'penzugyek', maKoltHtml, 'ma-kolt-k'),
        olvas: kvOlvas.length ? kartya('Olvasás', 'konyvek', kvOlvas.map(kvOlvasKartya).join(''), 'ma-kv-k') : '',
        naplo: nlKartya,
        celok: kartya('Célok, amiken dolgozol', 'celok', celok.length ? `<div class="ma-lista">${celok.slice(0, 4).map(c => `<div class="ma-sor"><span class="ma-ter" style="--c:${c.szin};--b:${c.hat}">${c.ikon || ''}</span>
                <span class="t"><b>${esc(c.name)}</b><span>${esc(c.terNev)}${c.due ? ' · ' + esc(c.dueSzo) : ''}</span>${c.pct != null ? `<span class="ma-csik kicsi"><i style="width:${c.pct}%"></i></span>` : ''}</span>${c.pct != null ? `<span class="o">${c.pct}%</span>` : ''}</div>`).join('')}</div>`
            : '<p class="pv-megj">Nincs folyamatban lévő célod.</p>'),
        esemeny: esem.length ? kartya('Közelgő események', 'emberek', `<div class="ma-lista">${esem.map(x => `<button type="button" class="ma-sor ma-sor-g" data-emszerk="${esc(x.ev.id)}">${emIk(x.ev.t, 'kicsi')}
                <span class="t"><b>${esc(x.ev.n)}</b><span>${esc(emReszl(x.ev, x.k))}</span></span><span class="o${x.k.nap <= 1 ? ' neg' : ''}">${emNapSzo(x.k.nap)}</span></button>`).join('')}</div>`) : '',
        egeszseg: kartya('Egészség', 'egeszseg', `<div class="ma-eg"><div class="ma-eg-host" data-maeghost>${maEgHtml()}</div>
            <div class="ma-eg-t">
                <div class="ma-eg-f"><span class="ma-eg-cim">${sfIkon('merleg')} Testsúly</span><span class="ma-eg-meta">${utM ? (utM.d === ma ? 'ma' : esc(prvDatumSzo(utM.d))) : 'még nincs'}</span></div>
                <div class="ma-eg-lep ma-eg-kozep"><b>${utM ? ezMKg(utM.kg) : '—'}<small> kg</small></b></div>
                <div class="ma-eg-also"><label class="ma-suly-in"><input type="text" inputmode="decimal" data-ezm="kg" placeholder="mai súly" aria-label="Mai testsúly (kg)"><button type="button" data-mamer>Mentés</button></label></div></div></div>`, 'ma-eg-k'),
    };
    const stoaMa = !!(window.stoaAktiv && window.stoaAktiv());
    { const edzN = edz.filter(e => !['ok', 'resz'].includes(ezEr(e, ma).a)).length;
      window.stMaAdat = { nev, hatra: Math.max(0, szAll.es - szKeszDb) + edzN, viz: nlNapViz(ma), kg: utM ? ezMKg(utM.kg) : null, kgMa: !!(utM && utM.d === ma), kolt: maOssz };
      setTimeout(() => window.stFejFrissit && window.stFejFrissit(), 0); }
    if(stoaMa){
        // 4 csempe: Szokások · Víz · Ma elköltve · Testsúly
        const viz = nlNapViz(ma);
        K.gyuruk = `<section class="card pv-kartya st-ma-csempek"><div class="st-ma-cs">
            <button type="button" class="${szAll.es && szKeszDb < szAll.es ? 'a2' : ''}" data-mamenj="szokasok"><span class="c">Szokások</span><b>${szAll.es ? `${szKeszDb} / ${szAll.es}` : '—'}</b></button>
            <button type="button" data-mastviz aria-label="Egy pohár víz hozzáadása"><span class="c">Víz</span><b>${viz} pohár</b><em>+1 pohár</em></button>
            <button type="button" data-mamenj="penzugyek"><span class="c">Ma elköltve</span><b>${pzFt(maOssz)} Ft</b></button>
            <button type="button" data-mamenj="egeszseg"><span class="c">Testsúly</span><b>${utM ? ezMKg(utM.kg) + ' kg' : '—'}</b></button></div></section>`;
        // szokások: pirula sorok – gyűrűs pipa, név, sorozat
        const szSor = szl.map(h => { const on = szKesz(sz, h, ma), n = szSorozat(sz, h);
            return `<button type="button" class="st-ma-szs${on ? ' on' : ''}" data-szpipa="${esc(h.id)}" data-sznap="${ma}" aria-pressed="${on}">
                <i>${on ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>' : ''}</i><span>${esc(h.n)}</span><em>${szHeti(h) ? `${szHetDb(sz, h, ma)}/${h.het} a héten` : n >= 1 ? n + ' nap' : ''}</em></button>`; });
        K.szokas = `<section class="card pv-kartya st-ma-szok"><div class="st-ma-fej"><h3>Szokások</h3><button type="button" data-mamenj="szokasok">Mind (${szl.length})</button></div>
            ${szl.length ? `<div class="st-ma-szl">${szSor.slice(0, 5).join('')}</div>` : `<p class="pv-megj">Még nincs mára esedékes szokás.</p>`}</section>`;
        // mai edzés: kicker, cím, meta, gombok
        K.edzes = `<section class="card pv-kartya st-ma-edz"><span class="k">Mai edzés</span>${edz.length ? edz.slice(0, 2).map(e => { const er = ezEr(e, ma);
            return `<div class="t"><b>${esc(e.n)}</b><span>${esc([e.ido, ezCel(e)].filter(Boolean).join(' · '))}</span></div>
                <div class="g">${er.a === 'terv' ? `<button type="button" class="p" data-mamenj="edzes">Edzés indítása</button>${ezStravaKapcs() ? `<button type="button" data-mastrava="${esc(e.id)}">Strava ellenőrzés</button>` : `<button type="button" data-maedzok="${esc(e.id)}">Kész</button>`}` : `<span class="kesz">${ezAllCim(er)} ✓</span>`}</div>`; }).join('')
            : `<div class="t"><b>${pih ? 'Pihenőnap' : 'Nincs betervezett edzés'}</b><span>${pih ? 'A regeneráció is az edzés része.' : 'Tervezz egyet az Edzés oldalon.'}</span></div><div class="g"><button type="button" data-mamenj="edzes">Edzés megnyitása</button></div>`}</section>`;
    }
    const mb = maBeall(await prvBetolt('beall').catch(() => ({})));
    if(!prvLap('privma')) return;
    // szerkesztés közben minden kártya látszik (a rejtettek halványan, az épp üresek helykitöltővel)
    let sor = maEdit ? mb.sor.slice() : mb.sor.filter(k => !mb.rejt.includes(k));
    // este (17 óra után), ha még nincs mai bejegyzés, az Esti zárás a lap tetejére kerül (kikapcsolható)
    if(!maEdit && mb.esti && nlK && !nlK.kesz && ora >= 17 && sor.includes('naplo')) sor = ['naplo', ...sor.filter(k => k !== 'naplo')];
    const nevOf = k => (MA_KARTYAK.find(x => x[0] === k) || [k, k])[1];
    if(maEdit) for(const k of sor) if(!K[k]) K[k] = kartya(esc(nevOf(k)), '', '<p class="ma-ures-hely">Most nincs mit mutatni – ha lesz, itt jelenik meg.</p>');
    const lat = sor.filter(k => K[k]);
    // a beállított szélesség (fél / teljes); páratlan számú fél szélességű kártya egymás után →
    // az utolsó teljes szélességű (ne maradjon félárva hely)
    const teljes = new Set(lat.filter(k => mb.meret[k] === 2));
    let fut = [];
    const lezar = () => { if(fut.length % 2) teljes.add(fut[fut.length - 1]); fut = []; };
    for(const k of lat){ if(mb.meret[k] === 2) lezar(); else fut.push(k); }
    lezar();
    const racs = lat.map((k, i) => {
        const rejtett = mb.rejt.includes(k), m = mb.meret[k];
        const bar = maEdit ? `<div class="pz-a-wbar">
                <span class="fogo" title="Húzd">⠿</span><b>${esc(nevOf(k))}</b>
                <button type="button" data-mawfel="${k}" ${i ? '' : 'disabled'} title="Feljebb" aria-label="Feljebb">↑</button>
                <button type="button" data-mawle="${k}" ${i < lat.length - 1 ? '' : 'disabled'} title="Lejjebb" aria-label="Lejjebb">↓</button>
                <span class="pz-a-meretek" role="group" aria-label="Szélesség">${[[1, '½', 'Fél szélesség'], [2, '▬', 'Teljes szélesség']].map(([n, jel, cim]) =>
                    `<button type="button" data-mawmeret="${k}" data-n="${n}" class="${m === n ? 'on' : ''}" title="${cim}" aria-pressed="${m === n}">${jel}</button>`).join('')}</span>
                <button type="button" data-mawrejt="${k}" class="${rejtett ? '' : 'on'}" title="${rejtett ? 'Megjelenítés' : 'Elrejtés'}" aria-pressed="${!rejtett}">${rejtett ? 'Rejtve' : 'Látszik'}</button>
            </div>` : '';
        return K[k].replace(/^\s*<section class="card pv-kartya([^"]*)">/, (_, c) =>
            `<section class="card pv-kartya${c}${teljes.has(k) ? ' ma-teljes' : ''}${maEdit && rejtett ? ' rejtett' : ''}" data-maw="${k}"${maEdit ? ' draggable="true"' : ''}>${bar}`);
    }).join('');
    // költés-figyelmeztetés: a keretes kategóriák közül az, amelyik már 80% fölött jár, és jóval a hónap előtt halad (vagy túllépte)
    const honapArany = dt.getDate() / hossz;
    // a megtakarítás / befektetés jellegű kategóriák kimaradnak: ott a „túllépés” jó hír
    const megtakaritas = k => k.i === 'erme' || /megtakar|befektet|nyugd/i.test(k.n || '');
    const figy = keret ? pzLista('ki').filter(k => (k.k || 0) > 0 && !megtakaritas(k)).map(k => {
            const kolt2 = lista.reduce((a, t) => a + (pzKi(t) && (t.k || 'Egyéb') === k.n ? (t.o || 0) : 0), 0);
            return { k, kolt: kolt2, ar: kolt2 / k.k }; })
        .filter(x => x.ar >= 1 || (x.ar >= .8 && x.ar > honapArany + .15)).sort((a, b) => b.ar - a.ar) : [];
    // napi tipp a naplóból: mi tesz jót? (az elmúlt 90 nap alapján; a legerősebb 3 pozitív tényező naponta váltakozva)
    let tippHtml = '';
    if(!maEdit) try { const nlB = await nlBeall();
        const jok = nlHatasok(nlB, sz, ezPlusz(ma, -1)).filter(r => r.a - r.b >= .3 && r.joA - r.joB >= .15 && r.n >= 5).slice(0, 3);
        if(jok.length){ const r = jok[Math.floor(Date.now() / 864e5) % jok.length]; tippHtml = `<div class="ma-tipp" data-mamenj="enaplo" role="button" tabindex="0"><i>${sfIkon('korte')}</i><p>${nlHatasMondat(r)}</p></div>`; }
    } catch(e){}
    // csak a legsúlyosabb kategória látszik, mellette egy jelvény, ha több is elérte a határt (a részletek a Pénzügyekben)
    const figyHtml = figy.length && !maEdit ? `<div class="ma-figy" data-mamenj="penzugyek" role="button" tabindex="0">${figy.length > 1 ? `<span class="ma-figy-tobb">+${figy.length - 1} további</span>` : ''}${figy.slice(0, 1).map(x => `<div class="ma-figy-s${x.ar >= 1 ? ' tul' : ''}">
            ${pzIk(x.k.ik, x.k.c)}<span class="t"><b>${esc(x.k.n)}: ${Math.round(x.ar * 100)}% elköltve</b>
            <span>${x.ar >= 1 ? `${pzFt(x.kolt - x.k.k)} Ft-tal túllépted a keretet` : `a hónap ${Math.round(honapArany * 100)}%-ánál · maradt ${pzFt(x.k.k - x.kolt)} Ft`}</span>
            <span class="ma-csik kicsi"><i style="width:${Math.min(100, x.ar * 100).toFixed(0)}%" class="${x.ar >= 1 ? 'tul' : 'fig'}"></i></span></span></div>`).join('')}</div>` : '';
    const szGorg = host.querySelector('.ma-szok')?.scrollLeft || 0;
    host.innerHTML = `
        ${stoaMa ? `<div class="st-ma-hos"><div class="t"><span class="d">${PRV_NAP[dt.getDay()].replace(/^./, x => x.toUpperCase())}, ${PRV_HO[dt.getMonth()]} ${dt.getDate()}.</span><h2>Szia${nev ? ', ' + esc(nev) : ''}!</h2></div>
            ${window.stoaIllu(ora < 18 && ora >= 6 ? 'sun' : 'moon', { size: 92, seed: 3 })}
            <button type="button" class="st-kerg" data-stkeres aria-label="Keresés"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg></button></div>` : ''}
        <div class="sf-hos ma-hos"><span class="c">Ma · ${PRV_NAP[dt.getDay()]}, ${PRV_HO[dt.getMonth()]} ${dt.getDate()}.</span><b>${koszon}${nev ? ', ' + esc(nev) : ''}</b>
            <span class="s">${osszesito.length ? esc(osszesito.join(' · ')) : 'Nyugodt nap – semmi sem sürget.'}</span>
            <button type="button" class="ma-rogzit" data-szplusz><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Rögzítés</button></div>
        ${maEdit ? `<div class="ma-szerk-info"><p>Húzd a kártyákat a fogantyúnál (⠿) a helyükre, vagy használd a nyilakat. A „Látszik” gombbal elrejted / megjeleníted, a ½ · ▬ gombokkal a szélességét állítod.</p>
            <span class="gombok"><button type="button" data-maalap title="Az eredeti sorrend, szélesség és láthatóság">Visszaállítás</button><button type="button" class="kesz" data-matestre>Kész</button></span>
            <label><input type="checkbox" data-maesti${mb.esti ? ' checked' : ''}> Este 17 óra után az Esti zárás a lap tetejére kerül, ha még nem írtál aznap</label></div>` : ''}
        ${figyHtml}${tippHtml}<div class="ma-racs${maEdit ? ' szerk' : ''}">${racs}</div>
        ${maEdit ? '' : `<button type="button" class="ma-testre" data-matestre><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>Ma oldal testreszabása</button>`}`;
    if(szGorg){ const g = host.querySelector('.ma-szok'); if(g) g.scrollLeft = szGorg; }
    nlKepTolt(host);
    if(window.sfSplashLe) requestAnimationFrame(() => window.sfSplashLe());
}
window.sfShowPrivMa = function(){ renderPrivMa(); };
// ===== SZEM: közös alsó sáv, ＋ rögzítő lap, Én oldal (A terv) =====
// Telefonon a SZEM-ben egy sáv: Ma · Pénz · Célok · Én és a ＋. A ＋ egy alsó lapot
// nyit a gyakori rögzítésekkel (a meglévő űrlapokat hívja). A modulok saját alsó sávja
// helyett a nézeteik felül, fülként látszanak.
// A sávon 4 saját hely + az „Én” (mindig az utolsó). A választás a privát beállításokban él
// (privat/{uid}_beall → sav: [lap, …]); a szerkesztés az Én oldalon történik.
// Mindkét részre (SZEM és Sikerfüzet) ugyanaz a sáv, külön beállítással (sav / savOvb).
// A középső hely fix és kiemelt (SZEM: Ma, Sikerfüzet: a kezdőlap); mellette 3 saját hely + Én / Menü.
// a középső gombra koppintva félkörben kinyíló 4 kedvenc oldal (+ az 5. hely mindig „Minden”)
// (a magán „Ma” oldal megszűnt – a Feladatok vette át a helyét)
const SZ_SAV_ALAP = { priv: ['teendok', 'penzugyek', 'szokasok', 'enaplo'], ovb: ['home', 'feladatok', 'havi', 'ugyfelek'] };
const SZ_KOZEP = { priv: 'teendok', ovb: 'home' };
const SZ_HELY = 4;
let szSav = {}, szSavKert = false, szSavSzerk = false, szCsere = null;
const szTer = () => window.sfTer === 'priv' ? 'priv' : 'ovb';
const szSavKulcs = () => szTer() === 'priv' ? 'sav' : 'savOvb';
const szTiltott = l => window.sfBlockedPages && window.sfBlockedPages.has(l);
// a választható SZEM-lapok a menü alapján (ikon + név)
function szLapok(){
    const t = szTer();
    return [...document.querySelectorAll('.nav a[data-page]')].filter(a => (a.dataset.ter === t || a.dataset.ter === 'mind') && !a.hidden && !a.classList.contains('nav-belso') && !szTiltott(a.dataset.page) && a.id !== 'adminInfoBtn')
        .sort((a, b) => (a.dataset.ter === 'mind') - (b.dataset.ter === 'mind'))   // a közös lapok (pl. Jegyzetek) a végére
        .map(a => ({ lap: a.dataset.page, n: (a.querySelector('.nav-label') || a).textContent.trim(), svg: (a.querySelector('svg') || {}).outerHTML || '' }));
}
const SZ_ROVID = { teendok: 'Feladatok', penzugyek: 'Pénz', enaplo: 'Napló', szokasok: 'Szokások', kiszemelt: 'Kiszemelt', gardrob: 'Gardrób', emberek: 'Események', onismeret: 'Önismeret', egeszseg: 'Egészség', konyvek: 'Olvasás', privma: 'Ma',
    home: 'Sikerfüzet', feladatok: 'Feladatok', havi: 'Havi terv', eves: 'Éves terv', pg: 'Bedolgozás', csendes: 'Csendes PG', ugyfelek: '10 perces', ketoras: '2 órás', csapatterv: 'Csapat', kovetkezo: 'Következő',
    struktura: 'Struktúra', jegyzetek: 'Jegyzetek', sablonok: 'Sablonok', prezik: 'Prezik', tervezet: 'Tervezet', idd: 'IDD', gst: 'GST', tudastar: 'Tudástár', kiertekelo: 'Kiértékelő', telefonparty: 'Telefonparty' };
function szSavLista(){
    const van = new Set(szLapok().map(x => x.lap));
    const k = SZ_KOZEP[szTer()];
    let l = szSav[szTer()] || SZ_SAV_ALAP[szTer()];
    // régi (3 elemes, középső nélküli) mentés: a Ma / Sikerfüzet elöl bekerül
    if(l.length < SZ_HELY && !l.includes(k)) l = [k, ...l];
    return l.filter(x => van.has(x)).slice(0, SZ_HELY);
}
function szSavTolt(){
    if(szSavKert || !ezUid()) return;
    szSavKert = true;
    prvBetolt('beall').then(b => { if(b && Array.isArray(b.sav)) szSav.priv = b.sav; if(b && Array.isArray(b.savOvb)) szSav.ovb = b.savOvb;
        // egyszeri átállás: a Feladatok a Ma utáni (2.) helyre kerül, mint a Sikerfüzetben
        // (a megszűnt Ma oldal helyére a Feladatok kerül)
        if(b && !b.savMa0){ const l = (szSav.priv || SZ_SAV_ALAP.priv).filter(x => x !== 'teendok' && x !== 'privma');
            szSav.priv = ['teendok', ...l].slice(0, SZ_HELY); b.sav = szSav.priv; b.savTd2 = 1; b.savMa0 = 1; try { prvMent('beall'); } catch(_){} }
        szAlsoFrissit(); }).catch(() => { szSavKert = false; });
}
function szSavMent(l){
    const t = szTer(), k = szSavKulcs();
    szSav[t] = l.slice(0, SZ_HELY); szAlsoFrissit();
    prvBetolt('beall').then(b => { b[k] = szSav[t]; prvMent('beall'); }).catch(() => {});
}
function szMenj(lap){
    const a = lap === 'en' ? document.getElementById('enLapLink') : document.querySelector(`.nav a[data-page="${lap}"]`);
    if(a && !a.classList.contains('active')) a.click();
    window.scrollTo(0, 0);
}
function szAktLap(){ const p = document.querySelector('.page:not([hidden])'); return p ? p.id.replace(/^page-/, '') : ''; }
// oldalanként az „új” gomb, amit a fejléc ＋ elindít
const SZ_UJ = { feladatok: '[data-fdfab]', teendok: '[data-tdujfeladat]', penzugyek: '.pz-fej-uj, [data-pzuj]', szokasok: '[data-szuj]', edzes: '[data-ezuj]', egeszseg: '[data-eguj]', celok: '[data-cluj], #clNew', enaplo: '[data-nluj]', konyvek: '[data-kvuj]',
    jegyzetek: '#jgNew, [data-jgalsouj]', emberek: '[data-emuj]', onismeret: '[data-oiuj], [data-szujnyit]',
    home: '#calAddEvent', ugyfelek: '#regAdd', ketoras: '#ketorasAdd', struktura: '#strAddBtn', prezik: '[data-pziuj]', pg: '#pgNewBtn' };
async function szUjInditas(){
    const lap = szAktLap();
    if(lap === 'privma'){ szLapNyit(true); return; }
    if(lap === 'egeszseg'){ szLapNyit(true); szLapNezet = 'suly'; szLapRajz(); return; }
    const sel = SZ_UJ[lap] ? SZ_UJ[lap].split(',').map(x => `#page-${lap} ${x.trim()}`).join(', ') : `#page-${lap} .sf-also-plusz`;
    const g = document.querySelector(sel) || await szVarElem(sel, 2000);
    if(g) g.click();
}
// ---- az oldal fülei a sávon (a középső gomb két oldalán) ----
// minden oldalon belüli fő váltó (SZEM és Sikerfüzet: Tudásbázis, Sablonok, Havi terv, Bedolgozás, IDD…) telefonon az alsó sávra kerül
const SZ_FUL_SEL = '#pzFej .pz-pill, .oi-fulek, .pz-seg2.ez-tabok, .pz-seg2.nl-tabok, #celokBody .cl-tabs, .tt-fo, .sb-ful, #haviNezetSeg, #pgBody > .pg-tabs, .sb-seg:has([data-iddmod])';
const SZ_FUL_ROVID = { 'Bejegyzések': 'Lista', 'Statisztika': 'Stat', 'Tevékenységek': 'Tevék.', 'Tranzakciók': 'Tranz.', 'Nyilvántartások': 'Nyilv.',
    'Pénztárcák': 'Tárcák', 'Előfizetések': 'Előfiz.', 'Hawkins-skála': 'Hawkins', 'Havi vállalás': 'Vállalás', 'Szabályaim': 'Szabályok',
    'Tudásbázis': 'Tudás', 'Bedolgozás': 'Bedolg.', 'Elemzések': 'Elemzés', 'Skoolposzt és komment': 'Skool', 'E-mail': 'E-mail', 'Telefonhívás-segédletek': 'Telefon',
    'Havi terv': 'Hónap', 'Aktuális hét': 'Hét', 'Akciótervek': 'Akciók' };
const SZ_FUL_IK = [[/nettó|vagyon/i, '<path d="M22 7 13.5 15.5 8.5 10.5 2 17M16 7h6v6"/>'], [/további/i, '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'], [/lista|bejegyz/i, '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'], [/stat|elemz/i, '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
    [/naptár|hónap|idővonal/i, '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>'], [/tevék|címk/i, '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>'],
    [/áttek|összkép|galéria/i, '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'],
    [/tranz/i, '<path d="M4 8h14l-3-3M20 16H6l3 3"/>'], [/nyilv|tudás|szabály/i, '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5"/>'],
    [/tárc/i, '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M16 12.5h2"/>'], [/előfiz/i, '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2M20 4v5h-5M4 20v-5h5"/>'],
    [/terület|kerék/i, '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/>'], [/tábla/i, '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>'],
    [/mérhet|hawkins/i, '<path d="M4 20 20 4M4 4v16h16"/>'], [/célfal|verseny/i, '<path d="M5 21V4h11l-2 4 2 4H5"/>'], [/vállal|control/i, '<path d="m5 12 4 4 10-10"/>'],
    [/^hét$|^hónap$/i, '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>'], [/akció/i, '<path d="m5 12 4 4 10-10"/>'],
    [/tanul/i, '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5"/>'], [/gyakor/i, '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'],
    [/beáll/i, '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'],
    [/^ma$/i, '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>'], [/csúcs/i, '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>'],
    [/sablon|bedolg/i, '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'],
    [/skool/i, '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'], [/mail/i, '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'],
    [/telefon/i, '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>']];

// az aktuális oldal fülei: { b: eredeti gomb, n: rövid név, on }
// Gyors lapváltáskor az oldal fülei csak a betöltés után rajzolódnak ki – addig a sáv a legutóbb látott füleket
// mutatja (nem ugrik át kapszulára, majd vissza). Csak amíg az oldal még üres / vázlatot mutat.
const szFulTar = {};
function szFulok(){
    const lap = szAktLap(), pg = document.getElementById('page-' + lap); const c = pg && pg.querySelector(SZ_FUL_SEL);
    if(!c){ const tolt = pg && pg.querySelector('.page-wrap > div[id$="Body"]:empty, .sf-vaz');
        return tolt && szFulTar[lap] ? szFulTar[lap].map(x => ({ ...x, b: null })) : []; }
    return szFulTar[lap] = [...c.querySelectorAll('button')].map(b => { const k = b.cloneNode(true); k.querySelectorAll('em, i, small, .pz-pill-n, .pg-badge').forEach(x => x.remove());
        const n = k.textContent.replace(/\s+/g, ' ').trim(); return { b, n: SZ_FUL_ROVID[n] || n, teljes: n, on: b.classList.contains('on') || b.classList.contains('active') || b.getAttribute('aria-selected') === 'true' }; }).filter(x => x.n);
}
const szFulIk = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${(SZ_FUL_IK.find(([r]) => r.test(n)) || [0, '<circle cx="12" cy="12" r="3.5"/>'])[1]}</svg>`;
function szFulMenuZar(){ document.getElementById('szFulMenu')?.remove(); }
const SZ_MIND_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>';
// a sáv „aláírása”: csak akkor rajzoljuk újra, ha az oldal vagy a fülei változtak
const szSavSig = () => szAktLap() + '|' + szSavSzerk + '|' + (szCsere || '') + '|' + szFulok().map(f => f.n + (f.on ? '*' : '')).join(',');
function szAlsoFrissit(){
    const nav = document.getElementById('szAlso'); if(!nav) return;
    szSavTolt();
    const akt = szAktLap(), lapok = szLapok(), gomb = document.getElementById('szGomb');
    nav.dataset.sig = szSavSig();
    // a középső kiemelt gomb maga a Ma (SZEM) / Sikerfüzet (OVB) oldal
    if(gomb){ const kl = SZ_KOZEP[szTer()], x = lapok.find(y => y.lap === kl), stoa = szTer() === 'priv';
        // Stoa (szem-design/handoff): középen mindig a ＋ – a Rögzítés panelt nyitja
        const gh = stoa ? '<i class="fo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg></i>' : `<i class="fo">${x ? x.svg : SZ_MIND_SVG}</i>`; if(gomb._html !== gh){ gomb.innerHTML = gh; gomb._html = gh; }
        gomb.classList.toggle('akt', !stoa && akt === kl);
        gomb.setAttribute('aria-label', stoa ? 'Rögzítés' : x ? (SZ_ROVID[kl] || x.n) : 'Kezdőlap'); gomb.hidden = szSavSzerk;
        // rövid felirat a sávba (a „Sikerfüzet” túl hosszú, kilógna a kapszulából)
        gomb.dataset.cimke = stoa ? 'Rögzítés' : kl === 'home' ? 'Füzet' : (gomb.getAttribute('aria-label') || ''); }
    nav.classList.toggle('szerk', szSavSzerk);
    if(szSavSzerk){
        // szerkesztéskor a sáv a 4 kedvencet mutatja (két ikonra koppintva helyet cserélnek) + Minden
        const g = l => { const x = lapok.find(y => y.lap === l); if(!x) return '';
            return `<button type="button" class="szm-t${szCsere === l ? ' csere' : ''}" data-szmenj="${l}">${x.svg}<span>${esc(SZ_ROVID[l] || x.n)}</span></button>`; };
        nav.classList.remove('ures', 'kapszula'); nav._html = ''; szFulSorRajz();
        nav.innerHTML = szSavLista().map(g).join('') + `<button type="button" class="szm-t" data-szmenj="en">${SZ_MIND_SVG}<span>Minden</span></button>`;
        return szFabFrissit();
    }
    // telefonon lent a 4 kedvenc oldal (2 · kiemelt középső gomb · 2), az oldal fülei fent, a cím alatt; keresés és ＋ a cím mellett
    nav.classList.remove('ures', 'kapszula');
    const kozepLap = SZ_KOZEP[szTer()], stoa = szTer() === 'priv';
    const sav = stoa ? [kozepLap, ...szSavLista().filter(l => l !== kozepLap).slice(0, 2), 'en'] : [...szSavLista().filter(l => l !== kozepLap).slice(0, 3), 'en'];
    const nb = Math.ceil(sav.length / 2), ures = n => '<span class="szm-t ures"></span>'.repeat(Math.max(0, n));
    const fav = l => { const x = l === 'en' ? (stoa ? { svg: SZ_MIND_SVG, n: 'Összes' } : { svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>', n: 'Menü' }) : lapok.find(y => y.lap === l); return x ? `<button type="button" class="szm-t fav${l === akt ? ' on' : ''}" data-szmenj="${l}">${x.svg}<span>${esc(l === 'en' ? x.n : SZ_ROVID[l] || x.n)}</span></button>` : ''; };
    // Stoa: ha kevesebb elem van, a sáv nem tölti ki a szélességet (nincsenek üres helyek), hanem összébb húzódik
    const keves = stoa && sav.length < 4; nav.classList.toggle('keves', keves); nav.style.setProperty('--szm-db', sav.length);
    const html = (keves ? '' : ures(2 - nb)) + sav.slice(0, nb).map(fav).join('') + '<span class="szm-hely" aria-hidden="true"></span>' + sav.slice(nb).map(fav).join('') + (keves ? '' : ures(2 - (sav.length - nb)));
    if(nav._html !== html){ nav.innerHTML = html; nav._html = html; }
    if(typeof window.tdBadge === 'function') window.tdBadge();
    // összehúzott sávnál a ＋ a sávban kihagyott hely közepére kerül (nem mindig a képernyő közepére)
    { const g = document.getElementById('szGomb'), igazit = () => { if(!g) return; const h = keves && nav.querySelector('.szm-hely');
        g.style.left = h ? (h.getBoundingClientRect().left + h.offsetWidth / 2) + 'px' : ''; };
      igazit(); requestAnimationFrame(igazit); if(!szAlsoFrissit._rz){ szAlsoFrissit._rz = 1; addEventListener('resize', () => szAlsoFrissit()); } }
    szFulSorRajz();
    szFabFrissit();
}
// az oldal fülei a cím alatt: a kiválasztott hosszú, színes kapszula (ikon + név), a többi csak ikon (ikon nélkülinél rövid név)
const szFulVanIk = n => SZ_FUL_IK.some(([r]) => r.test(n));
// ===== Stoa „Rétegek”: színes modul-fejléc (fő szám / mondat, chipek, fülek) a lap fölött =====
const ST_FEJ_SZIN = { edzes: 'c', en: 'ink' };
function stFejAdat(lap){
    const NAPK = ['Vasárnap', 'Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat'];
    const HOR = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];
    const HO = ['Január', 'Február', 'Március', 'Április', 'Május', 'Június', 'Július', 'Augusztus', 'Szeptember', 'Október', 'November', 'December'];
    const dt = new Date(), datum = `${NAPK[dt.getDay()]}, ${HOR[dt.getMonth()]} ${dt.getDate()}.`;
    const nev = (szLapok().find(x => x.lap === lap) || {}).n || (document.getElementById('mbTitle') || {}).textContent || '';
    const ft = n => (n < 0 ? '−' : '') + pzFt(Math.abs(Math.round(n))) + ' Ft';
    try {
        if(lap === 'privma'){ const m = window.stMaAdat || {};
            return { modul: `Szia${m.nev ? ', ' + m.nev : ''}`, kicker: datum, fo: m.hatra == null ? 'Szép napot' : m.hatra ? `${m.hatra} dolog vár még ma` : 'Mára minden kész',
                csempe: [['a', 'Víz', `${m.viz || 0} pohár`, '+1 pohár', 'data-mastviz'], ['c', 'Testsúly', m.kg ? `${m.kg} kg` : '—', m.kgMa ? 'ma mérve' : 'ma még nincs mérés', 'data-mamenj="egeszseg"']] }; }
        if(lap === 'en'){ const l = szLapok().filter(x => x.lap !== 'en');
            return { modul: 'Összes', kicker: '', fo: '', chips: [] }; }
        if(lap === 'penzugyek' && typeof pzView !== 'undefined' && pzTorzsData){
            const ho = pzTHo, lista = pzTranz[ho] || [], hoN = PZ_MONTHS[+ho.slice(5, 7) - 1];
            const P = (kicker, fo, al) => ({ pz: true, modul: 'Pénzügyek', kicker, fo, al: al || '' });
            if(['attek', 'honap'].includes(pzView)) return P('', '');   // a fő szám a lap kék kártyáján van
            if(pzView === 'naplo'){ const l = (pzStSzurDb() || pzKer || pzKerHat !== 'ho') ? pzStSzurLista({ kt: pzKerTip, kat: pzSz.kat, al: pzSz.al, p: pzNTarca }) : lista;
                return { pz: true, modul: 'Pénzügyek', egysor: [ft(-pzOsszKi(l)), `${l.length} tétel`, '+' + pzFt(pzOsszBe(l))], savCim: `Tranzakciók · ${hoN.toLowerCase()}` }; }
            if(pzView === 'nyilv'){
                if(pzNyilv === 'elofiz'){ const tl = (pzTorzsGet().hitel || []).filter(x => x.torleszto), l = [...(pzTorzsGet().elofiz || []), ...tl], h = l.reduce((a, x) => a + (tl.includes(x) ? x.torleszto : pzElofizHaviResz(x)), 0); return P(`Havonta · ${l.length} tétel`, ft(h), `évente kb. ${pzFt(Math.round(h * 12))} Ft`); }
                if(PZ_VAGYON_OLDAL.includes(pzNyilv)) return P('', '');
                return P('', (PZ_NYILV.find(x => x[0] === pzNyilv) || [, 'Nyilvántartás'])[1]); }
            if(pzView === 'beall') return P('Pénzügyek', 'Beállítások');
            if(pzView === 'terv') return P('', '');
        }
        if(lap === 'teendok') return { modul: 'Feladatok', kicker: typeof tdFejSzov === 'function' ? tdFejSzov() : '', fo: '' };
        if(lap === 'edzes' && typeof ezTab !== 'undefined' && ezAdat && ezAdat.torzs){
            const ma = ezMa();
            if(ezTab === 'ma'){ const d = ezStSel || ma, l = ezIdoRend(ezNapLista(d)).filter(e => e.sport !== 'pih'), e = l.find(x => ['terv', 'var', 'jel'].includes(ezAll(x, d))) || l[0], dd = ezD(d);
                const nap = d === ma ? 'Ma' : d === ezPlusz(ma, 1) ? 'Holnap' : d === ezPlusz(ma, -1) ? 'Tegnap' : `${EZ_NAP[ezNapIdx(d)]}, ${EZ_HO_R[dd.getMonth()]} ${dd.getDate()}.`;
                if(l.length > 1){ const kesz = l.filter(x => ['ok', 'resz'].includes(ezAll(x, d))).length;
                    return { modul: nev, kicker: nap, fo: `${l.length} edzés`, all: [`${kesz} / ${l.length} kész`, kesz >= l.length ? 'ok' : 'terv'] }; }
                const kick = [nap, e && e.ido, e && ezCel(e) !== '—' ? ezCel(e) : ''].filter(Boolean).join(' · '), aa = e ? ezAll(e, d) : '';
                return { modul: nev, kicker: kick, fo: e ? e.n : ezNapLista(d).length ? 'Pihenőnap' : 'Nincs edzés', all: e ? [EZ_ST_ALL[aa] || '', aa] : null }; }
            if(ezTab === 'naplo') return { modul: nev, kicker: 'Elvégzett edzések', fo: 'Napló' };
            if(ezTab === 'halad'){ const o = typeof ezEvOssz === 'function' ? ezEvOssz(+ma.slice(0, 4), ma.slice(5)) : null;
                return { modul: nev, kicker: o ? `Idén · ${o.db} edzés · ${ezIdo(o.perc)}` : 'Idén', fo: 'Haladás' }; }
            if(ezTab === 'attek' || ezTab === 'terv'){ const [y, mo] = ezHo.split('-').map(Number), h = new Date(y, mo, 0).getDate();
                const st = ezStat(Array.from({ length: h }, (_, i) => `${ezHo}-${String(i + 1).padStart(2, '0')}`).filter(x => x <= ma));
                return { modul: nev, kicker: `${HO[mo - 1]} · ${st.ok} / ${st.n} esedékes kész`, fo: st.n ? Math.round(st.ok / st.n * 100) + '%' : '—' }; }
            if(ezTab === 'csucs') return { modul: nev, kicker: 'A Strava legjobb idői szerint', fo: 'Csúcsok' };
            if(ezTab === 'sablon') return { modul: nev, kicker: '', fo: '' };
            if(ezTab === 'verseny'){ const v = typeof ezKovVerseny === 'function' ? ezKovVerseny() : null;
                return { modul: nev, kicker: v ? `Következő verseny · ${Math.round((ezD(v.d) - ezD(ma)) / 864e5)} nap múlva` : 'Közelgő versenyek', fo: v ? v.n : 'Versenyek' }; }
        }
    } catch(e){}
    const ful = szFulok().find(x => x.on);
    // a modul saját hős blokkja (sf-hos: kicker + nagy szám) a fejlécbe kerül
    const hos = document.querySelector(`#page-${lap} .sf-hos:not(.ma-hos)`);
    if(hos){ const c = hos.querySelector('.c'), b = hos.querySelector('b'), s2 = hos.querySelector('.s');
        const fo = b ? b.textContent.replace(/\s+/g, ' ').trim() : '';
        if(fo) return { modul: nev, kicker: [c && c.textContent.trim(), ful && ful.teljes !== nev ? '' : ''].filter(Boolean).join(' · '), fo: fo + (s2 && fo.length < 8 ? ' ' + s2.textContent.trim().split(/\s·\s/)[0] : '') }; }
    return { modul: nev, kicker: '', fo: '' };
}
// ===== Magán – egységes gépes fejléc (mint a Sikerfüzet Feladatoknál): bal oldalt cím + alcím, jobbra a gombok, alatta a tartalom =====
// A lap saját középre zárt hős blokkjából (sf-hos) veszi az alcímet és a gombokat; gépen a hős blokk elrejtődik. Telefonon nincs.
const PV_FEJ_LAPOK = ['szokasok', 'egeszseg', 'konyvek', 'kiszemelt', 'gardrob', 'emberek', 'mentesek', 'celok', 'onismeret', 'enaplo', 'edzes', 'minaplo'];
const PV_FEJ_UJ = { szokasok: 'Új szokás', edzes: 'Új edzés', egeszseg: 'Új egészségadat', celok: 'Új cél', enaplo: 'Új bejegyzés', konyvek: 'Új könyv', emberek: 'Új esemény' };
function pvFejFrissit(){
    const gep = !matchMedia('(max-width:760px)').matches, priv = szTer() === 'priv';
    document.querySelectorAll('.pv-fej').forEach(h => { const pg = h.closest('.page'); if(!gep || !priv || !pg || pg.hidden) { if(!gep || !priv) h.remove(); } });
    if(!gep || !priv) { document.querySelectorAll('.page.pv-fejes').forEach(p => p.classList.remove('pv-fejes')); return; }
    const lap = szAktLap(); if(!PV_FEJ_LAPOK.includes(lap)) return;
    const pg = document.getElementById('page-' + lap); if(!pg) return;
    const wrap = pg.querySelector(':scope > .page-wrap') || pg;
    let fej = wrap.querySelector(':scope > .pv-fej');
    if(!fej){ fej = document.createElement('header'); fej.className = 'pv-fej'; wrap.prepend(fej);
        fej.addEventListener('click', e => { const b = e.target.closest('[data-pvfejg]'); if(!b) return; const src = (fej._src || [])[+b.dataset.pvfejg]; if(src && src.isConnected) src.click(); }); }
    if(!pg.classList.contains('pv-fejes')) pg.classList.add('pv-fejes');
    const a = document.querySelector(`.nav a[data-page="${lap}"]`), cim = a ? ((a.querySelector('.nav-label') || a).textContent || '').trim() : (SZ_ROVID[lap] || '');
    const tx = el => el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
    const hos = pg.querySelector('.sf-hos');
    let al = '';
    if(hos){ const c = tx(hos.querySelector(':scope > .c')), b = tx(hos.querySelector(':scope > b')), s = tx(hos.querySelector(':scope > .s'));
        al = [c && !c.toLowerCase().startsWith(cim.toLowerCase()) ? c : '', b, s].filter(Boolean).join(' · '); }
    if(!al) al = EN_LEIRAS[lap] || '';
    // gombok: a hős blokk gombjai, vagy ha nincs, a lap „Új …” művelete
    let src = hos ? [...hos.querySelectorAll('.sf-hos-gomb')] : [];
    if(!src.length && PV_FEJ_UJ[lap] && SZ_UJ[lap]){ const u = pg.querySelector(SZ_UJ[lap]); if(u) src = [u]; }
    const sajatG = PV_FEJ_GOMB[lap] ? [...pg.querySelectorAll(PV_FEJ_GOMB[lap])].filter(b => !fej.contains(b)) : [];
    if(sajatG.length) src = sajatG;
    fej._src = src;
    const PL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
    const gombok = src.map((b, i) => { const uj = lap === 'enaplo' || lap === 'onismeret' ? b.matches('[data-nluj],[data-oiuj],[data-szujnyit]') : ((i === 0 && (!hos || /^(\+|＋)?\s*Új/i.test(tx(b)) || b.matches('[data-szuj],[data-kvuj],[data-emuj],[data-ezuj],[data-cluj],[data-nluj]'))) || (src.length > 1 && /^(\+|＋)?\s*Új/i.test(tx(b))));
        const svg = b.querySelector('svg'), felirat = hos || sajatG.length ? tx(b) : PV_FEJ_UJ[lap];
        return `<button type="button" class="pv-fej-g${uj ? ' fo' : ''}" data-pvfejg="${i}"${b.title ? ` title="${esc(b.title)}"` : ''}>${uj ? PL : (svg ? svg.outerHTML : '')}<span>${esc(felirat.replace(/^(\+|＋)\s*/, ''))}</span></button>`; }).join('');
    // a fejléc három része külön frissül, hogy a vezérlők másolatai (és a bennük lévő fókusz) megmaradjanak
    let t = fej.querySelector(':scope > .pv-fej-t'), ve = fej.querySelector(':scope > .pv-fej-ve'), g = fej.querySelector(':scope > .pv-fej-gombok');
    if(!t){ fej.innerHTML = '<div class="pv-fej-t"></div><div class="pv-fej-ve"></div><div class="pv-fej-gombok"></div>'; t = fej.children[0]; ve = fej.children[1]; g = fej.children[2]; pvFejVeKezelo(ve); }
    const th = `<h1>${esc(cim)}</h1>${al ? `<p>${esc(al)}</p>` : ''}`;
    if(t._h !== th){ t.innerHTML = th; t._h = th; }
    if(g._h !== gombok){ g.innerHTML = gombok; g._h = gombok; } if(g.hidden !== !gombok) g.hidden = !gombok;   // csak változáskor: a .main figyelője különben újra lefuttatná
    pvFejVeFrissit(pg, fej, ve, lap);
}
// A tartalmat szűrő / váltó vezérlők (fülek, chipek, hónapléptető, kereső) gépen a fejlécbe kerülnek:
// a fejlécben a másolatuk áll, ami az eredetit nyomja meg (az eredeti a lapon rejtve marad, a lap
// saját kezelői így változatlanul működnek). A „sor” lapokon sok a vezérlő: ott a cím alatti sorba kerülnek.
const PV_FEJ_VE = { celok: ['.cl-tabs'], gardrob: ['.gdr-szem', '.gdr-ful'], onismeret: ['.nl-tabok'], enaplo: ['.nl-tabok', '.nl-fej'],
    edzes: ['.ez-tabok'], egeszseg: ['.ez-tabok'], emberek: ['.em-szuro'], kiszemelt: ['.ksz-chipek'], mentesek: ['.mt-szur'], minaplo: ['.nl-tabok', '.nl-fej'] };
const PV_FEJ_SOR = [];
const PV_FEJ_LENY = { celok: { '.cl-tabs': 'Nézet' } };   // ezek a fejlécben lenyíló választók, hogy minden egy sorba férjen
// Célok: a terület és a státusz a Szűrő gomb paneljében van (a többi szűrővel együtt)
const PV_FEJ_GOMB = { celok: '#clSzuroG, #clNotion, #clNew', enaplo: '#nlTevG, #nlUjG', onismeret: '#oiHawkG, #oiUjG, #szUjG' };
const pvUt = (gyoker, el) => { const u = []; while(el && el !== gyoker){ const p = el.parentElement; if(!p) return null; u.unshift([...p.children].indexOf(el)); el = p; } return el === gyoker ? u : null; };
const pvUtKovet = (gyoker, u) => u.reduce((e, i) => e && e.children[i], gyoker);
function pvFejVeFrissit(pg, fej, ve, lap){
    const sel = PV_FEJ_VE[lap] || [];
    ve.classList.toggle('sor', PV_FEJ_SOR.includes(lap));
    const eredetik = sel.map(s => [...pg.querySelectorAll(s)].find(e => !fej.contains(e))).filter(Boolean);
    const kulcs = eredetik.map(e => e.outerHTML).join('\u0001');
    if(ve._k === kulcs && ve._lap === lap) return;
    // fókusz a másolatban: az újrarajzolás után ugyanoda kerül vissza
    const fa = document.activeElement, fu = ve.contains(fa) ? pvUt(ve, fa) : null, fs = fu && fa.selectionStart != null ? [fa.selectionStart, fa.selectionEnd] : null;
    ve.innerHTML = '';
    const leny = PV_FEJ_LENY[lap] || {};
    eredetik.forEach((e, i) => {
        const cimke = leny[sel[i]];
        if(cimke){   // sok gomb: a fejlécben lenyíló választó lesz belőle (+ a benne lévő választók másolata)
            const c = document.createElement('div'); c.className = 'pv-lenyilo'; c.dataset.pvve = i;
            const gombok = [...e.querySelectorAll('button')];
            if(gombok.length){ const s = document.createElement('select'); s.dataset.pvgomb = ''; s.setAttribute('aria-label', cimke);
                gombok.forEach((b, j) => { const o = document.createElement('option'); o.value = j; o.textContent = cimke + ': ' + b.textContent.replace(/\s+/g, ' ').trim();
                    if(b.classList.contains('on') || b.getAttribute('aria-selected') === 'true' || b.getAttribute('aria-pressed') === 'true') o.selected = true; s.appendChild(o); });
                c.appendChild(s); }
            e.querySelectorAll('select').forEach((x, j) => { const s = x.cloneNode(true); s.removeAttribute('id'); s.value = x.value; s.dataset.pvsel = j; c.appendChild(s); });
            ve.appendChild(c); return;
        }
        const c = e.cloneNode(true); c.removeAttribute('id'); c.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
        c.querySelectorAll('input, select, textarea').forEach((x, j) => { const o = e.querySelectorAll('input, select, textarea')[j]; if(o) x.value = o.value; });
        c.dataset.pvve = i; ve.appendChild(c); });
    ve._k = kulcs; ve._lap = lap; ve._sel = sel; ve._pg = pg;
    if(ve.hidden !== !eredetik.length) ve.hidden = !eredetik.length;
    if(fu){ const u = pvUtKovet(ve, fu); if(u){ u.focus(); if(fs) try { u.setSelectionRange(fs[0], fs[1]); } catch(_){} } }
}
function pvFejVeKezelo(ve){
    const eredeti = el => {     // a másolat egy eleméhez az eredeti (mindig a lap mostani állapotából)
        const gy = el.closest('[data-pvve]'); if(!gy || !ve._pg) return null;
        const s = (ve._sel || [])[+gy.dataset.pvve]; const fej = ve.closest('.pv-fej');
        const o = s && [...ve._pg.querySelectorAll(s)].find(e => !fej.contains(e)); if(!o) return null;
        const u = pvUt(gy, el); return u ? pvUtKovet(o, u) : null;
    };
    ve.addEventListener('click', e => {
        if(e.target.closest('input, select, textarea')) return;
        let el = e.target;
        while(el && el !== ve && !(el.matches('button, a, label, [role="tab"]') || [...el.attributes].some(a => a.name.startsWith('data-') && a.name !== 'data-pvve'))) el = el.parentElement;
        if(!el || el === ve) return;
        e.preventDefault(); e.stopPropagation();   // a lap saját kezelője csak az eredetin fusson le, egyszer
        const o = eredeti(el); if(o) o.click();
    });
    const tovabb = tip => e => { const t = e.target; if(!t.matches('input, select, textarea')) return;
        if(t.dataset.pvgomb != null || t.dataset.pvsel != null){   // a lenyíló választóból: az eredeti gomb / választó
            if(tip !== 'change') return;
            const gy = t.closest('[data-pvve]'), s = (ve._sel || [])[+gy.dataset.pvve], fej = ve.closest('.pv-fej');
            const oc = s && [...ve._pg.querySelectorAll(s)].find(x => !fej.contains(x)); if(!oc) return;
            if(t.dataset.pvgomb != null){ const b = oc.querySelectorAll('button')[+t.value]; if(b) b.click(); }
            else { const o = oc.querySelectorAll('select')[+t.dataset.pvsel]; if(o){ o.value = t.value; o.dispatchEvent(new Event('change', { bubbles: true })); } }
            return;
        }
        const o = eredeti(t); if(!o) return;
        o.value = t.value; o.dispatchEvent(new Event(tip, { bubbles: true })); };
    ve.addEventListener('input', tovabb('input'));
    ve.addEventListener('change', tovabb('change'));
    ve.addEventListener('keydown', e => { if(e.key !== 'Enter' && e.key !== 'Escape') return; const t = e.target; if(!t.matches('input')) return; const o = eredeti(t); if(o) o.dispatchEvent(new KeyboardEvent('keydown', { key: e.key, bubbles: true })); });
}
window.pvFejFrissit = pvFejFrissit;
(function(){ let t = 0; const fut = () => { clearTimeout(t); t = setTimeout(() => { try { pvFejFrissit(); } catch(_){} }, 90); };
    const ind = () => { const m = document.querySelector('.main'); if(!m) return setTimeout(ind, 500); new MutationObserver(fut).observe(m, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); fut(); };
    ind(); window.addEventListener('resize', fut); })();
function stFejFrissit(){
    const main = document.querySelector('.main'); if(!main) return;
    let fej = document.getElementById('stFej'), hos = document.getElementById('stHos');
    const stoa = szTer() === 'priv' && matchMedia('(max-width:760px)').matches;
    if(!stoa){ if(fej && !fej.hidden) fej.hidden = true; if(hos && !hos.hidden) hos.hidden = true;
        // csak ha tényleg rajta van: a remove() változás nélkül is az egész oldal stílusát újraszámoltatja (görgetéskor akadt)
        if(document.body.classList.contains('st-retegek')) document.body.classList.remove('st-retegek'); if('stfej' in document.body.dataset) delete document.body.dataset.stfej;
        const sor = document.getElementById('szFulSor'), mb = main.querySelector(':scope > .mobile-bar');
        if(sor && mb && sor.parentElement !== main) mb.after(sor);
        return; }
    const KER = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>', LE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    if(!fej){ fej = document.createElement('header'); fej.id = 'stFej'; fej.className = 'st-fejlec';
        fej.innerHTML = `<div class="sor"><span class="mn"></span><button type="button" class="aful" data-staful></button><span class="tol"></span><button type="button" class="hop" hidden></button><button type="button" class="ker" data-stkeres aria-label="Keresés">${KER}</button></div>`;
        main.prepend(fej); }
    if(!hos){ hos = document.createElement('section'); hos.id = 'stHos'; hos.className = 'st-fej st-hos';
        hos.innerHTML = '<i class="d1"></i><i class="d2"></i><span class="ki"></span><div class="esor"></div><h1 class="fo"></h1><span class="al"></span><div class="cse"></div><div class="chip"></div>'; }
    if(fej.hidden) fej.hidden = false; if(!document.body.classList.contains('st-retegek')) document.body.classList.add('st-retegek');
    const lap = szAktLap(), a = stFejAdat(lap), pg = document.getElementById('page-' + lap);
    // a fő szám blokk az aktív lap tetejére (a tartalommal görgetődik)
    if(pg && hos.parentElement !== pg) pg.prepend(hos);
    const szin = ST_FEJ_SZIN[lap] || 'a';
    fej.dataset.szin = szin; hos.dataset.szin = szin;
    if(document.body.dataset.stfej !== szin) document.body.dataset.stfej = szin;
    const set = (root, sel, v) => { const el = root.querySelector(sel); if(el.textContent !== v) el.textContent = v; el.hidden = !v; };
    set(fej, '.mn', a.modul || '');
    // aktív fül chipként (összecsukott állapotban)
    const fulok = szFulok(), akt = fulok.find(x => x.on), af = fej.querySelector('.aful');
    const afh = akt && fulok.length > 1 ? `<span>${esc(akt.teljes)}</span>${LE}` : '';
    if(af._h !== afh){ af.innerHTML = afh; af._h = afh; } af.dataset.van = afh ? '1' : '';
    // hónap (Pénzügyek) / hét (Edzés · Ma) választó
    { const hp = fej.querySelector('.hop'); let hl = '', at = '';
      if(a.pz && typeof pzTHo !== 'undefined'){ hl = PZ_HO_ROV[+pzTHo.slice(5, 7) - 1].replace(/^./, c => c.toUpperCase()) + (pzTHo.slice(0, 4) !== String(new Date().getFullYear()) ? ' ' + pzTHo.slice(0, 4) : ''); at = 'data-pzhovalaszt'; }
      else if(lap === 'edzes' && typeof ezTab !== 'undefined' && ezTab === 'ma' && ezHet){ const d = ezD(ezHet); d.setDate(d.getDate() + 3); const j1 = new Date(d.getFullYear(), 0, 4);
          hl = `${1 + Math.round(((d - j1) / 864e5 - 3 + ((j1.getDay() + 6) % 7)) / 7)}. hét`; at = 'data-ezhetval'; }
      if(at === 'data-pzhovalaszt') at = 'data-sthomenu';
      const hh = hl ? `${esc(hl)}${LE}` : '';
      if(hp._h !== hh || !hp.hasAttribute(at)){ hp.innerHTML = hh; hp._h = hh; ['data-pzhovalaszt', 'data-ezhetval', 'data-sthomenu'].forEach(x => hp.removeAttribute(x)); if(at) hp.setAttribute(at, ''); } hp.hidden = !hl; }
    // Összes: a kereső helyén a fiók gomb
    { const k = fej.querySelector('.ker'), en = lap === 'en', u = window.sfCurrentUser || {};
      const mon = ((u.name || u.email || 'S').trim()[0] || 'S').toUpperCase();
      if(en && !k.dataset.stfiok){ k.dataset.stfiok = '1'; k.classList.add('av'); k.removeAttribute('data-stkeres'); k.setAttribute('aria-label', 'Fiók'); k.textContent = mon; }
      if(!en && k.dataset.stfiok){ delete k.dataset.stfiok; k.classList.remove('av'); k.setAttribute('data-stkeres', ''); k.setAttribute('aria-label', 'Keresés'); k.innerHTML = KER; } }
    // Feladatok: a „Nézet és szűrés” gomb a kereső előtt (szűrő · keresés · ＋)
    { let g = fej.querySelector('.szu'); if(!g){ g = document.createElement('button'); g.type = 'button'; g.className = 'szu'; g.setAttribute('data-tdszlap', ''); g.setAttribute('aria-label', 'Nézet és szűrés');
          g.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>'; fej.querySelector('.ker').before(g); }
      const kell = lap === 'teendok'; g.hidden = !kell;
      if(kell){ g.classList.toggle('jel', !!(tdSzuro || tdRend !== 'datum')); g.classList.toggle('on', !!tdSzLap); g.setAttribute('aria-expanded', String(!!tdSzLap)); } }
    // ＋ a kereső mellett – ott, ahol a lapnak van saját „Új …” művelete a fejlécben (Feladatok)
    { let u = fej.querySelector('.plu'); if(!u){ u = document.createElement('button'); u.type = 'button'; u.className = 'plu'; u.setAttribute('data-stuj', '');
          u.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'; fej.querySelector('.sor').appendChild(u); }
      const kell = ST_FEJ_UJ[lap]; u.hidden = !kell; if(kell) u.setAttribute('aria-label', kell); }
    // a fülsor a fix fejléc aljára kerül
    const sor = document.getElementById('szFulSor'); if(sor && sor.parentElement !== fej) fej.appendChild(sor);
    { const ks = document.getElementById('szKerSor') || (typeof szKerSorRajz === 'function' ? szKerSorRajz() : null); if(ks && ks.parentElement !== fej) fej.appendChild(ks); }
    // --- fő szám blokk ---
    { const el = hos.querySelector('.ki'), kh = esc(a.kicker || '') + (a.all && a.all[0] ? ` <span class="all a-${esc(a.all[1])}">${esc(a.all[0])}</span>` : '');
      if(el._h !== kh){ el.innerHTML = kh; el._h = kh; } el.hidden = !kh; }
    hos.classList.toggle('pz', !!a.pz); hos.classList.toggle('egy', !!a.egysor);
    set(hos, '.al', a.al || '');
    { const es = hos.querySelector('.esor'), eh = a.egysor ? `<b>${esc(a.egysor[0])}</b><span>${esc(a.egysor[1])}</span><em>${esc(a.egysor[2])}</em>` : '';
      if(es._h !== eh){ es.innerHTML = eh; es._h = eh; } es.hidden = !eh; }
    { const fo = a.egysor ? '' : (a.fo || ''), el = hos.querySelector('.fo');
      const szam = /^[−+\-]?[\d\s .,:%·/]+(Ft|%|kg|km|p|ó)?$/.test(fo) && /\d/.test(fo);
      const w = fo.split(' '), h = szam ? `<em>${esc(fo)}</em>` : `<em>${esc(w.slice(0, 2).join(' '))}</em>${w.length > 2 ? ' ' + esc(w.slice(2).join(' ')) : ''}`;
      if(el._h !== h){ el.innerHTML = h; el._h = h; } el.hidden = !fo; }
    { const cs = (a.csempe || []).map(([sz, c2, v, al, at]) => `<button type="button" class="${sz}" ${at}><span>${esc(c2)}</span><b>${esc(v)}</b><em>${esc(al)}</em></button>`).join('');
      const el = hos.querySelector('.cse'); if(el._h !== cs){ el.innerHTML = cs; el._h = cs; } el.hidden = !cs; }
    { const ch = (a.chips || []).map(([t, at]) => `<button type="button" ${at}>${esc(t)}</button>`).join('');
      const el = hos.querySelector('.chip'); if(el._h !== ch){ el.innerHTML = ch; el._h = ch; } el.hidden = !ch; }
    hos.hidden = ![...hos.children].some(x => x.tagName !== 'I' && !x.hidden);
    stFejMeret();
}
// a fix fejléc magassága → a tartalom ennyivel kezdődik lejjebb (kinyitott állapotban mérve)
function stFejMeret(){
    const fej = document.getElementById('stFej'); if(!fej || fej.hidden) return;
    const zs = fej.classList.contains('zsug'); if(zs) return;
    const h = Math.round(fej.getBoundingClientRect().height);
    if(document.body.style.getPropertyValue('--st-fej-h') !== h + 'px') document.body.style.setProperty('--st-fej-h', h + 'px');
}
// görgetéskor egy sorra zsugorodik
(function(){
    const fut = () => { const fej = document.getElementById('stFej'); if(!fej || fej.hidden) return;
        const y = window.scrollY, most = fej.classList.contains('zsug'), zs = most ? y > 8 : y > 40; if(most !== zs){ if(!zs) fej.classList.remove('zsug'); else { stFejMeret(); fej.classList.add('zsug'); } stFulMenuZar(); } };
    window.addEventListener('scroll', fut, { passive: true });
})();
// hónap lenyíló (Pénzügyek): az elmúlt 18 hónap és a következő
document.addEventListener('click', e => {
    const g = e.target.closest('[data-sthomenu]');
    if(g){ if(document.getElementById('stHoMenu')){ document.getElementById('stHoMenu').remove(); return; }
        const ma = pzMaHo(), l = []; for(let h = pzHoLep(ma, 1), i = 0; i < 19; i++, h = pzHoLep(h, -1)) l.push(h);
        if(!l.includes(pzTHo)) l.push(pzTHo);
        const m = document.createElement('div'); m.id = 'stHoMenu'; m.className = 'szm-ful-menu hib st-fulmenu st-homenu'; m.setAttribute('role', 'menu');
        m.innerHTML = l.map(h => `<button type="button" class="${h === pzTHo ? 'on' : ''}" data-sthoval="${h}"><span>${h === ma ? 'Ez a hónap' : esc(pzHoNev(h))}</span>${h === pzTHo ? '<svg class="pipa" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>' : ''}</button>`).join('');
        document.body.appendChild(m); const r = g.getBoundingClientRect(); m.style.top = (r.bottom + 8) + 'px'; m.style.right = Math.max(12, innerWidth - r.right) + 'px'; m.style.left = 'auto'; m.style.bottom = 'auto'; m.style.maxHeight = Math.max(160, innerHeight - r.bottom - 100) + 'px';
        m.querySelector('.on')?.scrollIntoView({ block: 'center' }); return; }
    const v = e.target.closest('[data-sthoval]');
    if(v){ document.getElementById('stHoMenu')?.remove(); pzTHo = v.dataset.sthoval; pzKerHat = 'ho'; pzCNyitva = ''; pzAKat = ''; pzFrissit(); return; }
    if(!e.target.closest('#stHoMenu, [data-ezhetval]')) document.getElementById('stHoMenu')?.remove();
});
window.addEventListener('scroll', () => document.getElementById('stHoMenu')?.remove(), { passive: true });
// az aktív fül chip: lenyíló az összes füllel
function stFulMenuZar(){ document.getElementById('stFulMenu')?.remove(); }
document.addEventListener('click', e => {
    const c = e.target.closest('[data-staful]');
    if(c){ if(document.getElementById('stFulMenu')) return stFulMenuZar();
        const m = document.createElement('div'); m.id = 'stFulMenu'; m.className = 'szm-ful-menu hib st-fulmenu'; m.setAttribute('role', 'menu');
        m.innerHTML = szFulok().map((f, i) => `<button type="button" class="${f.on ? 'on' : ''}" data-szful="${i}"><span>${esc(f.teljes)}</span>${f.on ? '<svg class="pipa" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>' : ''}</button>`).join('');
        document.body.appendChild(m); const r = c.getBoundingClientRect(); m.style.top = (r.bottom + 8) + 'px'; m.style.left = Math.max(12, r.left) + 'px'; m.style.right = 'auto'; m.style.bottom = 'auto'; m.style.maxHeight = Math.max(160, innerHeight - r.bottom - 100) + 'px';
        return; }
    if(e.target.closest('#stFulMenu [data-szful]')) setTimeout(stFulMenuZar, 0);
    else if(!e.target.closest('#stFulMenu')) stFulMenuZar();
    // hét lenyíló (Edzés): iOS-en a rejtett dátummező nem nyílik meg, ezért saját lista
    const hg = e.target.closest('[data-ezhetval]');
    if(hg){ if(document.getElementById('stHoMenu')){ document.getElementById('stHoMenu').remove(); return; }
        const most = ezHetfo(ezMa()), hsz = h => { const d = ezD(h); d.setDate(d.getDate() + 3); const j1 = new Date(d.getFullYear(), 0, 4); return 1 + Math.round(((d - j1) / 864e5 - 3 + ((j1.getDay() + 6) % 7)) / 7); };
        const l = []; for(let i = 8; i >= -16; i--) l.push(ezPlusz(most, 7 * i)); if(!l.includes(ezHet)) l.push(ezHet);
        const m = document.createElement('div'); m.id = 'stHoMenu'; m.className = 'szm-ful-menu hib st-fulmenu st-homenu'; m.setAttribute('role', 'menu');
        m.innerHTML = l.map(h => `<button type="button" class="${h === ezHet ? 'on' : ''}" data-sthetval="${h}"><span>${h === most ? 'Ez a hét' : `${hsz(h)}. hét`} <em style="font-style:normal;opacity:.6;font-weight:600">· ${esc(ezHetCim(h))}</em></span>${h === ezHet ? '<svg class="pipa" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>' : ''}</button>`).join('');
        document.body.appendChild(m); const r = hg.getBoundingClientRect(); m.style.top = (r.bottom + 8) + 'px'; m.style.right = Math.max(12, innerWidth - r.right) + 'px'; m.style.left = 'auto'; m.style.bottom = 'auto'; m.style.width = '250px'; m.style.maxHeight = Math.max(160, innerHeight - r.bottom - 100) + 'px';
        m.querySelector('.on')?.scrollIntoView({ block: 'center' }); return; }
    const hv = e.target.closest('[data-sthetval]');
    if(hv){ document.getElementById('stHoMenu')?.remove(); ezHet = hv.dataset.sthetval; const ma = ezMa(); ezStSel = ezHet === ezHetfo(ma) ? ma : ezHet; renderEdz(); return; }
});
window.stFejFrissit = stFejFrissit;
// Tranzakciók: görgetéskor a fejléc helyén vékony sáv (cím + összeg + kereső)
(function(){
    let sav = null;
    const fut = () => {
        const fej = document.getElementById('stFej');
        const kell = false;
        const all = on => { if(document.body.classList.contains('st-sav-be') !== on) document.body.classList.toggle('st-sav-be', on); };
        if(!kell){ if(sav && !sav.hidden) sav.hidden = true; all(false); return; }
        if(!sav){ sav = document.createElement('div'); sav.id = 'stPzSav'; sav.className = 'st-pzsav'; sav.hidden = true;
            sav.innerHTML = '<span><em></em><b></b></span><button type="button" aria-label="Keresés" data-stsavker><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg></button>';
            document.body.appendChild(sav); }
        const ker = document.querySelector('#pzNaplo .pz-ker-fo'), lent = (ker || fej).getBoundingClientRect().bottom < 8;
        const em = sav.querySelector('em'), bb = sav.querySelector('b');
        if(em.textContent !== fej.dataset.savcim) em.textContent = fej.dataset.savcim; if(bb.textContent !== fej.dataset.savossz) bb.textContent = fej.dataset.savossz;
        if(sav.hidden === lent) sav.hidden = !lent; all(lent);
    };
    window.addEventListener('scroll', fut, { passive: true }); window.addEventListener('resize', fut);
    new MutationObserver(fut).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('click', e => { if(e.target.closest('[data-stsavker]')){ scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => document.getElementById('pzKer')?.focus(), 350); } });
})();
(function(){ let t = 0; const fut = () => { clearTimeout(t); t = setTimeout(stFejFrissit, 90); };
    const ind = () => { const m = document.querySelector('.main'); if(!m) return setTimeout(ind, 300);
        new MutationObserver(muts => { if(muts.every(x => x.target.closest && x.target.closest('#stFej, #stHos'))) return;
            // lapváltáskor azonnal (még a kirajzolás előtt), hogy a fejléc és a fő szám blokk ne utólag ugorjon be
            if(muts.some(x => x.type === 'attributes' && x.target.classList && x.target.classList.contains('page') && !x.target.hidden)){ clearTimeout(t); try { stFejFrissit(); } catch(_){} return; }
            fut(); }).observe(m, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
        fut(); };
    ind(); window.addEventListener('sf-ter', fut); window.addEventListener('resize', fut);
    document.addEventListener('click', e => { const g = e.target.closest('[data-stenugr]'); if(!g) return;
        const c = [...document.querySelectorAll('#enBody .st-en-cs h3')].find(h => h.textContent === g.dataset.stenugr); if(c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
})();
function szFulSorRajz(){
    let sor = document.getElementById('szFulSor');
    if(!sor){ const mb = document.querySelector('.main > .mobile-bar'); if(!mb) return;
        sor = document.createElement('div'); sor.id = 'szFulSor'; sor.className = 'sz-ful-sor'; sor.setAttribute('role', 'tablist'); sor.hidden = true; mb.after(sor); }
    const f = szSavSzerk ? [] : szFulok(), rejt = f.length < 2;
    if(sor.hidden !== rejt) sor.hidden = rejt;
    if(szTer() === 'priv'){
        sor.classList.add('hib');
        const aktI = f.findIndex(x => x.on), lathato = f.length <= 3 ? f.map((x, i) => i) : aktI >= 3 ? [0, 1] : [0, 1, 2];
        const rejtett = f.map((x, i) => i).filter(i => !lathato.includes(i)), aktRejtve = rejtett.includes(aktI);
        const hh = lathato.map(i => `<button type="button" role="tab" class="${f[i].on ? 'on' : ''}" data-szful="${i}" aria-selected="${f[i].on}" title="${esc(f[i].teljes)}"><span>${esc(f[i].teljes.length <= 13 ? f[i].teljes : f[i].n)}</span></button>`).join('')
            + (rejtett.length ? `<button type="button" class="tobb${aktRejtve ? ' on' : ''}" data-szfultobb aria-label="További aloldalak">${aktRejtve ? `<span>${esc(f[aktI].teljes.length <= 13 ? f[aktI].teljes : f[aktI].n)}</span>` : ''}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>` : '');
        if(sor._html !== hh){ sor.innerHTML = hh; sor._html = hh; }
        sor._rejtett = rejtett;
        return;
    }
    sor.classList.remove('hib');
    // telefonon az aloldal-választó a fejlécben, a cím mellett lenyílóként (a fülsor rejtve, lásd stilus-1-01)
    { const mb = document.querySelector('.main > .mobile-bar'), cim = document.getElementById('mbTitle');
      let g = document.getElementById('mbAful');
      if(!g && mb && cim){ g = document.createElement('button'); g.type = 'button'; g.id = 'mbAful'; g.className = 'mb-aful'; g.setAttribute('data-staful', ''); g.setAttribute('aria-haspopup', 'menu'); cim.after(g); }
      if(g){ const akt = f.find(x => x.on), h = !rejt && akt ? `<span>${esc(akt.teljes)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>` : '';
          if(g._h !== h){ g.innerHTML = h; g._h = h; } if(g.hidden !== !h) g.hidden = !h;
          if(document.body.classList.contains('sf-mb-aful') !== !!h) document.body.classList.toggle('sf-mb-aful', !!h); } }
    const html = f.map((x, i) => `<button type="button" role="tab" class="${x.on ? 'on' : ''}${szFulVanIk(x.n) ? '' : ' szoveg'}" data-szful="${i}" aria-selected="${x.on}" title="${esc(x.teljes)}">${szFulIk(x.n)}<span>${esc(x.n)}</span></button>`).join('');
    if(sor._html !== html){ sor.innerHTML = html; sor._html = html; szFulSorIllesz(sor); }
}
// Telefonon oldalra húzással (a tartalmon) lehet a felső fülek között lépkedni: balra húzás = következő fül.
(function(){
    const KIHAGY = 'input, select, textarea, [contenteditable], canvas, .sf-cs-sor, #page-feladatok .fd-row, #regViews .rc, #ketorasViews .rc, .mobile-bar, .szm-also, .modal-overlay, .gk-ov, .nlw-ov';
    const vizszintesGorgo = el => { for(let x = el; x && x !== document.body; x = x.parentElement){
        if(x.scrollWidth > x.clientWidth + 2){ const o = getComputedStyle(x).overflowX; if(o === 'auto' || o === 'scroll') return true; } } return false; };
    let h = null;
    document.addEventListener('touchstart', e => {
        h = null; if(e.touches.length !== 1 || !matchMedia('(max-width:760px)').matches) return;
        const sor = document.getElementById('szFulSor'); if(!sor || sor.hidden) return;
        const x = e.touches[0].clientX; if(x < 26 || x > innerWidth - 26) return;   // a széleken a vissza-gesztus
        const t = e.target; if(!t.closest || !t.closest('.main') || t.closest(KIHAGY) || vizszintesGorgo(t)) return;
        // (a mindig jelen lévő, de rejtett ablakok – pl. #ugyModal – ne tiltsák le a húzást)
        if(document.querySelector('.modal-overlay:not([hidden]), .sidebar.open, #szFulMenu, .hv-zar, #stRog, #stFulMenu, #stHoMenu')) return;
        h = { x0: x, y0: e.touches[0].clientY, t0: Date.now() };
    }, { passive: true });
    document.addEventListener('touchmove', e => {
        if(!h) return; const dx = e.touches[0].clientX - h.x0, dy = e.touches[0].clientY - h.y0;
        if(Math.abs(dy) > 30 && Math.abs(dy) > Math.abs(dx)) h = null;
    }, { passive: true });
    document.addEventListener('touchend', e => {
        if(!h) return; const t = e.changedTouches[0], dx = t.clientX - h.x0, dy = t.clientY - h.y0, ido = Date.now() - h.t0; h = null;
        if(Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8 || ido > 700) return;
        const f = szFulok(), i = f.findIndex(x => x.on), j = i + (dx < 0 ? 1 : -1);
        if(i < 0 || j < 0 || j >= f.length || !f[j].b) return;
        f[j].b.click(); setTimeout(szAlsoFrissit, 60);
        const pg = document.querySelector('.main .page:not([hidden])'); if(pg && typeof sfLapBeusz === 'function') sfLapBeusz(pg, dx > 0);
        if(navigator.vibrate) try { navigator.vibrate(6); } catch(_){}
    }, { passive: true });
})();
// ===== Két kereső (telefon): fent a 🔍 az adott oldalon keres, a nagy (globális) kereső a középső gomb hosszú nyomására =====
// oldal → a saját keresőmezője (a lap keresősora telefonon rejtve, a fenti mező írja), + a mellé tartozó gombok
const SZ_KER = {
    penzugyek: { inp: '#pzKer', gomb: ['#pzJelolBtn', '#pzSzGomb'] },
    ugyfelek: { inp: '#regSearch' }, teendok: { inp: '[data-tdker]' }, ketoras: { inp: '#ketorasSearch' }, feladatok: { inp: '#fdSearch' },
    idd: { inp: '[data-iddbelso], [data-iddkeres]' }, gst: { inp: '[data-gstbelso], [data-gstkeres]' },
    edzes: { inp: '[data-ezgykeres]' }, onismeret: { inp: '[data-szker]' },
    enaplo: { nyit: '[data-nlkerg]' },
};
const szKerMezo = () => { const k = SZ_KER[szAktLap()]; return k && k.inp ? document.querySelector(`#page-${szAktLap()} :is(${k.inp})`) : null; };
function szKerSorRajz(){
    let sor = document.getElementById('szKerSor');
    if(!sor){ const ful = document.getElementById('szFulSor'); if(!ful) return null;
        sor = document.createElement('div'); sor.id = 'szKerSor'; sor.className = 'sz-ker-sor'; sor.hidden = true; ful.after(sor); }
    return sor;
}
function szOldalKer(ny){
    const sor = szKerSorRajz(); if(!sor) return;
    if(!ny){ const m = szKerMezo(); if(m && m.value){ m.value = ''; m.dispatchEvent(new Event('input', { bubbles: true })); }
        sor.hidden = true; document.body.classList.remove('sz-ker-nyit'); document.getElementById('szFulMenu')?.remove(); return; }
    const k = SZ_KER[szAktLap()];
    if(k && k.nyit){ document.querySelector(`#page-${szAktLap()} ${k.nyit}`)?.click(); setTimeout(() => document.querySelector(`#page-${szAktLap()} input[type="search"]`)?.focus(), 80); return; }
    const m = szKerMezo();
    if(!m){ if(typeof gkNyit === 'function') gkNyit(); return; }
    const ik = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.6-4.6"/></svg>';
    sor.innerHTML = `<label class="sz-ker-mezo">${ik}<input type="search" enterkeyhint="search" autocomplete="off" placeholder="${esc(m.placeholder || 'Keresés…')}" value="${esc(m.value)}"></label>
        ${(k.gomb || []).map((g, i) => `<button type="button" class="sz-ker-ik" data-szkergomb="${i}" aria-label="${esc(document.querySelector(g)?.getAttribute('aria-label') || '')}"></button>`).join('')}
        <button type="button" class="sz-ker-x" data-szkerzar aria-label="Keresés bezárása"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        <button type="button" class="sz-ker-mind" data-szkermind${m.value ? '' : ' hidden'}>Keresés mindenhol: <b>„${esc(m.value)}”</b> ›</button>`;
    szKerGombFrissit();
    sor.hidden = false; document.body.classList.add('sz-ker-nyit');
    const inp = sor.querySelector('input'); inp.focus();
}
// a lap saját gombjainak (☑, szűrő) tükre a kereső mellett – ikon és bekapcsolt állapot átvéve
function szKerGombFrissit(){
    const sor = document.getElementById('szKerSor'), k = SZ_KER[szAktLap()]; if(!sor || sor.hidden && !document.body.classList.contains('sz-ker-nyit') || !k) return;
    sor.querySelectorAll('[data-szkergomb]').forEach(b => { const o = document.querySelector(k.gomb[+b.dataset.szkergomb]); b.hidden = !o; if(!o) return;
        const svg = o.querySelector('svg'); const h = svg ? svg.outerHTML : ''; if(b._h !== h){ b.innerHTML = h; b._h = h; }
        b.classList.toggle('on', o.classList.contains('on')); });
}
// a 🔍 pöttyöt kap, ha az oldalon keresés vagy szűrő van érvényben (hogy lásd: nem a teljes listát nézed)
function szKerJelzes(){
    const g = document.getElementById('mbKerG'); if(!g) return;
    const m = szKerMezo(), sz = szAktLap() === 'penzugyek' && /aktív/.test(document.getElementById('pzSzGomb')?.getAttribute('aria-label') || '');
    g.classList.toggle('jel', !!(m && m.value) || sz);
    szKerGombFrissit();
}
document.addEventListener('input', e => {
    const inp = e.target.closest && e.target.closest('#szKerSor input'); if(!inp) return;
    const mind = document.querySelector('#szKerSor [data-szkermind]');
    if(mind){ mind.hidden = !inp.value.trim(); mind.querySelector('b').textContent = '„' + inp.value.trim() + '”'; }
    const m = szKerMezo(); if(!m) return; m.value = inp.value; m.dispatchEvent(new Event('input', { bubbles: true }));
});
document.addEventListener('keydown', e => { if(e.key === 'Enter' && e.target.closest && e.target.closest('#szKerSor input')) e.target.blur(); });
document.addEventListener('click', e => {
    if(e.target.closest('#mbKerG')){ e.stopImmediatePropagation(); szOldalKer(!document.body.classList.contains('sz-ker-nyit')); return; }
    if(e.target.closest('[data-szkerzar]')){ szOldalKer(false); return; }
    // a nagy kereső ugyanazzal a szöveggel (ha az oldalon nincs meg, amit keresel)
    if(e.target.closest('[data-szkermind]')){ const q = document.querySelector('#szKerSor input')?.value || ''; szOldalKer(false);
        if(typeof gkNyit === 'function'){ gkNyit(); const gi = document.querySelector('#gkOv input'); if(gi){ gi.value = q; gi.dispatchEvent(new Event('input', { bubbles: true })); } } return; }
    const g = e.target.closest('[data-szkergomb]');
    if(g){ const k = SZ_KER[szAktLap()]; document.querySelector(k && k.gomb[+g.dataset.szkergomb])?.click(); setTimeout(szKerJelzes, 60); }
}, true);
(function(){
    let t = 0; new MutationObserver(() => { clearTimeout(t); t = setTimeout(szKerJelzes, 150); }).observe(document.querySelector('.main') || document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'aria-label', 'class'] });
    // lapváltáskor a nyitott oldalkereső bezárul
    let lap = ''; setInterval(() => { const a = szAktLap(); if(a !== lap){ lap = a; if(document.body.classList.contains('sz-ker-nyit')){ const s = document.getElementById('szKerSor'); if(s) s.hidden = true; document.body.classList.remove('sz-ker-nyit'); } } }, 400);
})();
// hosszú nyomás a középső gombon (SZEM): a gyors rögzítés lapja („Mit rögzítesz?”); rövid koppintás: Ma
(function(){
    let ido = 0, hosszu = false;
    const vege = () => { clearTimeout(ido); ido = 0; };
    document.addEventListener('pointerdown', e => {
        if(!e.target.closest('#szGomb') || szTer() !== 'priv') return; hosszu = false; vege();
        ido = setTimeout(() => { hosszu = true; ido = 0; if(navigator.vibrate) try { navigator.vibrate(12); } catch(_){}
            try { store.save('sf_gyors_tipp', 9); } catch(_){} document.getElementById('szKerTipp')?.remove();
            if(window.stoaAktiv && window.stoaAktiv() && typeof stHangNyit === 'function') stHangNyit(true); else szLapNyit(true); }, 450);
    }, true);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => document.addEventListener(t, e => { if(e.target.closest && e.target.closest('#szGomb')) vege(); }, true));
    // a felengedés utáni kattintás (a gomb vagy a már kinyílt lap hátterén) ne csukja be / ne navigáljon
    document.addEventListener('click', e => { if(hosszu){ e.stopImmediatePropagation(); e.preventDefault(); hosszu = false; } }, true);
    document.addEventListener('pointerup', () => { if(hosszu) setTimeout(() => { hosszu = false; }, 400); }, true);
    document.addEventListener('contextmenu', e => { if(e.target.closest('#szGomb')) e.preventDefault(); });
    // az első néhány alkalommal egy apró súgó a gomb fölött
    setTimeout(() => { let n = 0; try { n = +store.load('sf_gyors_tipp', 0) || 0; } catch(_){}
        if(true || n >= 3 || szTer() !== 'priv' || !matchMedia('(max-width:760px)').matches || !document.getElementById('szGomb')) return;
        try { store.save('sf_gyors_tipp', n + 1); } catch(_){}
        const t = document.createElement('div'); t.id = 'szKerTipp'; t.className = 'sz-ker-tipp'; t.textContent = 'Tartsd nyomva a gyors rögzítéshez';
        document.body.appendChild(t); setTimeout(() => t.classList.add('ki'), 3600); setTimeout(() => t.remove(), 4100);
    }, 3500);
})();
// Görgetés helyett csak annyi fül látszik, amennyi kifér; a többi a „…” gomb mögé kerül (a kiválasztott mindig látszik).
function szFulSorIllesz(sor){
    sor._rejtett = [];
    if(sor.hidden || sor.scrollWidth <= sor.clientWidth + 1) return;
    const tobb = document.createElement('button'); tobb.type = 'button'; tobb.className = 'tobb'; tobb.setAttribute('data-szfultobb', ''); tobb.setAttribute('aria-label', 'További fülek');
    tobb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>';
    sor.appendChild(tobb);
    const gombok = [...sor.querySelectorAll('button[data-szful]')];
    for(let i = gombok.length - 1; i >= 0 && sor.scrollWidth > sor.clientWidth + 1; i--){
        if(gombok[i].classList.contains('on')) continue;
        gombok[i].classList.add('rejt'); sor._rejtett.unshift(+gombok[i].dataset.szful);
    }
}
const szVanUj = () => { const akt = szAktLap(); return !!(akt === 'privma' || akt === 'egeszseg' || SZ_UJ[akt] || document.querySelector(`#page-${akt} .sf-also-plusz`)); };
function szFabFrissit(){
    // lebegő ＋ (jobb alul, a sáv fölött): ott, ahol van mit létrehozni – a kapszulás oldalakon a ＋ a kapszulában van
    const pl = document.getElementById('szFab');
    // csak változáskor írjuk (a hidden attribútumot a lapfigyelő is nézi – különben körbe futna)
    if(pl && !pl.hidden) pl.hidden = true;
    const mp = document.getElementById('mbPlusz'), nincs = !szVanUj();
    if(mp && mp.hidden !== nincs) mp.hidden = nincs;
}
function szFulMenuNyit(){
    szFulMenuZar(); const fulok = szFulok(), sor = document.getElementById('szFulSor'), idx = (sor && sor._rejtett) || []; if(!idx.length) return;
    const m = document.createElement('div'); m.id = 'szFulMenu'; m.className = 'szm-ful-menu fent';
    const stoa = szTer() === 'priv'; if(stoa) m.classList.add('hib');
    m.innerHTML = idx.map(i => fulok[i] && `<button type="button" class="${fulok[i].on ? 'on' : ''}" data-szful="${i}">${szFulIk(fulok[i].n)}<span>${esc(fulok[i].teljes)}</span>${stoa && fulok[i].on ? '<svg class="pipa" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>' : ''}</button>`).filter(Boolean).join('');
    const r = sor.querySelector('.tobb')?.getBoundingClientRect(); if(r) m.style.top = Math.round(r.bottom + 8) + 'px';
    document.body.appendChild(m);
}
// ---- félkör menü: a középső gombra koppintva 4 kedvenc oldal + „Minden” ----
function szFanNyit(ny){
    const f = document.getElementById('szFan'), g = document.getElementById('szGomb'); if(!f || !g) return;
    if(ny){
        szFulMenuZar();
        const lapok = szLapok(), akt = szAktLap();
        // a Ma (SZEM) / Sikerfüzet (OVB) mindig a félkör közepén, körülötte a kedvencek, a végén a „Minden”
        const kozep = SZ_KOZEP[szTer()], elem = l => { const x = lapok.find(y => y.lap === l); return x && { lap: l, svg: x.svg, n: SZ_ROVID[l] || x.n }; };
        const tobbi = szSavLista().filter(l => l !== kozep).map(elem).filter(Boolean).slice(0, 3), kozepE = elem(kozep);
        const elemek = [...tobbi, { lap: 'en', svg: SZ_MIND_SVG, n: 'Minden' }];
        if(kozepE) elemek.splice(Math.floor((elemek.length + 1) / 2), 0, kozepE);
        const N = elemek.length;
        // félkör-ív a gomb fölött (180°→0°): a két szélső elem a középső gombbal egy vonalban, hogy hüvelykujjal minden elérhető legyen
        f.querySelector('.szm-fan-ivek').innerHTML = elemek.map((x, i) => { const a = Math.PI * (180 - 180 * (N > 1 ? i / (N - 1) : .5)) / 180;
            return `<button type="button" class="${x.lap === akt ? 'akt' : ''}" data-szfan="${x.lap}" style="--x:${(Math.cos(a) * Math.min(98, (innerWidth - 80) / 2)).toFixed(0)}px;--y:${(-Math.sin(a) * 104).toFixed(0)}px;--d:${i * 25}ms">${x.svg}<span>${esc(x.n)}</span></button>`; }).join('');
        f.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => { f.classList.add('ny'); g.classList.add('ny'); }));
        if(navigator.vibrate) try { navigator.vibrate(8); } catch(e){}
    } else {
        f.classList.remove('ny'); g.classList.remove('ny');
        setTimeout(() => { if(!f.classList.contains('ny')) f.hidden = true; }, 260);
    }
}
// ---- ＋ lap ----
// a gyors rögzítés lapja: soronként a mai állapot és egy gomb (kulcs, ikon, név, szín)
const SZ_GYORS = [['szokas', 'pipadoboz', 'Szokás', 'zold'], ['naplo', 'jegyzet', 'Napló', 'kek'], ['suly', 'merleg', 'Súly', 'acel'],
    ['edzes', 'sulyzo', 'Edzés', 'cian'], ['kiadas', 'kartya', 'Kiadás', 'narancs']];
let szLapNezet = '';
async function szVarElem(sel, ms){ const vege = Date.now() + (ms || 4000); while(Date.now() < vege){ const el = document.querySelector(sel); if(el) return el; await new Promise(r => setTimeout(r, 100)); } return null; }
function szLapNyit(ny){
    const h = document.getElementById('szLap'); if(!h) return;
    if(ny){ szLapNezet = ''; szLapRajz(); h.hidden = false; requestAnimationFrame(() => h.classList.add('nyitva')); }
    else { h.classList.remove('nyitva'); setTimeout(() => { if(!h.classList.contains('nyitva')) h.hidden = true; }, 200); }
}
async function szLapRajz(){
    const b = document.querySelector('#szLap .szm-lap-b'); if(!b) return;
    if(szLapNezet === 'szokas'){
        b.innerHTML = window.sfVaz(2);
        const sz = await prvBetolt('szokasok'), ma = ezMa();
        const l = szAktiv(sz).filter(h => szEsedekes(h, ma)), all = szNapiAllas(sz, ma);
        b.innerHTML = `<div class="szm-lap-fej"><button type="button" class="szm-lap-vissza" data-szlapnez="">‹</button><h5>Mai szokások <span>${all.kesz} / ${all.es}</span></h5></div>
            ${l.length ? `<div class="ma-szok szm-lap-szok">${l.map(h => szPipaHtml(sz, h, ma, true).replace('data-szpipa=', 'data-szlappipa=')).join('')}</div>`
                : '<p class="pv-megj">Mára nincs esedékes szokás.</p>'}`;
        return;
    }
    if(szLapNezet === 'suly'){
        await ezBetolt('torzs').catch(() => null);
        const mer = ezMeresek().slice().sort((a, x) => a.d.localeCompare(x.d)), ut = mer[mer.length - 1];
        b.innerHTML = `<div class="szm-lap-fej"><button type="button" class="szm-lap-vissza" data-szlapnez="">‹</button><h5>Mai testsúly</h5></div>
            <div class="szm-lap-suly"><input type="text" inputmode="decimal" data-szlapkg placeholder="${ut ? ezMKg(ut.kg) : 'pl. 82,4'}" aria-label="Testsúly (kg)"><span>kg</span><button type="button" class="btn primary" data-szlapkgment>Mentés</button></div>
            ${ut ? `<p class="pv-megj">Legutóbb: ${ezMKg(ut.kg)} kg · ${esc(prvDatumSzo(ut.d))}</p>` : ''}`;
        setTimeout(() => b.querySelector('[data-szlapkg]')?.focus(), 250);
        return;
    }
    // Stoa: a Rögzítés panel (szem-design/handoff – „Kiemelt” rács: 2 nagy csempe + 10 kicsi)
    if(szTer() === 'priv'){ b.innerHTML = szRogHtml(); return; }
    // főnézet: „Ma” – soronként hol tartasz ma, egy koppintással rögzítesz
    const ma = ezMa(), d = new Date();
    const sor = (k, al, jobb) => { const g = SZ_GYORS.find(x => x[0] === k);
        return `<button type="button" class="szm-ma-sor" data-szgyors="${k}">${sfIkonLap(g[1], g[3])}<span class="t"><b>${g[2]}</b><small>${al}</small></span>${jobb || ''}</button>`; };
    const rajz = a => { b.innerHTML = `<div class="szm-ma-fej"><h5>Ma</h5><span>${esc(PRV_NAP[d.getDay()])}, ${esc(PRV_HO[d.getMonth()].slice(0, 3))}. ${d.getDate()}.</span></div>
        <div class="szm-ma-lista">${SZ_GYORS.map(([k]) => a ? a[k] : sor(k, '<i class="szm-ma-vaz"></i>')).join('')}</div>`; };
    rajz(null);
    const cta = t => `<span class="szm-ma-cta">${t}</span>`;
    const [sz] = await Promise.all([prvBetolt('szokasok').catch(() => null), ezBetolt('torzs').catch(() => null), ezBetolt('strava').catch(() => null),
        ezEvekBetolt(ma).catch(() => null), nlBeall().then(() => nlEv(ma.slice(0, 4))).catch(() => null),
        pzLoadKat().catch(() => null), Promise.all([pzLoadTorzs(), pzLoadTranz(pzMaHo())]).catch(() => null)]);
    if(szLapNezet !== '' || !document.getElementById('szLap') || document.getElementById('szLap').hidden) return;
    const a = {};
    // szokás: pöttyök a mai esedékesekből
    const all = sz ? szNapiAllas(sz, ma) : { es: 0, kesz: 0 };
    a.szokas = sor('szokas', all.es ? (all.kesz >= all.es ? 'mind kész ma' : `${all.kesz} / ${all.es} kész ma`) : 'mára nincs esedékes',
        all.es ? `<span class="szm-ma-pip">${Array.from({ length: Math.min(all.es, 8) }, (_, i) => `<i${i < all.kesz ? ' class="on"' : ''}></i>`).join('')}</span>` : '');
    // napló
    let mai = []; try { mai = nlNapBej(ma); } catch(_){}
    const ut = mai[mai.length - 1];
    a.naplo = sor('naplo', ut ? (ut.h ? `kész · ${esc(NL_HANG_SZO[ut.h])}` : 'kész') + (mai.length > 1 ? ` · ${mai.length} bejegyzés` : '') : 'még nincs mai bejegyzés',
        ut ? `<span class="szm-ma-ok">${sfIkon('pipa')}</span>` : cta('Írok'));
    // súly
    const mer = ezMeresek().slice().sort((x, y) => x.d.localeCompare(y.d)), um = mer[mer.length - 1];
    a.suly = sor('suly', um ? `${um.d === ma ? 'ma' : 'legutóbb'} ${ezMKg(um.kg)} kg${um.d === ma ? '' : ' · ' + esc(prvDatumSzo(um.d))}` : 'még nincs mérés',
        um && um.d === ma ? `<span class="szm-ma-ok">${sfIkon('pipa')}</span>` : cta('+ mérés'));
    // edzés
    const nl = ezNapLista(ma), edz = nl.filter(e => e.sport !== 'pih'), pih = nl.some(e => e.sport === 'pih');
    const kesz = edz.filter(e => ['ok', 'resz'].includes(ezEr(e, ma).a)).length;
    a.edzes = sor('edzes', edz.length ? `ma: ${esc(edz.map(e => e.n).join(', '))} · ${kesz >= edz.length ? 'kész' : kesz ? `${kesz} / ${edz.length} kész` : 'még nincs kész'}`
        : pih ? 'pihenőnap' : 'mára nincs betervezve', edz.length && kesz >= edz.length ? `<span class="szm-ma-ok">${sfIkon('pipa')}</span>` : cta('+ edzés'));
    // kiadás
    const tet = (pzTranz[pzMaHo()] || []).filter(t => pzKi(t) && t.d === ma), ossz = tet.reduce((x, t) => x + (t.o || 0), 0);
    a.kiadas = sor('kiadas', tet.length ? `ma ${tet.length} tétel · ${pzFt(ossz)} Ft` : 'ma még nincs költés', cta('+ tétel'));
    rajz(a);
}
// ---- Stoa: Rögzítés panel ----
const SZ_ROG = [
    ['koltes', 'Költés', 'kartya'], ['edzes', 'Edzés kész', 'sulyzo'],
    ['bevetel', 'Bevétel', 'trend'], ['viz', 'Víz +1', 'csepp'], ['alvas', 'Alvás', 'hold'], ['suly', 'Testsúly', 'merleg'], ['szokas', 'Szokás', 'pipadoboz'],
    ['naplo', 'Napló', 'jegyzet'], ['link', 'Link', 'jobbra'], ['esemeny', 'Esemény', 'naptar'], ['jegyzet', 'Jegyzet', 'ceruza'], ['kiszemelt', 'Kiszemelt', 'kosar'] ];
function szRogHtml(){
    const akt = szAktLap(), lapNev = (SZ_ROVID[akt] || (szLapok().find(x => x.lap === akt) || {}).n || '');
    const ctx = akt && akt !== 'privma' && akt !== 'en' && szVanUj() ? `<button type="button" class="szr-ctx" data-szrog="ctx"><span><em>Ehhez az oldalhoz</em><b>Új · ${esc(lapNev)}</b></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>` : '';
    let ut = ''; try { ut = localStorage.getItem('stoa_rog_utolso') || ''; } catch(_){}
    const u = SZ_ROG.find(x => x[0] === ut);
    const ismet = u ? `<button type="button" class="szr-ismet" data-szrog="${u[0]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5"/></svg>Ismét: ${esc(u[1])}</button>` : '';
    const [n1, n2, ...tobbi] = SZ_ROG;
    const nagy = (x, cls) => `<button type="button" class="szr-nagy ${cls}" data-szrog="${x[0]}">${sfIkon(x[2])}<b>${esc(x[1])}</b></button>`;
    return `<div class="szr"><div class="szr-fej"><h3>Mit rögzítesz?</h3><button type="button" class="szr-x" data-szrogzar aria-label="Bezárás"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>
        ${ctx}${ismet ? `<div class="szr-ismet-sor">${ismet}</div>` : ''}
        <div class="szr-nagyok">${nagy(n1, 'a1')}${nagy(n2, 'a2')}</div>
        <div class="szr-racs">${tobbi.map(x => `<button type="button" class="szr-k" data-szrog="${x[0]}"><i>${sfIkon(x[2])}</i><span>${esc(x[1])}</span></button>`).join('')}</div></div>`;
}
function stoaToast(szoveg, ik){
    document.getElementById('stoaToast')?.remove();
    const t = document.createElement('div'); t.id = 'stoaToast'; t.className = 'stoa-toast'; t.setAttribute('role', 'status');
    t.innerHTML = `<i>${sfIkon(ik || 'pipa')}</i><span><em>Rögzítve</em><b>${esc(szoveg)}</b></span>`;
    document.body.appendChild(t); requestAnimationFrame(() => t.classList.add('be'));
    setTimeout(() => t.classList.remove('be'), 2200); setTimeout(() => t.remove(), 2600);
}
async function szUjOldalon(lap){
    szMenj(lap);
    const sel = SZ_UJ[lap] ? SZ_UJ[lap].split(',').map(x => `#page-${lap} ${x.trim()}`).join(', ') : `#page-${lap} .sf-also-plusz`;
    const g = await szVarElem(sel, 3000); if(g) g.click();
}
async function szRog(k){
    try { if(k !== 'ctx') localStorage.setItem('stoa_rog_utolso', k); } catch(_){}
    if(k === 'ctx' || k === 'koltes' || k === 'edzes' || k === 'naplo'){ return szGyors(k === 'koltes' ? 'kiadas' : k); }
    if(k === 'szokas' || k === 'suly'){ szLapNezet = k; return szLapRajz(); }
    szLapNyit(false);
    if(k === 'bevetel'){ await Promise.all([pzLoadKat(), pzLoadTorzs(), pzLoadTranz(pzMaHo())]).catch(() => null); pzTHo = pzMaHo(); return pzTetelModal(null, { t: 'bev' }); }
    if(k === 'viz'){ await nlEv(ezMa().slice(0, 4)).catch(() => null); maEgValt('viz', 1); const v = ((PRV[nlEvKulcs(ezMa().slice(0, 4))] || {}).eg || {})[ezMa()]; return stoaToast(`Víz · ${(v && v.viz) || 1}. pohár`, 'csepp'); }
    if(k === 'alvas') return szMenj('egeszseg');
    const lap = { jegyzet: 'jegyzetek', link: 'jegyzetek', kiszemelt: 'kiszemelt', esemeny: 'emberek' }[k];
    if(lap) return szUjOldalon(lap);
}
document.addEventListener('click', e => {
    const r = e.target.closest('[data-szrog]'); if(r){ e.preventDefault(); szRog(r.dataset.szrog); return; }
    if(e.target.closest('[data-szrogzar]')) szLapNyit(false);
});
async function szGyors(k){
    if(k === 'szokas' || k === 'suly'){ szLapNezet = k; szLapRajz(); return; }
    if(k === 'ctx'){ const c = document.querySelector('.page:not([hidden]) .sf-also-plusz'); szLapNyit(false); if(c) c.click(); return; }
    szLapNyit(false);
    if(k === 'kiadas'){
        await Promise.all([pzLoadKat(), pzLoadTorzs(), pzLoadTranz(pzMaHo())]).catch(() => null);
        pzTHo = pzMaHo(); pzTetelModal(null, { t: 'ki' }); return;
    }
    const cel = { edzes: ['edzes', '#page-edzes [data-ezuj]'], naplo: ['enaplo', '#page-enaplo [data-nluj]'], cel: ['celok', '#page-celok [data-cluj]'] }[k];
    if(!cel) return;
    szMenj(cel[0]);
    const g = await szVarElem(cel[1]); if(g) g.click();
}
document.addEventListener('click', async e => {
    if(szTer() === 'priv' && e.target.closest('#mbTitle') && matchMedia('(max-width:760px)').matches && szAktLap() !== 'en'){ szMenj('en'); return; }
    if(e.target.closest('#szGomb')){ szFanNyit(false); if(szTer() === 'priv') stRogNyit('fo'); else szMenj(SZ_KOZEP[szTer()]); return; }
    const fan = e.target.closest('[data-szfan]'); if(fan){ szFanNyit(false); szMenj(fan.dataset.szfan); return; }
    if(e.target.closest('#szFan')){ szFanNyit(false); return; }
    if(!e.target.closest('#szFulMenu, [data-szfultobb]')) szFulMenuZar();
    const cs = e.target.closest('[data-szcsillag]');
    if(cs){ e.preventDefault(); e.stopPropagation();
        const lap = cs.dataset.szcsillag, k = SZ_KOZEP[szTer()]; let l = szSavLista().filter(x => x !== k);
        l = l.includes(lap) ? l.filter(x => x !== lap) : [...l, lap].slice(-2);   // 2 hely – a legrégebbi esik ki
        szSavMent([k, ...l]); window.sfShowEn(); return; }
    const fl = e.target.closest('[data-szful]');
    if(fl){ const f = szFulok()[+fl.dataset.szful]; szFulMenuZar(); if(f && f.b){ f.b.click(); window.scrollTo(0, 0); setTimeout(szAlsoFrissit, 60); } return; }
    if(e.target.closest('[data-szfultobb]')){ if(document.getElementById('szFulMenu')) szFulMenuZar(); else szFulMenuNyit(); return; }
    const m = e.target.closest('[data-szmenj]');
    if(m){
        // szerkesztés közben a sávon két ikonra koppintva helyet cserélnek
        if(szSavSzerk && m.closest('#szAlso') && m.dataset.szmenj !== 'en'){
            const l = m.dataset.szmenj;
            if(!szCsere || szCsere === l){ szCsere = szCsere === l ? null : l; szAlsoFrissit(); return; }
            const sav = szSavLista(), i = sav.indexOf(szCsere), j = sav.indexOf(l);
            [sav[i], sav[j]] = [sav[j], sav[i]]; szCsere = null; szSavMent(sav); return;
        }
        if(szSavSzerk && m.closest('#enBody')){
            const l = m.dataset.szmenj, sav = szSavLista();
            if(sav.includes(l)) szSavMent(sav.filter(x => x !== l));
            else if(sav.length < SZ_HELY) szSavMent([...sav, l]);
            window.sfShowEn(); return;
        }
        szMenj(m.dataset.szmenj); return;
    }
    if(e.target.closest('#mbPlusz, #szFab, [data-szkapuj]')){ szUjInditas(); return; }
    if(e.target.closest('[data-szkeres]')){ if(typeof gkNyit === 'function') gkNyit(); else document.getElementById('navKereso')?.click(); return; }
    if(e.target.closest('[data-szplusz]')){ e.preventDefault(); szLapNyit(true); return; }
    if(e.target.closest('.en-szerk[data-szszerk]')){ szSavSzerk = !szSavSzerk; szCsere = null; szAlsoFrissit(); window.sfShowEn(); return; }
    if(e.target.closest('[data-szvalt]')){ szSavSzerk = false; if(window.sfTerValt) window.sfTerValt(szTer() === 'priv' ? 'ovb' : 'priv'); return; }
    const va = e.target.closest('[data-szva]'); if(va){ document.querySelector(`#viewAsLista [data-viewas="${va.dataset.szva}"]`)?.click(); setTimeout(() => window.sfShowEn(), 50); return; }
    if(e.target.closest('[data-szbeall]')){ document.getElementById('sfZarBtn')?.click(); return; }
    if(e.target.closest('[data-szkilep]')){ document.getElementById('logoutBtn')?.click(); return; }
    const h = e.target.closest('#szLap'); if(!h) return;
    if(e.target === h){ szLapNyit(false); return; }
    const gy = e.target.closest('[data-szgyors]'); if(gy){ szGyors(gy.dataset.szgyors); return; }
    const nz = e.target.closest('[data-szlapnez]'); if(nz){ szLapNezet = nz.dataset.szlapnez; szLapRajz(); return; }
    const pp = e.target.closest('[data-szlappipa]');
    if(pp){ const d = await prvBetolt('szokasok'); szValt(d, pp.dataset.szlappipa, pp.dataset.sznap); prvFrissit(); szLapRajz(); return; }
    if(e.target.closest('[data-szlapkgment]')){
        const i = h.querySelector('[data-szlapkg]'), kg = ezSzam(i.value);
        if(!kg || kg < 20 || kg > 400){ i.classList.add('hibas'); i.focus(); return; }
        await ezBetolt('torzs'); const d = ezMa();
        const l = ezMeresek().filter(x => x.d !== d); l.push(ezTiszta({ d, kg: Math.round(kg * 10) / 10 }));
        ezAdat.torzs.meresek = l.sort((a, x) => a.d.localeCompare(x.d)); ezMent('torzs');
        szLapNyit(false); if(prvLap('privma')) renderPrivMa(); if(prvLap('egeszseg') && typeof renderEgeszseg === 'function') renderEgeszseg();
        return;
    }
});
document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && document.getElementById('szLap')?.classList.contains('nyitva')) szLapNyit(false);
    if(e.key === 'Enter' && e.target.matches && e.target.matches('[data-szlapkg]')) document.querySelector('[data-szlapkgment]')?.click();
});
// ---- Én oldal: a többi SZEM-modul csempékben (a menü alapján, így a tiltott lapok nem látszanak) ----
const EN_LEIRAS = { home: 'naptár, mai nap, heti terv', feladatok: 'teendők, határidők', havi: 'havi és heti számok', eves: 'az év célszámai', pg: 'új munkatársak bedolgozása', csendes: 'heti önreflexió, akcióterv',
    ugyfelek: 'ügyfelek, ajánlások', ketoras: 'karrier-jelöltek', csapatterv: 'a csapat havi terve', kovetkezo: 'utódjelöltek', struktura: 'a csapat felépítése', sablonok: 'üzenet- és e-mail-sablonok',
    prezik: 'bemutatók', tervezet: 'ajánlati tervezet PDF-ben', idd: 'vizsgafelkészítés', gst: 'vizsgafelkészítés', tudastar: 'tudásbázis, control', privma: 'a mai nap egy helyen', penzugyek: 'költések, keretek, számlák', celok: 'célok, vízió, haladás', szokasok: 'napi és heti szokások, sorozatok', onismeret: 'életkerék, szabályaim, értékek', edzes: 'edzésterv, Strava, csúcsok', egeszseg: 'testsúly, alvás, mérések',
    enaplo: 'napi bejegyzések, hangulat', konyvek: 'amit olvasol, olvasási lista', mentesek: 'elmentett cikkek, linkek', kiszemelt: 'amit szeretnél megvenni', gardrob: 'cipők, ruhák – mi hol van', teendok: 'teendők – írd vagy mondd', emberek: 'születésnapok, programok', jegyzetek: 'jegyzetek, ötletek' };
// Stoa Összes: csoportok (Napi · Test · Fejlődés · Gyűjtemények), kártyánként illusztráció és ★
const ST_EN_CSOP = [['Napi', ['teendok', 'penzugyek', 'szokasok', 'enaplo', 'feladatok']], ['Test', ['edzes', 'egeszseg']], ['Fejlődés', ['celok', 'onismeret', 'konyvek']], ['Gyűjtemények', ['mentesek', 'kiszemelt', 'gardrob', 'emberek', 'jegyzetek', 'linkek']]];
const ST_EN_IK = { privma:'sun', penzugyek:'wallet', szokasok:'calendar-check', enaplo:'notebook-pen', feladatok:'square-check', teendok:'square-check', edzes:'dumbbell', egeszseg:'heart-pulse', celok:'target', onismeret:'brain', konyvek:'book-open', mentesek:'bookmark', kiszemelt:'shopping-bag', gardrob:'shirt', emberek:'calendar-heart', jegyzetek:'notebook-text', linkek:'globe' };
function stEnCsoportok(sav){
    const lapok = szLapok().filter(x => x.lap !== 'en');
    const csop = ST_EN_CSOP.map(([n, l]) => [n, lapok.filter(x => l.includes(x.lap))]);
    const tobbi = lapok.filter(x => !ST_EN_CSOP.some(([, l]) => l.includes(x.lap)));
    if(tobbi.length) csop.unshift(['', tobbi]);
    let i = 0;
    return csop.filter(([, l]) => l.length).map(([n, l]) => `<section class="st-en-cs">${n ? `<h3>${n}</h3>` : ''}<div class="st-en-racs">${l.map(x => { const bent = sav.includes(x.lap), j = i++;
        return `<button type="button" class="st-en-k" data-szmenj="${x.lap}">${x.lap !== 'privma' ? `<span class="cs${bent ? ' on' : ''}" role="button" data-szcsillag="${x.lap}" aria-label="${bent ? 'Kivétel a kedvencek közül' : 'Kedvenc (alsó sáv)'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2-6.2 3.2L7 14.2 2 9.3l6.9-1z"/></svg></span>` : ''}
            <span class="ik${x.lap === 'edzes' ? ' c' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${(window.LUCIDE || {})[ST_EN_IK[x.lap] || 'sparkles'] || ''}</svg></span><b>${esc(x.n)}</b><em>${esc(EN_LEIRAS[x.lap] || '')}</em></button>`; }).join('')}</div></section>`).join('');
}
document.addEventListener('click', e => {
    const g = e.target.closest('[data-stfiok]'), m = document.querySelector('.st-fiok-m');
    if(g && m){ m.hidden = !m.hidden; g.setAttribute('aria-expanded', String(!m.hidden)); return; }
    if(m && !m.hidden && !e.target.closest('.st-fiok-m')) m.hidden = true;
});
window.sfShowEn = function(){
    const host = document.getElementById('enBody'); if(!host) return;
    const priv = szTer() === 'priv', cim = priv ? 'Összes' : 'Menü';
    sfMbCim('en', cim);
    queueMicrotask(() => { const t = document.getElementById('mbTitle'); if(t && !document.getElementById('page-en')?.hidden) t.textContent = cim; });
    const sav = szSavLista(), u = window.sfCurrentUser || {};
    const nev = (u.name || u.displayName || u.email || '').trim(), mon = nev.split(/\s+/).filter(Boolean).map(x => x[0]).slice(0, 2).join('').toUpperCase() || 'SZ';
    const ik = p => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
    host.innerHTML = `<div class="en-profil card"><span class="en-av">${esc(mon)}</span><div class="en-pn"><b>${esc(nev || 'Saját fiók')}</b><span>${priv ? 'Privát mód · Stoa' : 'Sikerfüzet'}</span></div>
            <div class="en-pg">${document.getElementById('sfTerBox')?.hidden ? '' : `<button type="button" data-szvalt title="${priv ? 'Váltás a Sikerfüzetre' : 'Váltás a Stoára (privát)'}" aria-label="${priv ? 'Váltás a Sikerfüzetre' : 'Váltás a SZEM-re'}">`}${document.getElementById('sfTerBox')?.hidden ? '' : `${ik('M7 7h13l-3-3M17 17H4l3 3')}</button>`}
            <button type="button" data-szbeall title="Beállítások" aria-label="Beállítások">${ik('M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z')}</button>
            <button type="button" data-szkilep title="Kijelentkezés" aria-label="Kijelentkezés">${ik('M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9')}</button></div></div>
        ${(() => { // vezetőknek: kinek a nézete (a menü „szem” listája)
            const l = [...document.querySelectorAll('#viewAsLista [data-viewas]')]; if(priv || !l.length || document.getElementById('viewAsBtn')?.hidden) return '';
            return `<div class="en-va"><span>Kinek a nézete</span><div>${l.map(b => `<button type="button" data-szva="${esc(b.dataset.viewas)}" class="${b.classList.contains('on') ? 'on' : ''}">${esc((b.querySelector('span') || b).textContent.trim())}</button>`).join('')}</div></div>`; })()}
        <div class="en-fej"><h2>${cim}</h2>${priv && !szSavSzerk ? '' : `<button type="button" class="en-szerk${szSavSzerk ? ' on' : ''}" data-szszerk>${szSavSzerk ? 'Kész' : 'Kedvencek szerkesztése'}</button>`}
            ${priv ? `<button type="button" class="st-fiok-g" data-stfiok aria-label="Fiók" aria-expanded="false">${esc(mon.slice(0, 1))}</button>
            <div class="st-fiok-m" hidden><div class="f"><span class="av">${esc(mon.slice(0, 1))}</span><span class="t"><b>${esc(u.email || nev || 'Saját fiók')}</b><em>Privát mód · Stoa</em></span></div>
                <button type="button" data-szbeall>Beállítások</button>${document.getElementById('sfTerBox')?.hidden ? '' : '<button type="button" data-szvalt>Váltás a Sikerfüzetre</button>'}<button type="button" class="ki" data-szkilep>Kijelentkezés</button></div>` : ''}</div>
        ${szSavSzerk ? `<p class="en-tipp"><b>Kedvencek · ${sav.length} / ${SZ_HELY} hely.</b> Ezek kerülnek az alsó sávra – középen mindig a ${priv ? 'Ma' : 'Sikerfüzet'}, jobb szélen a „Menü”. Koppints egy csempére a fel- vagy levételhez; a sorrendhez a lenti sávon koppints két ikonra egymás után.</p>` : ''}
        ${priv && !szSavSzerk ? stEnCsoportok(sav) : ''}
        <div class="en-racs${szSavSzerk ? ' szerk' : ''}"${priv && !szSavSzerk ? ' hidden' : ''}>${szLapok().map(x => { const bent = sav.includes(x.lap);
            const csillag = priv && !szSavSzerk && x.lap !== 'privma' ? `<span class="en-csillag${bent ? ' on' : ''}" role="button" data-szcsillag="${x.lap}" aria-label="${bent ? 'Kivétel a kedvencek közül' : 'Kedvenc (alsó sáv)'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2-6.2 3.2L7 14.2 2 9.3l6.9-1z"/></svg></span>` : '';
            return `<button type="button" class="card en-cs${szSavSzerk && bent ? ' bent' : ''}" data-szmenj="${x.lap}">${csillag}<i>${x.svg}</i>${szSavSzerk ? `<em class="en-jel">${bent ? '✓' : '○'}</em>` : ''}<b>${esc(x.n)}</b><span>${szSavSzerk ? (bent ? 'kedvenc' : sav.length < SZ_HELY ? 'feltesz' : 'betelt (4/4)') : esc(EN_LEIRAS[x.lap] || '')}</span></button>`; }).join('')}</div>
        ${priv ? '' : `<div class="en-kulso">${[...document.querySelectorAll('.sidebar-extlinks a')].map(a => `<a class="card" href="${esc(a.href)}" target="_blank" rel="noopener">${(a.querySelector('svg') || {}).outerHTML || ''}<b>${esc((a.querySelector('.nav-label') || a).textContent.trim())}</b><span>↗</span></a>`).join('')}</div>`}`;
};
// a sáv a lapváltáskor és a privát módba lépéskor frissül
(function(){
    const nav = document.createElement('nav'); nav.className = 'szm-also'; nav.id = 'szAlso'; nav.setAttribute('aria-label', 'Stoa');
    const lap = document.createElement('div'); lap.className = 'szm-lap-h'; lap.id = 'szLap'; lap.hidden = true;
    lap.innerHTML = '<div class="szm-lap" role="dialog" aria-modal="true" aria-label="Rögzítés"><span class="sf-tobb-fogo" aria-hidden="true"></span><div class="szm-lap-b"></div></div>';
    const fatyol = document.createElement('div'); fatyol.className = 'szm-fatyol'; fatyol.setAttribute('aria-hidden', 'true');
    const fab = document.createElement('button'); fab.type = 'button'; fab.className = 'szm-fab'; fab.id = 'szFab'; fab.hidden = true; fab.setAttribute('aria-label', 'Új');
    fab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
    const gomb = document.createElement('button'); gomb.type = 'button'; gomb.className = 'szm-gomb'; gomb.id = 'szGomb';
    const fan = document.createElement('div'); fan.className = 'szm-fan'; fan.id = 'szFan'; fan.hidden = true;
    fan.innerHTML = '<div class="szm-fan-ivek" role="menu" aria-label="Oldalak"></div>';
    document.body.append(fatyol, nav, fan, gomb, fab, lap);
    // felső fülek: a kiválasztott fül legyen látható (oldalra húzható sávban)
    const FUL_SOR = '#pzFej .pz-pill, .oi-fulek, .pz-seg2.ez-tabok, .pz-seg2.nl-tabok, .tt-fo, .sb-ful, #celokBody .cl-tabs';
    const fulIgazit = () => document.querySelectorAll(FUL_SOR).forEach(c => { const on = c.querySelector('button.on');
        if(on && c.scrollWidth > c.clientWidth) c.scrollLeft = on.offsetLeft - (c.clientWidth - on.offsetWidth) / 2; });
    let fulT = 0; new MutationObserver(() => { clearTimeout(fulT); fulT = setTimeout(fulIgazit, 60); }).observe(document.querySelector('.main') || document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    // az oldal újrarajzolása után (fülváltás, később kirajzolt fülek) a sáv is frissül
    let fmT = 0; new MutationObserver(() => { clearTimeout(fmT); fmT = setTimeout(() => { if(nav.dataset.sig !== szSavSig()) szAlsoFrissit(); }, 80); })
        .observe(document.querySelector('.main') || document.body, { childList: true, subtree: true });
    // görgetéskor lefelé elhalványul, felfelé visszajön (ne takarja a listát)
    let utY = window.scrollY;
    window.addEventListener('scroll', () => { const y = window.scrollY, d = y - utY;
        if(Math.abs(d) > 8){ fab.classList.toggle('halvany', d > 0 && y > 80); utY = y; } }, { passive: true });
    // az alsó sávon oldalra húzva vált a Sikerfüzet (céges) és a Magán rész között – csak akinek mindkettő elérhető
    // (balra: Magán, jobbra: Sikerfüzet, mint a menüben)
    (function(){ let s = null;
        nav.addEventListener('touchstart', e => { s = null; const box = document.getElementById('sfTerBox');
            if(e.touches.length !== 1 || szSavSzerk || !box || box.hidden || typeof window.sfTerValt !== 'function') return;
            s = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() }; }, { passive: true });
        nav.addEventListener('touchend', e => { if(!s) return; const t = e.changedTouches[0], dx = t.clientX - s.x, dy = t.clientY - s.y, ido = Date.now() - s.t; s = null;
            if(Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5 || ido > 800) return;
            const cel = dx < 0 ? 'priv' : 'ovb'; if(cel === window.sfTer) return;
            if(navigator.vibrate) try { navigator.vibrate(8); } catch(_){}
            window.sfTerValt(cel); }, { passive: true });
        nav.addEventListener('touchcancel', () => { s = null; }, { passive: true });
    })();
    szAlsoFrissit();
    new MutationObserver(() => { szFanNyit(false); szAlsoFrissit(); }).observe(document.querySelector('.main') || document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
    (function var1(){ if(ezUid()) szAlsoFrissit(); else setTimeout(var1, 500); })();
    window.addEventListener('sf-ter', () => { szCsere = null; szAlsoFrissit(); if(!document.getElementById('page-en')?.hidden) window.sfShowEn(); });
    // nyitott billentyűzetnél a sáv elrejtőzik (különben a billentyűzet fölé ugrana)
    const vv = window.visualViewport;
    if(vv){
        // csak akkor számít billentyűzetnek, ha tényleg szövegmező van fókuszban (nagyításnál / beragadt átméretezésnél nem tűnik el a sáv)
        const irhato = () => { const a = document.activeElement; return !!a && (a.isContentEditable || (a.matches && a.matches('textarea, select, input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="range"]):not([type="color"]):not([type="file"])'))); };
        const bill = () => { const b = irhato() && (vv.scale || 1) < 1.05 && window.innerHeight - vv.height > 150; nav.classList.toggle('bill', b); fatyol.classList.toggle('bill', b); fab.classList.toggle('bill', b); gomb.classList.toggle('bill', b); };
        vv.addEventListener('resize', bill);
        document.addEventListener('focusout', () => setTimeout(bill, 80), true);
        document.addEventListener('focusin', () => setTimeout(bill, 300), true);
        document.addEventListener('visibilitychange', bill); addEventListener('pageshow', bill);
    }
})();

// ---- Napi idézet: 50 motiváló gondolat, naponta másik (17 lépésenként, így csak 50 nap után ismétlődik) ----
const MA_IDEZETEK = [
    ['Minden nagy utazás egyetlen lépéssel kezdődik.', 'Lao-ce'],
    ['Az vagy, amit ismételten teszel. A kiválóság tehát nem egyszeri tett, hanem szokás.', 'Will Durant'],
    ['Akár azt hiszed, hogy képes vagy rá, akár azt, hogy nem – igazad lesz.', 'Henry Ford'],
    ['Nem számít, milyen lassan haladsz, amíg meg nem állsz.', 'Konfuciusz'],
    ['A legjobb idő egy fa elültetésére húsz évvel ezelőtt volt. A második legjobb most.', 'kínai közmondás'],
    ['Kezdd ott, ahol vagy. Használd, amid van. Tedd, amit tudsz.', 'Arthur Ashe'],
    ['Nem kell nagynak lenned ahhoz, hogy elkezdd, de el kell kezdened ahhoz, hogy naggyá válj.', 'Zig Ziglar'],
    ['A fegyelem a híd a célok és az eredmények között.', 'Jim Rohn'],
    ['Kétféle fájdalom van: a fegyelemé és a megbánásé. A fegyelem grammokban mérhető, a megbánás tonnákban.', 'Jim Rohn'],
    ['Ne a napokat számold – tedd, hogy a napok számítsanak.', 'Muhammad Ali'],
    ['Mindig lehetetlennek tűnik, amíg meg nem csinálják.', 'Nelson Mandela'],
    ['Ha repülni nem tudsz, fuss. Ha futni nem tudsz, gyalogolj. Ha járni nem tudsz, mássz. De bármit teszel, haladj előre.', 'Martin Luther King Jr.'],
    ['A boldogság nem kész dolog. A saját tetteidből fakad.', 'Dalai Láma'],
    ['Haladj magabiztosan az álmaid irányába. Éld azt az életet, amelyet elképzeltél.', 'Henry David Thoreau'],
    ['Az élet olyan, mint a biciklizés: ahhoz, hogy megtartsd az egyensúlyod, mozgásban kell maradnod.', 'Albert Einstein'],
    ['Nem buktam el. Csak találtam tízezer módszert, ami nem működik.', 'Thomas Edison'],
    ['A legnagyobb dicsőség nem az, hogy sosem bukunk el, hanem hogy minden bukás után felállunk.', 'Oliver Goldsmith'],
    ['A jövő azoké, akik hisznek álmaik szépségében.', 'Eleanor Roosevelt'],
    ['Nagyszerű munkát csak úgy végezhetsz, ha szereted, amit csinálsz.', 'Steve Jobs'],
    ['Ne attól félj, hogy lassan haladsz – attól félj, hogy egy helyben állsz.', 'kínai közmondás'],
    ['A futás a legjobb metafora az életre: annyit kapsz vissza, amennyit beleteszel.', 'Oprah Winfrey'],
    ['Ha futni akarsz, fuss egy mérföldet. Ha egy másik életet akarsz megtapasztalni, fuss maratont.', 'Emil Zátopek'],
    ['Ép testben ép lélek.', 'Juvenalis'],
    ['Ismerd meg önmagad.', 'a delphoi jósda felirata'],
    ['A meg nem vizsgált élet nem méltó az emberhez.', 'Szókratész'],
    ['Légy te magad a változás, amit látni szeretnél a világban.', 'Mahátma Gandhi'],
    ['Nem az számít, hogy leütnek-e, hanem hogy felállsz-e.', 'Vince Lombardi'],
    ['Amit nem mérsz, azt nem tudod fejleszteni.', 'Peter Drucker'],
    ['A szokások az önfejlesztés kamatos kamatai.', 'James Clear'],
    ['Nem a céljaid szintjére emelkedsz, hanem a rendszereid szintjére esel vissza.', 'James Clear'],
    ['Minden tetted egy szavazat arra az emberre, aki lenni szeretnél.', 'James Clear'],
    ['A bátorság nem a félelem hiánya, hanem a félelem legyőzése.', 'Nelson Mandela'],
    ['Akinek van miért élnie, szinte minden hogyan-t elvisel.', 'Friedrich Nietzsche'],
    ['Az embertől mindent elvehetnek, egyet kivéve: a szabadságot, hogy megválassza, hogyan viszonyul a körülményeihez.', 'Viktor Frankl'],
    ['Kezdd azzal, hogy végiggondolod, hová akarsz eljutni.', 'Stephen R. Covey'],
    ['A türelem rózsát terem.', 'magyar közmondás'],
    ['Az élet tíz százaléka az, ami történik velünk, kilencven százaléka pedig az, ahogyan reagálunk rá.', 'Charles R. Swindoll'],
    ['A felfedezés az, hogy látjuk, amit mindenki lát, és gondoljuk, amit senki sem gondolt.', 'Szent-Györgyi Albert'],
    ['Hass, alkoss, gyarapíts: s a haza fényre derül!', 'Kölcsey Ferenc'],
    ['Mondottam, ember: küzdj és bízva bízzál!', 'Madách Imre'],
    ['Dolgozni csak pontosan, szépen, ahogy a csillag megy az égen, úgy érdemes.', 'József Attila'],
    ['Nem azért nem merünk, mert nehéz a dolog, hanem azért nehéz, mert nem merünk.', 'Seneca'],
    ['Életünk olyan, amilyenné gondolataink teszik.', 'Marcus Aurelius'],
    ['Nem a dolgok nyugtalanítanak minket, hanem a róluk alkotott véleményünk.', 'Epiktétosz'],
    ['Amit meg kell tanulnunk, azt cselekedve tanuljuk meg.', 'Arisztotelész'],
    ['Nincs ember korlátok nélkül.', 'Eliud Kipchoge'],
    ['Csak a fegyelmezettek szabadok az életben.', 'Eliud Kipchoge'],
    ['Újra és újra kudarcot vallottam az életben. És pontosan ezért vagyok sikeres.', 'Michael Jordan'],
    ['A meg nem tett lövések száz százaléka nem megy be.', 'Wayne Gretzky'],
    ['Nem léphetsz kétszer ugyanabba a folyóba.', 'Hérakleitosz'],
];
let maIdezetEltol = 0;   // a ↻ gombbal léptetett, csak erre a munkamenetre
function maIdezetHtml(){
    const [y, m, d] = ezMa().split('-').map(Number), nap = Math.round(Date.UTC(y, m - 1, d) / 864e5);
    const n = MA_IDEZETEK.length, [t, a] = MA_IDEZETEK[(((nap + maIdezetEltol) * 17) % n + n) % n];
    return `<figure class="ma-idezet"><span class="ma-idezet-jel" aria-hidden="true">„</span><blockquote>${esc(t)}</blockquote><figcaption>— ${esc(a)}</figcaption>
        <button type="button" class="ma-idezet-mas" data-maidezet aria-label="Másik idézet" title="Másik idézet"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg></button></figure>`;
}
// ---- A Ma oldal testreszabása: mely kártyák látszanak, milyen sorrendben ----
const MA_KARTYAK = [
    ['gyuruk', 'Állás ma', 'szokások, heti edzések, havi keret – három gyűrűben'],
    ['idezet', 'Napi idézet', 'minden nap egy másik motiváló gondolat'],
    ['fokusz', 'Mai fókusz', 'a tegnap esti „holnapi top 3”'], ['emlek', 'Ezen a napon', 'egy, két, három éve ilyenkor'],
    ['szokas', 'Mai szokások', 'pipálható csempék'], ['vallalas', 'Havi vállalások', 'az Önismeret 30 napos vállalásai, mai pipával'], ['edzes', 'Mai edzés', 'a mai terv, Kész gombbal'],
    ['penz', 'Pénz', 'maradék keret, közelgő fizetések'], ['kolt', 'Mai költések', 'a mai kiadások, gyors rögzítés'],
    ['olvas', 'Olvasás', 'amit épp olvasol'], ['naplo', 'Napló / Esti zárás', 'hangulat, a nap lezárása'],
    ['celok', 'Célok, amiken dolgozol', 'haladás a célokban'], ['esemeny', 'Közelgő események', 'születésnapok, programok'],
    ['egeszseg', 'Egészség', 'alvás, víz, testsúly'],
];
// Az egyszerűsített (A terv) alap: csak ami ma számít – a többi a testreszabásban bekapcsolható.
const MA_ALAP_LAT = ['gyuruk', 'szokas', 'edzes', 'naplo', 'esemeny'];
function maBeall(b){
    const m0 = (b && b.ma) || {}, ism = MA_KARTYAK.map(x => x[0]);
    // a régi (v2 előtti) beállítás helyett egyszer az új, egyszerű alapra állunk
    const m = m0.v2 ? m0 : { esti: m0.esti, sor: MA_ALAP_LAT.concat(ism.filter(k => !MA_ALAP_LAT.includes(k))), rejt: ism.filter(k => !MA_ALAP_LAT.includes(k)) };
    const sor = (Array.isArray(m.sor) ? m.sor.filter(k => ism.includes(k)) : []);
    for(const k of ism) if(!sor.includes(k)) sor.splice(Math.min(sor.length, ism.indexOf(k)), 0, k);   // az újonnan érkező kártyák az alap helyükre
    // szélesség: 1 = fél, 2 = teljes sor (alapból a szokások, az idézet, a vállalások és a keskeny edzés-sáv teljes)
    const meret = {}; for(const k of ism) meret[k] = [1, 2].includes(m.meret && m.meret[k]) ? m.meret[k] : ['gyuruk', 'szokas', 'idezet', 'vallalas', 'edzes'].includes(k) ? 2 : 1;
    return { sor, rejt: Array.isArray(m.rejt) ? m.rejt.filter(k => ism.includes(k)) : [], esti: m.esti !== false, meret };
}
// Elrendezés-szerkesztés a lapon (mint a Pénzügyek Áttekintésnél): a „Ma oldal testreszabása”
// gomb szerkesztő módba vált, a kártyák fejlécén fogantyú, nyilak, szélesség és láthatóság.
let maEdit = false;
async function maMent(f){
    const b = await prvBetolt('beall'), x = maBeall(b);
    f(x);
    const alap = maBeall({}).meret, meret = {};
    for(const k in x.meret) if(x.meret[k] !== alap[k]) meret[k] = x.meret[k];
    b.ma = { v2: true, sor: x.sor, rejt: x.rejt, ...(Object.keys(meret).length ? { meret } : {}), ...(x.esti ? {} : { esti: false }) };
    prvMent('beall'); renderPrivMa();
}
(function(){
    const host = document.getElementById('privMaBody'); if(!host) return;
    host.addEventListener('click', e => {
        if(!maEdit) return;
        if(e.target.closest('[data-maalap]')){ e.stopPropagation(); maMent(x => Object.assign(x, maBeall({}))); return; }
        const b = e.target.closest('[data-mawfel],[data-mawle],[data-mawmeret],[data-mawrejt]'); if(!b) return;
        e.stopPropagation();
        const k = b.dataset.mawfel || b.dataset.mawle || b.dataset.mawmeret || b.dataset.mawrejt;
        maMent(x => {
            const i = x.sor.indexOf(k); if(i < 0) return;
            if(b.dataset.mawfel && i > 0) [x.sor[i - 1], x.sor[i]] = [x.sor[i], x.sor[i - 1]];
            else if(b.dataset.mawle && i < x.sor.length - 1) [x.sor[i + 1], x.sor[i]] = [x.sor[i], x.sor[i + 1]];
            else if(b.dataset.mawmeret) x.meret[k] = +b.dataset.n;
            else if(b.dataset.mawrejt){ const r = x.rejt.indexOf(k); if(r >= 0) x.rejt.splice(r, 1); else x.rejt.push(k); }
        });
    }, true);
    host.addEventListener('change', e => { if(maEdit && e.target.matches('[data-maesti]')){ const v = e.target.checked; maMent(x => { x.esti = v; }); } });
    // húzás (gépen; telefonon a ↑↓ nyilak rendeznek)
    let huzott = null;
    const jelzo = () => host.querySelectorAll('.cel-elotte, .cel-utana').forEach(x => x.classList.remove('cel-elotte', 'cel-utana'));
    const hely = (e, w) => { const r = w.getBoundingClientRect();
        return w.classList.contains('ma-teljes') || innerWidth < 900 ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2; };
    host.addEventListener('dragstart', e => {
        const w = e.target.closest && e.target.closest('[data-maw]'); if(!w || !maEdit) return;
        huzott = w.dataset.maw; w.classList.add('huzas');
        e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('application/x-sf-ma', huzott);
    });
    host.addEventListener('dragend', () => { huzott = null; jelzo(); host.querySelectorAll('.huzas').forEach(x => x.classList.remove('huzas')); });
    host.addEventListener('dragover', e => {
        if(!huzott) return;
        const w = e.target.closest('[data-maw]'); if(!w || w.dataset.maw === huzott) return;
        e.preventDefault(); e.dataTransfer.dropEffect = 'move';
        jelzo(); w.classList.add(hely(e, w) ? 'cel-utana' : 'cel-elotte');
    });
    host.addEventListener('drop', e => {
        if(!huzott) return;
        const w = e.target.closest('[data-maw]'); if(!w || w.dataset.maw === huzott) return;
        e.preventDefault();
        const mit = huzott, hova = w.dataset.maw, utana = hely(e, w);
        huzott = null; jelzo();
        maMent(x => { x.sor.splice(x.sor.indexOf(mit), 1); x.sor.splice(x.sor.indexOf(hova) + (utana ? 1 : 0), 0, mit); });
    });
})();
// Egészség-sor: alvás (fél órás lépésekben) és víz (pohár) a mai napra.
// A Ma oldal egészség-csempéi: mindegyik fejléc · középre igazított nagy érték · azonos magasságú alsó sor.
function maEgHtml(){
    const ma = ezMa(), alv = nlNapAlv(ma), viz = nlNapViz(ma), tegnap = nlNapAlv(ezPlusz(ma, -1));
    const x = nlEg(ma), q = nlNapAlvM(ma);
    return `<div class="ma-eg-t">
            <div class="ma-eg-f"><span class="ma-eg-cim">${sfIkon('agy')} Alvás</span><button type="button" class="ma-eg-meta" data-maalv>${x.le && x.fel ? `${esc(x.le)}–${esc(x.fel)}` : alv ? 'időpont +' : tegnap ? `tegnap ${nlOraSzo(tegnap)}` : 'időpont +'}</button></div>
            <div class="ma-eg-lep"><button type="button" data-maeg="alv|-1" aria-label="Kevesebb alvás">−</button>
                <b class="ma-alv-ert" data-maalv role="button" tabindex="0" aria-label="Alvás részletei">${alv ? nlSzam(alv / 60) : '—'}<small> óra</small></b>
                <button type="button" data-maeg="alv|1" aria-label="Több alvás">+</button></div>
            <div class="ma-eg-also"><button type="button" class="ma-alv-min${q != null ? ' ' + nlAlvMOszt(q) : ''}" data-maalv>${q != null ? `Minőség <b>${q}%</b>` : '+ minőség'}</button></div></div>
        <div class="ma-eg-t">
            <div class="ma-eg-f"><span class="ma-eg-cim">${sfIkon('csepp')} Víz</span><span class="ma-eg-meta">${nlLiter(viz)} / ${nlLiter(NL_VIZ_CEL)}</span></div>
            <div class="ma-eg-lep"><button type="button" data-maeg="viz|-1" aria-label="Egy pohárral kevesebb">−</button>
                <b>${viz}<small> / ${NL_VIZ_CEL} pohár</small></b><button type="button" data-maeg="viz|1" aria-label="Egy pohár víz">+</button></div>
            <div class="ma-eg-also"><span class="ma-csik kicsi"><i style="width:${Math.min(100, viz / NL_VIZ_CEL * 100).toFixed(0)}%" class="${viz >= NL_VIZ_CEL ? 'kesz' : ''}"></i></span></div></div>`;
}
// Alvás részletei egy napra: időtartam, lefekvés–ébredés (ebből az időtartam magától
// számolódik) és a minőség százalékban.
async function alvModal(nap){
    nap = nap || ezMa();
    const y = nap.slice(0, 4), doc = await nlEv(+y);
    const regi = (doc.eg || {})[nap] || {};
    const hm = m => m ? String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') : '';
    const perc = v => { const [o, p] = String(v || '').split(':').map(Number); return (o || 0) * 60 + (p || 0); };
    const x = { alv: nlNapAlv(nap) || 0, le: regi.le || '', fel: regi.fel || '', alvM: nlNapAlvM(nap) };
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal pv-modal alv-modal">
        <div class="modal-head"><h3>Alvás · ${esc(nap === ezMa() ? 'ma éjjel' : prvDatumSzo(nap))}</h3><button class="modal-x" data-pvx aria-label="Bezárás">&times;</button></div>
        <div class="modal-body">
            <div class="alv-idok">
                <label class="pv-mezo"><span>Lefekvés</span><input type="time" data-a="le" value="${esc(x.le)}"></label>
                <label class="pv-mezo"><span>Ébredés</span><input type="time" data-a="fel" value="${esc(x.fel)}"></label>
                <label class="pv-mezo"><span>Alvásidő</span><input type="time" data-a="alv" value="${hm(x.alv)}" aria-label="Alvásidő (óra:perc)"></label>
            </div>
            <p class="pv-megj alv-tipp">Ha a lefekvést és az ébredést is megadod, az alvásidőt kiszámolja.</p>
            <div class="pv-mezo alv-min">
                <span>Alvás minősége</span>
                <div class="alv-min-fej"><b data-alvq></b><em data-alvqsz></em></div>
                <input type="range" min="0" max="100" step="5" value="${x.alvM ?? 70}" data-a="alvM" aria-label="Alvás minősége (%)">
                <div class="alv-min-skala"><span>0%</span><span>50%</span><span>100%</span></div>
                <button type="button" class="ez-link alv-min-tor" data-alvqtor>Minőség törlése</button>
            </div>
        </div>
        <div class="modal-foot"><button class="pv-ment" data-alvment>Mentés</button></div></div>`;
    document.body.appendChild(ov);
    const q = ov.querySelector('[data-a="alvM"]');
    const mutat = () => {
        const v = x.alvM, el = ov.querySelector('[data-alvq]');
        el.textContent = v == null ? '—' : v + '%';
        el.className = v == null ? '' : nlAlvMOszt(v);
        ov.querySelector('[data-alvqsz]').textContent = v == null ? 'húzd a csúszkát' : nlAlvMSzo(v);
        ov.querySelector('[data-alvqtor]').hidden = v == null;
        q.classList.toggle('ures', v == null);
        q.style.setProperty('--p', (v ?? 0) + '%');
    };
    mutat();
    const zar = () => ov.remove();
    ov.addEventListener('input', e => {
        const a = e.target.dataset.a; if(!a) return;
        if(a === 'alvM'){ x.alvM = +e.target.value; mutat(); return; }
        x[a] = a === 'alv' ? perc(e.target.value) : e.target.value;
        if((a === 'le' || a === 'fel') && x.le && x.fel){
            const d = (perc(x.fel) - perc(x.le) + 1440) % 1440;
            if(d){ x.alv = d; ov.querySelector('[data-a="alv"]').value = hm(d); }
        }
    });
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-pvx]')) return zar();
        if(e.target.closest('[data-alvqtor]')){ x.alvM = null; q.value = 70; mutat(); return; }
        if(e.target.closest('[data-alvment]')){
            const eg = doc.eg || (doc.eg = {}), u = Object.assign({}, eg[nap] || {});
            delete u.alv; delete u.le; delete u.fel; delete u.alvM;
            const alv = Math.max(0, Math.min(16 * 60, x.alv || 0));
            if(alv) u.alv = alv;
            if(/^\d\d:\d\d$/.test(x.le)) u.le = x.le;
            if(/^\d\d:\d\d$/.test(x.fel)) u.fel = x.fel;
            if(x.alvM != null) u.alvM = Math.max(0, Math.min(100, Math.round(x.alvM)));
            if(Object.keys(u).length) eg[nap] = u; else delete eg[nap];
            prvMent(nlEvKulcs(y)); zar();
            document.querySelectorAll('[data-maeghost]').forEach(h => { h.innerHTML = maEgHtml(); }); edzEgFrissit();
            egFrissit();
        }
    });
}
let maEgIdozito = null;
function maEgValt(mit, irany){
    const ma = ezMa(), y = ma.slice(0, 4), doc = PRV[nlEvKulcs(y)]; if(!doc) return;
    const eg = doc.eg || (doc.eg = {}), x = eg[ma] || (eg[ma] = {});
    // üresről indulva 7 óráról lépünk (−: 6,5 · +: 7,5)
    // kézi léptetéskor a lefekvés–ébredés már nem igaz, azt elengedjük
    if(mit === 'alv'){ x.alv = Math.max(0, Math.min(16 * 60, (nlNapAlv(ma) || 420) + irany * 30)); if(!x.alv) delete x.alv; delete x.le; delete x.fel; }
    else { x.viz = Math.max(0, Math.min(30, (x.viz || 0) + irany)); if(!x.viz) delete x.viz; }
    if(!Object.keys(x).length) delete eg[ma];
    document.querySelectorAll('[data-maeghost]').forEach(h => { h.innerHTML = maEgHtml(); }); edzEgFrissit();
    egFrissit();
    try { if(irany > 0 && navigator.vibrate) navigator.vibrate(8); } catch(e){}
    clearTimeout(maEgIdozito); maEgIdozito = setTimeout(() => prvMent(nlEvKulcs(y)), 600);
}
function prvFrissit(){
    if(prvLap('privma')) renderPrivMa();
    if(prvLap('szokasok')) renderSzokasok();
    if(prvLap('egeszseg')) renderEgeszseg();
    if(prvLap('mentesek')) renderMentesek();
    if(prvLap('kiszemelt')) renderKiszemelt();
    if(prvLap('emberek')) renderEmberek();
    if(prvLap('konyvek')) renderKonyvek();
    if(szLap()) renderSzabalyok();
    if(prvLap('enaplo')) renderNaplo();
}
// ---- kattintások (a három új lapon) ----
document.addEventListener('click', e => {
    const lap = e.target.closest('#page-privma, #page-szokasok, #page-emberek'); if(!lap) return;
    const p = e.target.closest('[data-szpipa]');
    if(p){ const d = PRV.szokasok; if(!d) return; szValt(d, p.dataset.szpipa, p.dataset.sznap); prvFrissit(); return; }
    const vn = e.target.closest('[data-szvalnap]'); if(vn){ szNap = vn.dataset.szvalnap; renderSzokasok(); return; }
    const jt = e.target.closest('[data-szjavter]'); if(jt){ szJavTer = jt.dataset.szjavter; store.save('sf_sz_javter', szJavTer); renderSzokasok(); return; }
    const tsz = e.target.closest('[data-szterszuro]'); if(tsz){ szTerSzuro = tsz.dataset.szterszuro; store.save('sf_sz_ter', szTerSzuro); renderSzokasok(); return; }
    const sh = e.target.closest('[data-szho]'); if(sh){ szHo = pzHoLep(szHo, +sh.dataset.szho); renderSzokasok(); return; }
    if(e.target.closest('[data-szuj]')){ szModal(null); return; }
    const sj = e.target.closest('[data-szjav]'); if(sj){ szModal(null, SZ_JAVASLAT[+sj.dataset.szjav]); return; }
    const ss = e.target.closest('[data-szszerk]'); if(ss){ szModal(ss.dataset.szszerk); return; }
    const sr = e.target.closest('#page-szokasok [data-szreszl]'); if(sr){ szReszlet(sr.dataset.szreszl); return; }
    if(e.target.closest('[data-emuj]')){ emModal(null); return; }
    const es = e.target.closest('[data-emszerk]'); if(es){ if(lap.id === 'page-emberek') rpValaszt('emberek', es.dataset.emszerk, emModal); else emModal(es.dataset.emszerk); return; }
    if(e.target.closest('[data-emics]')){ emIcs(PRV.emberek ? emEsemenyek(PRV.emberek) : []); return; }
    const esz = e.target.closest('[data-emszuro]'); if(esz){ emSzuro = esz.dataset.emszuro; renderEmberek(); return; }
    const mt = e.target.closest('[data-matetel]');
    if(mt){ const ho = pzMaHo(), t = (pzTranz[ho] || []).find(x => x.id === mt.dataset.matetel); if(t){ pzTHo = ho; pzTetelModal(t); } return; }
    if(e.target.closest('[data-mauj]')){ pzTHo = pzMaHo(); pzTetelModal(null, { t: 'ki' }); return; }
    const mm = e.target.closest('[data-mamenj]');
    if(mm){
        const c = mm.dataset.mamenj;
        if(c === 'meres') prvMenj('egeszseg');
        else if(c === 'penzugyek') prvMenj('penzugyek', () => { pzView = 'attek'; pzFrissit(); });
        else prvMenj(c);
        return;
    }
    const eo = e.target.closest('[data-maedzok]'); if(eo){ ezJelol(ezMa(), eo.dataset.maedzok, 'ok').then(renderPrivMa); return; }
    if(e.target.closest('[data-mamer]')){ if(ezMeresMent(true)) renderPrivMa(); return; }
    if(e.target.closest('[data-matestre]')){ maEdit = !maEdit; renderPrivMa(); return; }
    const mi = e.target.closest('[data-maidezet]');
    if(mi){ maIdezetEltol++; const k = mi.closest('.ma-idezet-k'); if(k){ k.innerHTML = maIdezetHtml(); k.querySelector('[data-maidezet]').focus(); } return; }
    const eg = e.target.closest('[data-maeg]'); if(eg){ const [m, i] = eg.dataset.maeg.split('|'); maEgValt(m, +i); return; }
    if(e.target.closest('[data-maalv]')){ alvModal(); return; }
});
document.addEventListener('keydown', e => {
    if(e.key === 'Enter' && e.target.matches && e.target.matches('#privMaBody [data-ezm="kg"]')){ e.preventDefault(); if(ezMeresMent(true)) renderPrivMa(); }
});

// ===== SZABÁLYAIM (privát): „Standards – legyenek tiszta és egyértelmű elvárásaink saját magunkkal szemben” =====
// A hat terület (OVB-standard) alatt pontokba szedett szabályok; nehéz döntésnél a keresővel előkeresem a pontot,
// alatta naplózom, mikor alkalmaztam. Az Önismeret egyik füle; a pontozás az Életkeréken van (ugyanez a hat terület).
// A régi `ert` kiértékeléseket az oiBetolt egyszer átemeli (ertAt).
// Adat: PRV.szabalyok = { temak: [{ id, n, ik }], lista: [{ id, t, c, m, p, d, alk: [{ d, m }] }], ert: [{ d, p: { temaId: 0–10 }, m }], ertAt: 1, std: 1 }
let szKer = '', szTema = 'mind', szNyitott = null, szUjNyit = false, szKerNyit = false;
// az Önismeret „Szabályaim” fülén él (#szabBody)
const szLap = () => prvLap('onismeret') && oiTab === 'szab' && !!document.getElementById('szabBody');
const SZB_IK = {
    egeszseg: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    penz: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>',
    kapcs: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    munka: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
    cel: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    hobbi: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/>',
    egyeb: '<circle cx="12" cy="12" r="3"/>'
};
// a dia sorrendjében, az óramutató járása szerint
const SZB_STD = [['egeszseg', 'Egészségem'], ['penz', 'Pénzügyeim'], ['kapcs', 'Kapcsolataim'], ['munka', 'Munkám / karrierem'], ['cel', 'Életigény / céljaim'], ['hobbi', 'Önmegvalósítás / hobbi']];
const SZB_REGI = { 'Ügyfelek és munka': 'munka', 'Fegyelem és idő': 'munka', 'Pénz': 'penz', 'Egészség': 'egeszseg', 'Kapcsolatok': 'kapcs', 'Fejlődés': 'hobbi' };
const SZB_PELDAK = [
    ['munka', 'Minden ügyfélnek 24 órán belül visszajelzek.', 'A megbízhatóság a bizalom alapja – ha nem tudok azonnal érdemben válaszolni, akkor is jelzem, mikorra.'],
    ['munka', 'Csak olyat ajánlok, amit a saját családomnak is ajánlanék.', 'Hosszú távon csak így maradok tiszta, és így jönnek az ajánlások.'],
    ['munka', 'A napot a legnehezebb feladattal kezdem.', 'Délelőtt a legtisztább a fejem – a halogatott dolog egész nap húz.'],
    ['penz', 'Nagyobb vásárlás előtt 48 órát várok.', 'Az érzelmi döntések két nap múlva sokszor már nem tűnnek fontosnak.'],
    ['egeszseg', 'Hetente legalább háromszor mozgok.', 'Ha a testem rendben van, a fejem is.'],
    ['kapcs', 'Feszült helyzetben előbb kérdezek, utána mondok véleményt.', ''],
    ['cel', 'Minden hónap elején leírom a három legfontosabb célomat.', 'Amit nem írok le, az csak kívánság.'],
    ['hobbi', 'Hetente egy estét csak magamra szánok.', '']
];
async function szAdat(){
    const d = await prvBetolt('szabalyok');
    if(!Array.isArray(d.temak)) d.temak = [];
    if(!Array.isArray(d.lista)) d.lista = [];
    if(!Array.isArray(d.ert)) d.ert = [];
    // egyszeri átállás a hat standard területre: a régi alap-témakörök szabályai átkerülnek
    if(!d.std){
        const std = SZB_STD.map(([ik, n]) => d.temak.find(t => t.ik === ik) || { id: prvUjId(), n, ik });
        const atir = {};
        d.temak.forEach(t => { const ik = SZB_REGI[t.n]; if(ik) atir[t.id] = std.find(s => s.ik === ik).id; });
        d.lista.forEach(x => { if(atir[x.t]) x.t = atir[x.t]; });
        d.temak = [...std, ...d.temak.filter(t => !SZB_REGI[t.n] && !std.includes(t))];
        d.std = 1;
        if(d.lista.length) prvMent('szabalyok');
    }
    return d;
}
const szTemaNev = (d, id) => (d.temak.find(t => t.id === id) || {}).n || 'Terület nélkül';
const szIkon = (t, cls) => `<svg class="${cls || 'szb-ik'}" viewBox="0 0 24 24" aria-hidden="true">${SZB_IK[(t && t.ik) || 'egyeb'] || SZB_IK.egyeb}</svg>`;
function szKiemel(szoveg, q){
    const t = esc(szoveg || ''); const sz = nlNorm(q).split(' ').filter(x => x.length > 1); if(!sz.length) return t;
    const n = nlNorm(szoveg || ''); if(n.length !== String(szoveg || '').length) return t;
    const jel = new Array(n.length).fill(false);
    sz.forEach(w => { let i = n.indexOf(w); while(i >= 0){ for(let k = i; k < i + w.length; k++) jel[k] = true; i = n.indexOf(w, i + 1); } });
    let ki = '', be = false; const nyers = String(szoveg || '');
    for(let k = 0; k < nyers.length; k++){ if(jel[k] && !be){ ki += '<mark>'; be = true; } if(!jel[k] && be){ ki += '</mark>'; be = false; } ki += esc(nyers[k]); }
    return ki + (be ? '</mark>' : '');
}
async function renderSzabalyok(){
    const host = document.getElementById('szabBody'); if(!host) return;
    if(ezMasNezet()){ host.innerHTML = '<div class="card pv-ures">A szabályaid privátak – ránézés módban nem látszanak.</div>'; return; }
    if(!host.innerHTML) host.innerHTML = sfVaz();
    const d = await szAdat(); await oiBetolt(); if(!szLap()) return;
    if(szTema !== 'mind' && !d.temak.some(t => t.id === szTema)) szTema = 'mind';
    const q = nlNorm(szKer), szavak = q.split(' ').filter(Boolean);
    const egyezik = x => !szavak.length || szavak.every(w => nlNorm([x.c, x.m, szTemaNev(d, x.t), ...(x.alk || []).map(a => a.m)].join(' ')).includes(w));
    const latszik = d.lista.filter(x => (szTema === 'mind' || x.t === szTema) && egyezik(x));
    const sorrend = (a, b) => (b.p ? 1 : 0) - (a.p ? 1 : 0) || d.lista.indexOf(a) - d.lista.indexOf(b);
    const csop = d.temak.map(t => ({ t, l: latszik.filter(x => x.t === t.id).sort(sorrend) })).filter(g => g.l.length);
    const arva = latszik.filter(x => !d.temak.some(t => t.id === x.t)); if(arva.length) csop.push({ t: { id: '', n: 'Terület nélkül' }, l: arva.sort(sorrend) });
    const db = id => d.lista.filter(x => x.t === id).length;
    const sorszam = x => d.lista.filter(y => y.t === x.t).sort(sorrend).indexOf(x) + 1;
    const pont = x => { const ny = szNyitott === x.id, alk = x.alk || [];
        return `<div class="sz-pont${x.p ? ' alap' : ''}${ny ? ' nyitva' : ''}" data-szpont="${esc(x.id)}">
            <button type="button" class="sz-fej" data-sznyit="${esc(x.id)}" aria-expanded="${ny}"><span class="sz-sz">${sorszam(x)}.</span>
                <span class="sz-c"><b>${szKiemel(x.c, szKer)}</b>${x.m && !ny ? `<small>${szKiemel(x.m, szKer)}</small>` : ''}</span>
                ${x.p ? '<i class="sz-csillag" title="Alapelv">★</i>' : ''}${alk.length ? `<em class="sz-alk-db" title="Ennyiszer alkalmaztam">${alk.length}×</em>` : ''}</button>
            ${ny ? `<div class="sz-reszl">${x.m ? `<p class="sz-miert"><span>Miért?</span>${szKiemel(x.m, szKer)}</p>` : ''}
                <div class="sz-alk"><h5>Mikor alkalmaztam</h5>
                    ${alk.length ? `<ul>${alk.slice().reverse().map(a => `<li><time>${esc(new Date(a.d).toLocaleDateString('hu-HU'))}</time>${esc(a.m)}</li>`).join('')}</ul>` : '<p class="sz-ures">Még nem jegyeztél fel döntést ehhez a ponthoz.</p>'}
                    <form class="sz-alk-be" data-szalk="${esc(x.id)}"><input type="text" placeholder="Milyen döntésnél segített? Mi lett belőle?" maxlength="400" aria-label="Új bejegyzés"><button type="submit" class="pv-kapsz">Feljegyzem</button></form></div>
                <div class="sz-gombok"><button type="button" class="pv-link" data-szszerk="${esc(x.id)}">Szerkesztés</button></div></div>` : ''}</div>`; };
    const chip = (id, n, c, t) => `<button type="button" class="${szTema === id ? 'on' : ''}" data-sztema="${esc(id)}"${t && oiTart(t.ik) ? ` title="${esc(oiTart(t.ik))}"` : ''}>${t ? szIkon(t) : ''}${esc(n)}${c ? ` <span>${c}</span>` : ''}</button>`;
    const ujTema = szTema !== 'mind' ? szTema : (d.temak[0] || {}).id;
    host.innerHTML = `<div class="szb">
        <div class="szb-fo">
            <div class="szb-fej"><div><h2>Szabályaim</h2><span>${d.lista.length} pont · tiszta és egyértelmű elvárások önmagammal szemben</span></div>
                <div class="szb-fej-g"><button type="button" class="szb-g fo" id="szUjG" data-szujnyit aria-expanded="${szUjNyit}">＋ Új szabály</button></div></div>
            ${szUjNyit ? `<form class="szb-uj" data-szuj><input type="text" data-szujc placeholder="Új szabály – pl. „Ügyfélnek sosem ígérek olyat, amit nem tudok betartani.”" maxlength="300" aria-label="Új szabály">
                <select data-szujt aria-label="Terület">${d.temak.map(t => `<option title="${esc(oiTart(t.ik))}" value="${esc(t.id)}"${t.id === ujTema ? ' selected' : ''}>${esc(t.n)}</option>`).join('')}</select>
                <button type="submit" class="pv-kapsz">Hozzáadás</button></form>` : ''}
            <div class="szb-ker"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.6-4.6"/></svg>
                <input type="search" data-szker value="${esc(szKer)}" placeholder="Nehéz döntés? Írd be, miről szól…" aria-label="Keresés a szabályokban" autocomplete="off">
                ${szKer ? `<span class="sz-ker-db">${latszik.length} találat</span>` : ''}</div>
            <div class="szb-chipek">${chip('mind', 'Mind', d.lista.length)}${d.temak.map(t => chip(t.id, t.n, db(t.id), t)).join('')}<button type="button" class="szb-tema-uj" data-sztemakez title="Területek kezelése">＋</button></div>
            ${csop.length ? csop.map(g => `<h4 class="szb-cs">${szIkon(g.t)}${esc(g.t.n)}<span>${g.l.length}</span></h4>${oiTart(g.t.ik) ? `<p class="szb-cs-t">${esc(oiTart(g.t.ik))}</p>` : ''}<section class="card sz-lista">${g.l.map(pont).join('')}</section>`).join('')
                : d.lista.length ? '<div class="card pv-ures">Nincs a keresésnek megfelelő pont. Próbáld más szóval – vagy ha új tanulság, vedd fel szabályként.</div>'
                : szTema !== 'mind' ? `<div class="card pv-ures">${oiTart((d.temak.find(t => t.id === szTema) || {}).ik) ? `<small style="display:block;margin-bottom:6px">Ide tartozik: ${esc(oiTart(d.temak.find(t => t.id === szTema).ik))}</small>` : ''}Ezen a területen még nincs szabály. <button type="button" class="pv-link" data-szujnyit>Írd le az elsőt</button></div>`
                : `<section class="card pv-kartya pv-ures-k"><h4 class="pv-cim">Írd le a standardjaidat</h4><p>A hat területen – egészség, pénzügyek, kapcsolatok, munka, életigény, önmegvalósítás – mit vársz el magadtól? Egy pont = egy rövid, egyértelmű szabály, alatta a „miért”. Nehéz döntésnél keresd meg a vonatkozó pontot, időnként pedig értékeld ki, mennyire tartod magad hozzájuk.</p>
                    <p><button type="button" class="pv-link" data-szpeldak>Kezdésnek mutass néhány példát</button></p></section>`}
        </div></div>`;
}
function szSzerk(id){
    const d = PRV.szabalyok, x = d && d.lista.find(y => y.id === id); if(!x) return;
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal pv-modal"><div class="modal-head"><h3>Szabály</h3><button class="modal-x" data-szx aria-label="Bezárás">&times;</button></div>
        <div class="modal-body">
            <label class="pv-mezo"><span>A szabály</span><textarea data-f="c" rows="2" maxlength="300">${esc(x.c || '')}</textarea></label>
            <label class="pv-mezo"><span>Miért fontos? <i>ez segít, amikor nehéz betartani</i></span><textarea data-f="m" rows="3" maxlength="1500">${esc(x.m || '')}</textarea></label>
            <label class="pv-mezo"><span>Terület</span><select data-f="t">${d.temak.map(t => `<option value="${esc(t.id)}"${t.id === x.t ? ' selected' : ''}>${esc(t.n)}</option>`).join('')}</select></label>
            <label class="mt-olv"><input type="checkbox" data-f="p"${x.p ? ' checked' : ''}> ★ Alapelv – a területén mindig legelöl</label>
            <div class="sz-sorrend"><span>Sorrend</span><button type="button" class="btn" data-szlep="-1">▲ Előrébb</button><button type="button" class="btn" data-szlep="1">▼ Hátrébb</button></div>
        </div>
        <div class="modal-foot"><button class="btn pv-torol" data-sztorol>Törlés</button><button class="pv-ment" data-szment>Mentés</button></div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-szx]')) return ov.remove();
        if(e.target.closest('[data-sztorol]')){ if(!confirm('Törlöd ezt a szabályt?')) return; d.lista = d.lista.filter(y => y !== x); prvMent('szabalyok'); ov.remove(); renderSzabalyok(); return; }
        const lp = e.target.closest('[data-szlep]');
        if(lp){ const tars = d.lista.filter(y => y.t === x.t), i = tars.indexOf(x), j = i + +lp.dataset.szlep; if(j < 0 || j >= tars.length) return;
            const a = d.lista.indexOf(x), b = d.lista.indexOf(tars[j]); [d.lista[a], d.lista[b]] = [d.lista[b], d.lista[a]]; prvMent('szabalyok'); renderSzabalyok(); return; }
        if(e.target.closest('[data-szment]')){
            const v = k => ov.querySelector(`[data-f="${k}"]`);
            const c = v('c').value.trim(); if(!c){ v('c').focus(); return; }
            x.c = c; x.m = v('m').value.trim(); if(!x.m) delete x.m; x.t = v('t').value;
            x.p = v('p').checked; if(!x.p) delete x.p;
            prvMent('szabalyok'); ov.remove(); renderSzabalyok();
        }
    });
}
function szTemaKezelo(){
    const d = PRV.szabalyok; if(!d) return;
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    const rajz = () => `<div class="modal pv-modal"><div class="modal-head"><h3>Területek</h3><button class="modal-x" data-szx aria-label="Bezárás">&times;</button></div>
        <div class="modal-body"><div class="sz-tk">${d.temak.map((t, i) => `<div class="sz-tk-s">${szIkon(t)}<input type="text" value="${esc(t.n)}" data-sztn="${esc(t.id)}" maxlength="60" aria-label="Terület neve">
            <button type="button" class="btn" data-sztfel="${i}" title="Feljebb"${i ? '' : ' disabled'}>▲</button><button type="button" class="btn pv-torol" data-szttor="${esc(t.id)}" title="Törlés">✕</button></div>`).join('')}</div>
            <form class="szb-uj" data-szujtema><input type="text" placeholder="Új terület neve" maxlength="60" aria-label="Új terület"><button type="submit" class="pv-kapsz">Hozzáadás</button></form></div>
        <div class="modal-foot"><button class="pv-ment" data-szx>Kész</button></div></div>`;
    ov.innerHTML = rajz(); document.body.appendChild(ov);
    const ujra = () => { ov.innerHTML = rajz(); };
    ov.addEventListener('input', e => { const i = e.target.closest('[data-sztn]'); if(!i) return; const t = d.temak.find(x => x.id === i.dataset.sztn); if(t){ t.n = i.value; prvMent('szabalyok'); } });
    ov.addEventListener('submit', e => { e.preventDefault(); const i = e.target.querySelector('input'); const n = i.value.trim(); if(!n) return; d.temak.push({ id: prvUjId(), n }); prvMent('szabalyok'); ujra(); ov.querySelector('[data-szujtema] input').focus(); });
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-szx]')){ ov.remove(); renderSzabalyok(); return; }
        const f = e.target.closest('[data-sztfel]'); if(f){ const i = +f.dataset.sztfel; [d.temak[i - 1], d.temak[i]] = [d.temak[i], d.temak[i - 1]]; prvMent('szabalyok'); ujra(); return; }
        const t = e.target.closest('[data-szttor]');
        if(t){ const id = t.dataset.szttor, n = d.lista.filter(x => x.t === id).length;
            if(!confirm(n ? `A területen ${n} szabály van – ezek „Terület nélkül” maradnak. Törlöd a területet?` : 'Törlöd a területet?')) return;
            d.temak = d.temak.filter(x => x.id !== id); prvMent('szabalyok'); ujra(); }
    });
}
window.sfSzabalyLista = async () => ezMasNezet() ? [] : (await szAdat()).lista.map(x => ({ id: x.id, c: x.c, m: x.m || '', tema: szTemaNev(PRV.szabalyok, x.t) }));
window.sfSzabalyNyit = id => {
    szKer = ''; szTema = 'mind'; szNyitott = id; oiTab = 'szab'; store.save('sf_oi_tab', oiTab);
    const gorget = () => document.querySelector(`#szabBody [data-szpont="${id}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    if(prvLap('onismeret')) renderOnismeret().then(gorget); else prvMenj('onismeret', () => setTimeout(gorget, 400));
};
document.addEventListener('input', e => {
    if(!e.target.matches || !e.target.matches('[data-szker]')) return;
    szKer = e.target.value; const pos = e.target.selectionStart;
    clearTimeout(window.__szKerT); window.__szKerT = setTimeout(() => renderSzabalyok().then(() => { const i = document.querySelector('[data-szker]'); if(i){ i.focus(); try { i.setSelectionRange(pos, pos); } catch(_){} } }), 120);
});
document.addEventListener('submit', e => {
    if(!e.target.closest || !e.target.closest('#szabBody')) return;
    e.preventDefault();
    const d = PRV.szabalyok; if(!d) return;
    if(e.target.matches('[data-szuj]')){
        const c = e.target.querySelector('[data-szujc]').value.trim(); if(!c) return;
        const x = { id: prvUjId(), t: e.target.querySelector('[data-szujt]').value, c, d: new Date().toISOString() };
        d.lista.push(x); prvMent('szabalyok'); szNyitott = x.id; szKer = '';
        renderSzabalyok().then(() => document.querySelector('[data-szujc]')?.focus());
        return;
    }
    if(e.target.matches('[data-szalk]')){
        const x = d.lista.find(y => y.id === e.target.dataset.szalk), i = e.target.querySelector('input'), m = i.value.trim(); if(!x || !m) return;
        (x.alk = x.alk || []).push({ d: new Date().toISOString(), m }); prvMent('szabalyok'); renderSzabalyok();
    }
});
document.addEventListener('click', e => {
    if(!e.target.closest || !e.target.closest('#szabBody')) return;
    const ny = e.target.closest('[data-sznyit]'); if(ny){ szNyitott = szNyitott === ny.dataset.sznyit ? null : ny.dataset.sznyit; renderSzabalyok(); return; }
    const t = e.target.closest('[data-sztema], [data-szkerek]'); if(t){ const id = t.dataset.sztema || t.dataset.szkerek; szTema = szTema === id && id !== 'mind' ? 'mind' : id; renderSzabalyok(); return; }
    const sz = e.target.closest('[data-szszerk]'); if(sz){ szSzerk(sz.dataset.szszerk); return; }
    if(e.target.closest('[data-szujnyit]')){ szUjNyit = !szUjNyit || !!e.target.closest('.pv-ures'); renderSzabalyok().then(() => document.querySelector('[data-szujc]')?.focus()); return; }
    if(e.target.closest('[data-sztemakez]')){ szTemaKezelo(); return; }
    if(e.target.closest('[data-szpeldak]')){
        const d = PRV.szabalyok; if(!d) return;
        SZB_PELDAK.forEach(([ik, c, m]) => { const t = d.temak.find(x => x.ik === ik) || d.temak[0]; if(!t) return;
            d.lista.push(Object.assign({ id: prvUjId(), t: t.id, c, d: new Date().toISOString() }, m ? { m } : {})); });
        prvMent('szabalyok'); renderSzabalyok();
    }
});
