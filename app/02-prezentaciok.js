// Sikerfüzet – Sablonok, diaszerkesztő, prezentációk és vetítés
// (Az app/app.js-ből kiszervezve. A fájlok sorrendje az index.html-ben számít: mind ugyanabban a globális térben futnak.)

// ===================== SABLONOK (kimásolható szövegek, pl. Skool-posztok) =====================
// Három fő rész: Skool (saját siker-poszt és komment mások posztjára – generált változatok),
// E-mail és Telefon (saját, menthető sablonok {helyettesítő} mezőkkel). A Skool-mezők és a
// kitöltött helyettesítők ebben a böngészőben maradnak (sf_sb_*); a mentett sablonok a
// privat/{uid}_sablonok dokumentumban vannak, csak a gazdájuk látja.
// sorrend: Telefon (alapértelmezett) → E-mail / Üzenet → Skool
const SB_FO = [['telefon', 'Telefon', 'hívás-segédletek'], ['email', 'E-mail / Üzenet', 'mentett levelek'], ['skool', 'Skool', 'poszt és komment']];
const SB_SKOOL = [['siker', 'Saját poszt', 'Siker 🏆'], ['komment', 'Komment', 'mások posztjára']];
let sbFo = store.load('sf_sb_fo2', 'telefon'), sbSkool = store.load('sf_sb_skool', 'siker');
// [cím, mit ismerhetett meg az ügyfél (tárgyesetben, névelővel), zárómondat]
const SB_TERMEK = [
    ['Nyugdíjbiztosítás', 'a nyugdíj célú megtakarítás lehetőségeit', ''],
    ['Nyugdíjbiztosítás - EGYEDI ajánlat', 'a nyugdíj célú megtakarítás lehetőségeit', ''],
    ['Vagyonfelépítés', 'a befektetés és megtakarítás lehetőségeit', ''],
    ['Befektetés', 'a befektetési lehetőségeket', ''],
    ['Gyermekmegtakarítás', 'a gyermekek jövőjét támogató megtakarítás lehetőségeit', ''],
    ['Életbiztosítás', 'a család anyagi biztonságát védő életbiztosítás lehetőségeit', ''],
    ['Egészségbiztosítás', 'az egészségbiztosítás nyújtotta biztonságot', ''],
    ['Ingóság biztosítás', 'a minősített fogyasztóbarát ingóságbiztosítást', 'Előre a teljesebb körű védelemért!'],
    ['Lakásbiztosítás', 'a minősített fogyasztóbarát otthonbiztosítást', 'Előre a teljesebb körű védelemért!'],
    ['Utasbiztosítás', '', ''],
    ['Gépjármű-biztosítás', 'a gépjármű-biztosítás lehetőségeit', ''],
    ['Lakáscélú megtakarítás', 'a lakáscélú megtakarítás lehetőségeit', ''],
    ['Hitel', 'a finanszírozási lehetőségeket', ''],
];
let sbAdat = Object.assign({ termek: 'Nyugdíjbiztosítás', cim: '', leiras: null, zaro: null, mikor: 'ma', nev: '', eh: '', emoji: true }, store.load('sf_sb_siker', {}));
const sbMent = () => store.save('sf_sb_siker', sbAdat);
const sbPreset = () => SB_TERMEK.find(x => x[0] === sbAdat.termek) || null;
const sbCim = () => (sbAdat.termek === '__sajat' ? sbAdat.cim : sbAdat.termek).trim();
const sbLeiras = () => (sbAdat.leiras != null ? sbAdat.leiras : (sbPreset() || [, ''])[1]).trim();
const sbZaro = () => (sbAdat.zaro != null ? sbAdat.zaro : (sbPreset() || [, , ''])[2]).trim();
const sbEh = () => { const v = String(sbAdat.eh || '').trim().replace('.', ','); return v ? v.replace(/,$/, '') : ''; };
// A változatok: mindegyik függvény ugyanabból az adatból más megfogalmazást ad.
// l = leírás (lehet üres), z = zárómondat, e = EH-sor, N/n = Ma/ma vagy Tegnap/tegnap.
const SB_VALT = [
    ['Klasszikus', ({ N, nev, l, z, e }) => `${N} egy újabb ügyfélkapcsolati folyamat zárult sikeresen${l ? `. ${nev} szakmai támogatásával az ügyfél megismerhette ${l}.` : ` ${nev} szakmai támogatásával.`}${z ? ' ' + z : ''}${e}`],
    ['Lelkes', ({ n, nev, l, z, e, em }) => `Újabb sikeres ügyfélkapcsolat ${n}!${em ? ' 🎉' : ''} ${nev} szakmai támogatásával ${l ? `ügyfelünk megismerhette ${l}.` : 'egy újabb ügyfél kapott valódi segítséget.'}${z ? ' ' + z : ''}${e}`],
    ['Hálás', ({ n, nev, l, z, e }) => `Hálás vagyok ${nev} szakmai támogatásáért: ${n} ${l ? `egy újabb ügyfél ismerhette meg ${l}.` : 'egy újabb ügyfélkapcsolati folyamat zárult sikeresen.'}${z ? ' ' + z : ''}${e}`],
    ['Köszönet', ({ nev, l, z, e }) => `Sikeresen lezárult egy újabb ügyfélkapcsolati folyamat. Köszönet ${nev} szakmai támogatásáért${l ? ` – az ügyfél megismerhette ${l}.` : '!'}${z ? ' ' + z : ''}${e}`],
    ['Lendületes', ({ N, nev, l, z, e, em }) => `Egy lépéssel közelebb a célhoz!${em ? ' 🚀' : ''} ${N} ${nev} szakmai támogatásával ${l ? `egy újabb ügyfél ismerhette meg ${l}.` : 'újabb ügyfélkapcsolati folyamat zárult sikeresen.'}${z ? ' ' + z : ''}${e}`],
    ['Ügyfélközpontú', ({ N, nev, l, z, e }) => `${N} ismét egy ügyfél kapott segítséget a pénzügyei rendbetételéhez: ${nev} szakmai támogatásával ${l ? `megismerhette ${l}.` : 'sikeresen zárult az ügyfélkapcsolati folyamat.'}${z ? ' ' + z : ''}${e}`],
    ['Rövid', ({ N, nev, cim, e, em }) => `${N} újabb siker${em ? ' 🏆' : ''} – ${nev} szakmai támogatásával.${cim ? ` Téma: ${cim}.` : ''}${e}`],
    ['Csapat', ({ n, nev, l, z, e, em }) => `Csapatmunka a javából${em ? ' 💪' : ''}: ${n} ${nev} szakmai támogatásával újabb ügyfélkapcsolati folyamat zárult sikeresen${l ? `, az ügyfél megismerhette ${l}.` : '.'}${z ? ' ' + z : ''}${e}`],
];
function sbValtozatok(){
    const nev = '@' + (sbAdat.nev.trim().replace(/^@/, '') || 'Név'), eh = sbEh();
    const ctx = { N: sbAdat.mikor === 'tegnap' ? 'Tegnap' : 'Ma', n: sbAdat.mikor === 'tegnap' ? 'tegnap' : 'ma', nev, l: sbLeiras(), z: sbZaro(), cim: sbCim(),
        e: eh ? ` Szakmai elismerés: ${eh} EH` : '', em: sbAdat.emoji };
    return SB_VALT.map(([n, f]) => [n, f(ctx).replace(/\s+/g, ' ').trim()]);
}
async function sbMasol(szoveg){
    try { await navigator.clipboard.writeText(szoveg); return true; }
    catch(e){
        const t = document.createElement('textarea'); t.value = szoveg; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
        let ok = false; try { ok = document.execCommand('copy'); } catch(_){}
        t.remove(); return ok;
    }
}
function sbJelzes(gomb, ok){
    const er = gomb.dataset.sbcimke || gomb.textContent; gomb.dataset.sbcimke = er;
    gomb.textContent = ok ? 'Kimásolva ✓' : 'Nem sikerült'; gomb.classList.toggle('kesz', ok);
    clearTimeout(gomb._t); gomb._t = setTimeout(() => { gomb.textContent = er; gomb.classList.remove('kesz'); }, 1600);
}
function sbSikerHtml(){
    const valt = sbValtozatok(), cim = sbCim();
    const termekek = [...SB_TERMEK.map(x => x[0]), '__sajat'];
    return `<div class="sb-lay">
        <section class="card sb-urlap">
            <div class="sb-mezo"><span>Termék / a poszt címe</span>
                <div class="sb-chipek">${termekek.map(t => `<button type="button" class="sb-chip${sbAdat.termek === t ? ' on' : ''}" data-sbtermek="${esc(t)}">${t === '__sajat' ? '+ Saját cím' : esc(t)}</button>`).join('')}</div>
                ${sbAdat.termek === '__sajat' ? `<input type="text" class="sb-in" data-sbmezo="cim" value="${esc(sbAdat.cim)}" maxlength="80" placeholder="pl. Hitelkiváltás">` : ''}</div>
            <div class="sb-mezo"><span>Mikor?</span>
                <div class="sb-seg">${[['ma', 'Ma'], ['tegnap', 'Tegnap']].map(([k, n]) => `<button type="button" class="${sbAdat.mikor === k ? 'on' : ''}" data-sbmikor="${k}">${n}</button>`).join('')}</div></div>
            <label class="sb-mezo"><span>Kinek a szakmai támogatásával? (@név)</span>
                <input type="text" class="sb-in" data-sbmezo="nev" value="${esc(sbAdat.nev)}" maxlength="60" placeholder="pl. Kovács Anna"></label>
            <label class="sb-mezo"><span>Szakmai elismerés (EH)</span>
                <input type="text" class="sb-in sb-in-eh" data-sbmezo="eh" value="${esc(sbAdat.eh)}" inputmode="decimal" maxlength="10" placeholder="pl. 81,6"></label>
            <label class="sb-mezo"><span>Mit ismerhetett meg az ügyfél? <i>(üresen hagyva kimarad)</i></span>
                <input type="text" class="sb-in" data-sbmezo="leiras" value="${esc(sbLeiras())}" maxlength="160"></label>
            <label class="sb-mezo"><span>Zárómondat <i>(nem kötelező)</i></span>
                <input type="text" class="sb-in" data-sbmezo="zaro" value="${esc(sbZaro())}" maxlength="120" placeholder="pl. Előre a teljesebb körű védelemért!"></label>
            <label class="sb-kapcs"><input type="checkbox" data-sbemoji${sbAdat.emoji ? ' checked' : ''}> Emojik a szövegben</label>
        </section>
        <div class="sb-jobb">
            <section class="card sb-cim-k"><span class="c">Cím</span><b>${esc(cim || '—')}</b>
                <button type="button" class="sb-masol" data-sbmasolcim${cim ? '' : ' disabled'}>Cím másolása</button></section>
            <div class="sb-valt">${valt.map(([n, t], i) => `<section class="card sb-v">
                <div class="sb-v-fej"><span>${i + 1}. ${esc(n)}</span><button type="button" class="sb-masol" data-sbmasol="${i}">Másolás</button></div>
                <p>${esc(t).replace(/(@[^\s.,!–:]+(?: [A-ZÁÉÍÓÖŐÚÜŰ][^\s.,!–:]*)?)/g, '<b class="sb-em">$1</b>')}</p></section>`).join('')}</div>
            <p class="sb-tipp">Tipp: a Skoolban a <b>@név</b> beillesztés után csak szöveg – ha jelölésként szeretnéd, töröld ki és írd be újra a @ jellel, majd válaszd ki a listából.</p>
        </div></div>`;
}
// ---- Skool: komment mások siker-posztjára ----
// Valódi kommentek a Skoolból (a csapattagok által írtak, böngésző-bővítménnyel kigyűjtve).
// [NÉV] helyére a megadott név kerül; név nélkül a [NÉV] kimarad. A bővítmény is ebből választ majd.
const SF_KOMMENT_SABLONOK = [
    "Gratulálok [NÉV]! :)",
    "Grat [NÉV]! 🔥",
    "Szép munka [NÉV]! 💪🔥",
    "Bravo [NÉV] 🤝🏻😉",
    "Csak így tovább [NÉV]! ;)",
    "Nyomod [NÉV]!! 🚀",
    "Gratula [NÉV], ügyes vagy! 🔥",
    "Hajrá [NÉV]! :)",
    "Az igen [NÉV], gratulálok! 🎉🏆",
    "Wow, gratulálok [NÉV]! Szép teljesítmény 💯",
    "Gratulálok [NÉV], megérdemled! :)",
    "Szép volt [NÉV]! Nincs megállás 🚀💪",
    "Gratulálok, csak így tovább! :)",
    "Szép munka! 💪",
    "Ez igen! 🔥🔥",
    "Wow! Őszintén gratulálok! :)",
    "Csak így tovább, sok kicsi sokra megy! ;)",
    "Grat, grat!! 😉",
    "Ez a beszéd, csak így tovább! 💪",
    "Minden számít! Gratulálok 🔥",
];
window.SF_KOMMENT_SABLONOK = SF_KOMMENT_SABLONOK;
let sbKom = Object.assign({ nev: '' }, store.load('sf_sb_kom', {}));
const sbKomMent = () => store.save('sf_sb_kom', sbKom);
// a sablon a megadott névvel (név nélkül a [NÉV] és az előtte álló szóköz kimarad)
const sbKomKesz = (t, nev) => { nev = String(nev || '').trim();
    return nev ? t.replace(/\[NÉV\]/g, nev) : t.replace(/\s*\[NÉV\]/g, '').replace(/\s{2,}/g, ' ').trim(); };
const sbKomElo = (t, nev) => String(nev || '').trim()
    ? esc(t).replace(/\[NÉV\]/g, `<b class="sb-em">${esc(nev.trim())}</b>`)
    : esc(t).replace(/\[NÉV\]/g, '<mark class="sb-ph">[NÉV]</mark>');
function sbKommentHtml(){
    const nevvel = SF_KOMMENT_SABLONOK.map((t, i) => [t, i]).filter(([t]) => t.includes('[NÉV]'));
    const nelkul = SF_KOMMENT_SABLONOK.map((t, i) => [t, i]).filter(([t]) => !t.includes('[NÉV]'));
    const kartya = ([t, i]) => `<section class="card sb-v sb-kom"><p>${sbKomElo(t, sbKom.nev)}</p><button type="button" class="sb-masol" data-sbkommasol="${i}">Másolás</button></section>`;
    return `<div class="sb-lay">
        <section class="card sb-urlap">
            <label class="sb-mezo"><span>Kinek a posztjára? (név)</span>
                <input type="text" class="sb-in" data-sbkom="nev" value="${esc(sbKom.nev)}" maxlength="60" placeholder="pl. Marci"></label>
            <p class="sb-tipp" style="margin:0">A <b>[NÉV]</b> helyére ez kerül. Üresen hagyva a név kimarad a szövegből.</p>
            <button type="button" class="sb-masol sb-veletlen" data-sbkomveletlen>${sfIkon('kocka')} Véletlen komment másolása</button>
            <p class="sb-tipp" style="margin:0">${SF_KOMMENT_SABLONOK.length} valódi komment a Skoolból – ezek közül választ majd a böngésző-bővítmény is.</p>
        </section>
        <div class="sb-jobb">
            <div class="sb-kom-cim">Névvel · ${nevvel.length}</div>
            <div class="sb-valt sb-kom-racs">${nevvel.map(kartya).join('')}</div>
            <div class="sb-kom-cim">Név nélkül · ${nelkul.length}</div>
            <div class="sb-valt sb-kom-racs">${nelkul.map(kartya).join('')}</div>
        </div></div>`;
}
// ---- E-mail és Telefon: mentett sablonok {helyettesítő} mezőkkel ----
const SB_ALAP = [
    { id: 'e1', tip: 'email', n: 'Időpont visszaigazolása', targy: 'Találkozónk: {időpont}', sz: 'Kedves {név}!\n\nKöszönöm, hogy időt szán a találkozóra. Ezúton visszaigazolom az egyeztetett időpontot:\n\n📅 {időpont}\n📍 {helyszín}\n\nA beszélgetés nagyjából egy órát vesz igénybe. Ha bármi közbejönne, kérem, jelezzen, és keresünk új időpontot.\n\nÜdvözlettel:\n{saját név}' },
    { id: 'e2', tip: 'email', n: 'Köszönő levél találkozó után', targy: 'Köszönöm a mai beszélgetést', sz: 'Kedves {név}!\n\nKöszönöm a mai találkozót és a bizalmát. Röviden összefoglalom, amiről beszéltünk:\n\n– {1. pont}\n– {2. pont}\n\nA következő lépés: {következő lépés}. Ha közben bármilyen kérdése merülne fel, keressen bátran.\n\nÜdvözlettel:\n{saját név}' },
    { id: 'e3', tip: 'email', n: 'Ajánlás megköszönése', targy: 'Köszönöm az ajánlást', sz: 'Kedves {név}!\n\nSzeretném megköszönni, hogy ajánlott engem {ajánlott neve} figyelmébe. Sokat jelent számomra ez a bizalom, és mindent megteszek, hogy ő is elégedett legyen.\n\nÜdvözlettel:\n{saját név}' },
    { id: 't1', tip: 'telefon', n: 'Időpont-egyeztetés ajánlás alapján', sz: 'Jó napot kívánok! {saját név} vagyok. Jól hívom {név} telefonszámát?\n– {ajánló neve} ajánlotta, hogy keressem meg Önt. Most alkalmas két percet beszélni?\n\nHA IGEN:\n– Pénzügyi tanácsadóként abban segítek, hogy átláthatóbb legyen a megtakarítás, a nyugdíj és a biztosítások kérdése.\n– Egy kötetlen, nagyjából egyórás beszélgetést javasolnék. {1. időpont} vagy inkább {2. időpont} lenne jobb Önnek?\n\nHA MOST NEM ALKALMAS:\n– Semmi gond! Mikor hívhatom vissza?\n\nZÁRÁS:\n– Köszönöm, akkor {időpont} találkozunk. Küldök egy visszaigazoló e-mailt is.' },
    { id: 't2', tip: 'telefon', n: 'Utánkövetés ajánlat után', sz: 'Jó napot kívánok! {saját név} vagyok, a múlt heti találkozónk kapcsán keresem.\n– Volt ideje átnézni az ajánlatot, amit küldtem?\n\nHA IGEN:\n– Milyen kérdések merültek fel?\n– Ha minden világos, mikor tudnánk véglegesíteni? {1. időpont} vagy {2. időpont}?\n\nHA MÉG NEM:\n– Semmi gond. Mikor tudná átnézni? Akkor visszahívom, és együtt végigmegyünk rajta.\n\nZÁRÁS:\n– Köszönöm az idejét, további szép napot!' },
    { id: 't3', tip: 'telefon', n: 'Gyakori ellenvetések', sz: '„NINCS RÁ IDŐM.”\n– Megértem, épp ezért javaslom, hogy egy rövid, félórás beszélgetéssel kezdjük. Reggel vagy inkább munka után lenne jobb?\n\n„MÁR VAN TANÁCSADÓM / BIZTOSÍTÁSOM.”\n– Nagyszerű, annál könnyebb lesz összevetni. Egy második vélemény sosem árt – ha minden rendben, azt is jó tudni.\n\n„NINCS RÁ PÉNZEM.”\n– Pont ezért érdemes átnézni: sokszor a meglévő kiadások átrendezésével is lehet spórolni.\n\n„MÉG GONDOLKODOM RAJTA.”\n– Persze, ez fontos döntés. Mi az, amin még gondolkodik? Segítek tisztázni.' },
];
let sbValaszt = store.load('sf_sb_valaszt', {}), sbKitolt = store.load('sf_sb_kitolt', {});
// Közös sablonok: az admin e-mail sablonjai és hívás-segédletei mindenkinél megjelennek (config/sablonok_kozos);
// a többiek csak olvassák, a „Másolat” gombbal vehetik át a sajátjaik közé.
let sbKozos = store.load('sf_sb_kozos', []) || [], sbKozosVolt = 0, sbKozosKuldott = '';
async function sbKozosFrissit(d){
    if(typeof window.sfGetConfigDoc !== 'function') return;
    if(window.sfIsAdmin){
        if(prvNemFriss('sablonok') || typeof window.sfSaveConfigDoc !== 'function') return;
        const lista = d.lista.map(x => ({ id: x.id, tip: x.tip, n: x.n || '', sz: x.sz || '', ...(x.targy != null ? { targy: x.targy } : {}) }));
        const j = JSON.stringify(lista); if(j === sbKozosKuldott) return;
        sbKozosKuldott = j;
        window.sfSaveConfigDoc('sablonok_kozos', { lista, nev: (window.sfCurrentUser && window.sfCurrentUser.name) || '', frissitve: Date.now() }).catch(e => { sbKozosKuldott = ''; console.warn('Közös sablonok mentése sikertelen:', e); });
        return;
    }
    if(Date.now() - sbKozosVolt < 60000) return;
    sbKozosVolt = Date.now();
    try { const v = await window.sfGetConfigDoc('sablonok_kozos');
        sbKozos = ((v && v.lista) || []).map(x => ({ ...x, id: 'k:' + x.id, kozos: 1, gazda: (v && v.nev) || '' }));
        store.save('sf_sb_kozos', sbKozos);
    } catch(e){ console.warn('Közös sablonok betöltése sikertelen:', e); }
}
async function sbSablonok(){
    const d = await prvBetolt('sablonok');
    if(!Array.isArray(d.lista)) d.lista = [];
    // első használatkor induló példák (átírhatók, törölhetők) – csak ha a szerver állapota már ismert
    if(!d.alap && !prvNemFriss('sablonok')){ d.lista = [...SB_ALAP.map(x => ({ ...x })), ...d.lista]; d.alap = 1; prvMent('sablonok'); }
    await sbKozosFrissit(d);
    return d;
}
// a közös sablonok közül azok, amelyek nem egyeznek egy sajáttal (pl. a mindenkinél meglévő induló példák)
const sbKozosLista = (d, tip) => window.sfIsAdmin ? [] : sbKozos.filter(x => x.tip === tip && !d.lista.some(y => y.tip === x.tip && (y.n || '') === (x.n || '') && (y.sz || '') === (x.sz || '') && (y.targy || '') === (x.targy || '')));
const sbHelyek = t => [...new Set(String(t || '').match(/\{[^{}\n]{1,30}\}/g) || [])].map(x => x.slice(1, -1));
const sbKitoltott = t => String(t || '').replace(/\{([^{}\n]{1,30})\}/g, (m, k) => (sbKitolt[k] || '').trim() || m);
const sbElonezet = t => esc(String(t || '')).replace(/\{([^{}\n]{1,30})\}/g, (m, k) => (sbKitolt[k] || '').trim() ? `<b class="sb-ph-ki">${esc(sbKitolt[k].trim())}</b>` : `<mark class="sb-ph">{${k}}</mark>`);
// telefonos segédlet: a CSUPA NAGYBETŰS sor (pl. „HA IGEN:”) fejléc, a „–” kezdetű sor mondandó
const sbForgatokonyv = t => String(t || '').split('\n').map(sor => {
    const h = sbElonezet(sor);
    if(!sor.trim()) return '<div class="sb-fk-ures"></div>';
    if(/^[^a-záéíóöőúüű]*[A-ZÁÉÍÓÖŐÚÜŰ]{3}[^a-záéíóöőúüű]*$/.test(sor.replace(/\{[^}]*\}/g, ''))) return `<div class="sb-fk-cim">${h}</div>`;
    if(/^\s*[–-]\s/.test(sor)) return `<div class="sb-fk-mond">${h.replace(/^\s*[–-]\s/, '')}</div>`;
    return `<div class="sb-fk-sor">${h}</div>`;
}).join('');
function sbMentettHtml(d, tip){
    const sajat = d.lista.filter(x => x.tip === tip), koz = sbKozosLista(d, tip), l = [...sajat, ...koz];
    const akt = l.find(x => x.id === sbValaszt[tip]) || l[0];
    const email = tip === 'email';
    const elem = x => `<button type="button" class="sb-ml-e${akt && x.id === akt.id ? ' on' : ''}" data-sbvalaszt="${esc(x.id)}">
            <b>${esc(x.n || 'Névtelen')}</b><em>${esc((email ? x.targy : '') || String(x.sz || '').split('\n').find(s => s.trim()) || '')}</em></button>`;
    const lista = `<section class="card sb-ml">
        <div class="sb-ml-fej"><b>${email ? 'E-mail sablonok' : 'Hívás-segédletek'}</b><button type="button" class="sb-masol" data-sbuj="${tip}">+ Új</button></div>
        ${koz.length && sajat.length ? '<div class="sb-ml-cs">Sajátjaim</div>' : ''}
        ${sajat.length ? sajat.map(elem).join('')
            : `<p class="sb-tipp" style="padding:4px 4px 8px">Még nincs saját ${email ? 'e-mail sablonod' : 'segédleted'}. Az <b>+ Új</b> gombbal vehetsz fel egyet.</p>`}
        ${koz.length ? `<div class="sb-ml-cs kozos">Közös${koz[0].gazda ? ' · ' + esc(koz[0].gazda) : ''}</div>${koz.map(elem).join('')}` : ''}
        ${window.sfIsAdmin ? '<p class="sb-ml-megj">A sablonjaid a csapat többi tagjánál is megjelennek (közösként).</p>' : ''}
    </section>`;
    if(!akt) return `<div class="sb-m-lay">${lista}<div></div></div>`;
    const helyek = sbHelyek((email ? akt.targy + '\n' : '') + akt.sz);
    const reszlet = `<div class="sb-jobb">
        <section class="card sb-m-fej"><button type="button" class="sb-vissza" data-sbvissza aria-label="Vissza a listához">‹ Vissza</button><div><b>${esc(akt.n || 'Névtelen')}</b><em>${email ? 'E-mail' : 'Telefonos segédlet'}</em></div>
            <span class="sb-m-gombok">${akt.kozos ? `<span class="sb-kozos-c" title="Közös sablon – csak a másolatát szerkesztheted">Közös${akt.gazda ? ' · ' + esc(akt.gazda) : ''}</span><button type="button" class="sb-g2" data-sbmasolat="${esc(akt.id)}">Másolat a sajátjaim közé</button></span>` : `<button type="button" class="sb-g2" data-sbszerk="${esc(akt.id)}">Szerkesztés</button><button type="button" class="sb-g2" data-sbmasolat="${esc(akt.id)}">Másolat</button><button type="button" class="sb-g2 piros" data-sbtorol="${esc(akt.id)}">Törlés</button></span>`}</section>
        ${helyek.length ? `<section class="card sb-ph-k"><span class="c">Kitöltendő mezők</span><div class="sb-ph-racs">${helyek.map(k => `<label><span>${esc(k)}</span><input type="text" class="sb-in" data-sbph="${esc(k)}" value="${esc(sbKitolt[k] || '')}" maxlength="120"></label>`).join('')}</div>
            <button type="button" class="ez-link sb-ph-tor" data-sbphtor>Mezők ürítése</button></section>` : ''}
        <section class="card sb-v sb-elo" data-sbelo>${sbElonezetBlokk(akt)}</section>
    </div>`;
    return `<div class="sb-m-lay ${sbMobReszlet ? 'mob-reszlet' : 'mob-lista'}">${lista}${reszlet}</div>`;
}
function sbElonezetBlokk(akt){
    const email = akt.tip === 'email';
    return `${email ? `<div class="sb-targy"><span>Tárgy</span><b>${sbElonezet(akt.targy || '')}</b><button type="button" class="sb-masol" data-sbmtargy="${esc(akt.id)}">Tárgy másolása</button></div>` : ''}
        <div class="${email ? 'sb-level' : 'sb-fk'}">${email ? sbElonezet(akt.sz) : sbForgatokonyv(akt.sz)}</div>
        <div class="sb-elo-gombok"><button type="button" class="sb-masol" data-sbmszoveg="${esc(akt.id)}">Szöveg másolása</button>
            ${email ? `<a class="sb-g2" href="mailto:?subject=${encodeURIComponent(sbKitoltott(akt.targy || ''))}&body=${encodeURIComponent(sbKitoltott(akt.sz))}">Megnyitás levelezőben ↗</a>` : ''}</div>`;
}
function sbSzerkModal(d, x){
    const uj = !x.id, email = x.tip === 'email';
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal sb-modal"><div class="modal-head">${uj ? 'Új' : 'Sablon szerkesztése:'} ${email ? 'e-mail sablon' : 'hívás-segédlet'}</div>
        <div class="modal-body">
            <label class="sb-mezo"><span>Megnevezés</span><input type="text" class="sb-in" data-f="n" value="${esc(x.n || '')}" maxlength="80" placeholder="${email ? 'pl. Időpont visszaigazolása' : 'pl. Hideg hívás'}"></label>
            ${email ? `<label class="sb-mezo"><span>Tárgy</span><input type="text" class="sb-in" data-f="targy" value="${esc(x.targy || '')}" maxlength="160"></label>` : ''}
            <label class="sb-mezo"><span>${email ? 'Levél szövege' : 'Segédlet szövege'}</span><textarea class="sb-in sb-ta" data-f="sz" rows="13" maxlength="6000">${esc(x.sz || '')}</textarea></label>
            <p class="sb-tipp">Kapcsos zárójelbe írt szó – pl. <b>{név}</b>, <b>{időpont}</b> – kitölthető mező lesz.${email ? '' : ' A CSUPA NAGYBETŰS sor (pl. HA IGEN:) fejlécként, a „–” jellel kezdődő sor mondandóként jelenik meg.'}</p>
            <div class="sb-hiba" data-sbhiba></div>
        </div>
        <div class="modal-foot"><button type="button" class="btn" data-sbmx>Mégse</button><button type="button" class="btn primary" data-sbment>Mentés</button></div></div>`;
    document.body.appendChild(ov);
    ov.querySelector('[data-f="n"]').focus();
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-sbmx]')) return ov.remove();
        if(!e.target.closest('[data-sbment]')) return;
        const v = k => (ov.querySelector(`[data-f="${k}"]`) || {}).value || '';
        if(!v('n').trim() || !v('sz').trim()){ ov.querySelector('[data-sbhiba]').textContent = 'A megnevezés és a szöveg kötelező.'; return; }
        const y = { id: x.id || 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), tip: x.tip, n: v('n').trim(), sz: v('sz').replace(/\s+$/, ''), ...(email ? { targy: v('targy').trim() } : {}) };
        d.lista = uj ? [...d.lista, y] : d.lista.map(z => z.id === y.id ? y : z);
        sbValaszt[x.tip] = y.id; store.save('sf_sb_valaszt', sbValaszt);
        prvMent('sablonok'); ov.remove(); renderSablonok();
    });
}
// telefonon: előbb csak a lista, egy sablonra koppintva csak a sablon (Vissza gombbal)
let sbMobReszlet = false;
async function renderSablonok(){
    const host = document.getElementById('sablonokBody'); if(!host) return;
    if(!sbAdat.nev && window.sfCurrentUser && window.sfCurrentUser.displayName) sbAdat.nev = window.sfCurrentUser.displayName;
    if(sbKitolt['saját név'] == null && window.sfCurrentUser && window.sfCurrentUser.displayName) sbKitolt['saját név'] = window.sfCurrentUser.displayName;
    const ae = document.activeElement, fokusz = ae && ae.dataset ? (ae.dataset.sbmezo ? ['sbmezo', ae.dataset.sbmezo] : ae.dataset.sbkom ? ['sbkom', ae.dataset.sbkom] : null) : null;
    const poz = fokusz ? ae.selectionStart : 0;
    if(!SB_FO.some(x => x[0] === sbFo)) sbFo = 'telefon';
    let tartalom;
    if(sbFo === 'skool'){
        tartalom = `<div class="sb-alful" role="tablist">${SB_SKOOL.map(([k, n, al]) => `<button type="button" role="tab" class="${sbSkool === k ? 'on' : ''}" data-sbskool="${k}" aria-selected="${sbSkool === k}">${esc(n)}<em>${esc(al)}</em></button>`).join('')}</div>
            ${sbSkool === 'komment' ? sbKommentHtml() : sbSikerHtml()}`;
    } else {
        if(!host.querySelector('[data-sbmentett]')) host.innerHTML = sfVaz();
        const d = await sbSablonok();
        if(!prvLap('sablonok')) return;
        tartalom = `<div data-sbmentett>${sbMentettHtml(d, sbFo)}</div>`;
    }
    host.innerHTML = `<div class="sb-fej"><div><h2>Sablonok</h2><p>Kimásolható szövegek – hívás-segédletek, e-mailek és üzenetek, Skool-posztok.</p></div>
        <div class="sb-ful" role="tablist">${SB_FO.map(([k, n, al]) => `<button type="button" role="tab" class="${sbFo === k ? 'on' : ''}" data-sbfo="${k}" aria-selected="${sbFo === k}">${esc(n)}<em>${esc(al)}</em></button>`).join('')}</div></div>
        ${tartalom}`;
    if(fokusz){ const el = host.querySelector(`[data-${fokusz[0]}="${fokusz[1]}"]`); if(el){ el.focus(); try { el.setSelectionRange(poz, poz); } catch(e){} } }
}
window.sfShowSablonok = function(){ renderSablonok(); };
// ===== PREZENTÁCIÓK =====
// Beépített sablonok (nem törölhetők, másolattal testre szabhatók) + saját
// prezentációk a privát tárolóban (privat/{uid}_prezik). Vetítés teljes képernyőn,
// nyilakkal / koppintással léptetve; a {mező} helyek induláskor kitölthetők.
// Dia-típusok: cim (cím + alcím), lista (cím + pontok, opcionális kép), lepesek
// (cím + egymás utáni lépések), szam (nagy szám/szöveg + magyarázat), idezet.
const PZI_TIPUSOK = [['cim', 'Címdia'], ['lista', 'Felsorolás'], ['lepesek', 'Lépések'], ['szam', 'Kiemelt szám'], ['idezet', 'Idézet / üzenet']];
// Egyetlen téma: minden prezentáció világos (a régi p.tema érték megmarad az adatban, de nem számít).
const PZI_TEMA = 'vilagos';
// Feltöltött (PDF / kép) diák: oldalanként egy JPEG a Firestore-ban, ugyanott, ahol a
// jegyzetek képei vannak (note_images, a gazdájáé) – a prezentáció csak az azonosítót tárolja.
const pziKepCache = new Map();
async function pziKepUrl(id){
    if(!id) return '';
    if(pziKepCache.has(id)) return pziKepCache.get(id);
    let u = '';
    try { const d = window.sfNlKep ? await window.sfNlKep.get(id) : null; if(d && d.data) u = `data:${d.mime || 'image/jpeg'};base64,${d.data}`; } catch(e){}
    if(!u) try { const d = typeof window.sfGetConfigDoc === 'function' ? await window.sfGetConfigDoc('pzikep_' + id) : null; if(d && d.data){ u = `data:${d.mime || 'image/jpeg'};base64,${d.data}`; pziKozosKepek.add(id); } } catch(e){}
    if(u) pziKepCache.set(id, u);
    return u;
}
function pziKepekBetolt(root){
    (root || document).querySelectorAll('img[data-pzikep]:not([src])').forEach(async el => {
        const u = await pziKepUrl(el.dataset.pzikep);
        if(u) el.src = u; else el.replaceWith(Object.assign(document.createElement('div'), { className: 'pzi-kep-hiany', textContent: 'A dia képe nem tölthető be' }));
    });
}
// A már nem használt képek törlése (egy képre több prezentáció is hivatkozhat a másolatok miatt).
function pziKepTakarit(ids, d){
    const hKepek = x => [...String(x.h || '').matchAll(/data-pzikep="([^"]+)"/g)].map(m => m[1]);
    const hasznalt = new Set([...d.lista, ...Object.values(d.sablonok || {})].flatMap(p => p.diak.flatMap(x => [x.kepId, ...hKepek(x)])).filter(Boolean));
    ids.filter(id => id && !hasznalt.has(id)).forEach(id => { pziKepCache.delete(id); if(window.sfNlKep) window.sfNlKep.del(id); });
}
async function pziMentKep(c, nev){
    let q = .82, url;
    for(;;){
        url = c.toDataURL('image/jpeg', q);
        if(url.length < 900000) break;
        if(q > .5){ q -= .12; continue; }
        const k = document.createElement('canvas'); k.width = Math.round(c.width * .75); k.height = Math.round(c.height * .75);
        k.getContext('2d').drawImage(c, 0, 0, k.width, k.height); c = k; q = .75;
    }
    const id = await window.sfNlKep.add({ mime: 'image/jpeg', data: url.split(',')[1], nev });
    if(!id) throw new Error('A kép mentése nem sikerült.');
    pziKepCache.set(id, url);
    return { t: 'kep', kepId: id, c: '', s: '', j: '' };
}
async function pziFeltolt(files){
    files = [...(files || [])]; if(!files.length) return;
    if(!window.sfIsAdmin){ alert('Prezentációt csak az admin tölthet fel.'); return; }
    if(files.some(f => /\.(pptx?|key|odp)$/i.test(f.name))){
        alert('A PowerPoint / Keynote fájlt előbb mentsd el PDF-ként, és azt töltsd fel:\n\n• PowerPoint: Fájl → Mentés másként → PDF\n• Keynote: Fájl → Exportálás → PDF\n• Google Diák: Fájl → Letöltés → PDF-dokumentum');
        return;
    }
    const pdf = files.find(f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    const kepek = files.filter(f => /^image\//.test(f.type)).sort((a, b) => a.name.localeCompare(b.name, 'hu', { numeric: true }));
    if(!pdf && !kepek.length){ alert('PDF-et vagy képeket (JPG, PNG) tölthetsz fel.'); return; }
    if(!window.sfNlKep){ alert('A feltöltéshez be kell jelentkezni.'); return; }
    const nev = (pdf ? pdf.name : kepek[0].name).replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Feltöltött prezentáció';
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal sb-modal"><div class="modal-head">Feltöltés: ${esc(nev)}</div><div class="modal-body"><p class="pzi-fel-all">Előkészítés…</p><i class="pzi-fel-hal"><i></i></i></div></div>`;
    document.body.appendChild(ov);
    const all = (t, x) => { ov.querySelector('.pzi-fel-all').textContent = t; ov.querySelector('.pzi-fel-hal i').style.width = (x * 100) + '%'; };
    const diak = [];
    try {
        if(pdf){
            const pdfjs = await regPdfJs();
            const doc = await pdfjs.getDocument({ data: new Uint8Array(await pdf.arrayBuffer()) }).promise;
            const n = Math.min(doc.numPages, 80);
            for(let i = 1; i <= n; i++){
                all(`${i}. / ${n} oldal feldolgozása…`, (i - 1) / n);
                const page = await doc.getPage(i);
                const v0 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: 1600 / Math.max(v0.width, v0.height * 16 / 9) });
                const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
                const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
                await page.render({ canvasContext: ctx, viewport: vp }).promise;
                diak.push(await pziMentKep(c, `${nev} – ${i}. dia`));
            }
        } else {
            for(let i = 0; i < kepek.length; i++){
                all(`${i + 1}. / ${kepek.length} kép feldolgozása…`, i / kepek.length);
                const url = URL.createObjectURL(kepek[i]);
                const img = await new Promise((ok, hiba) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => hiba(new Error('Nem olvasható kép: ' + kepek[i].name)); im.src = url; });
                const sk = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight * 16 / 9));
                const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * sk); c.height = Math.round(img.naturalHeight * sk);
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
                diak.push(await pziMentKep(c, `${nev} – ${i + 1}. dia`));
            }
        }
    } catch(e){
        ov.remove();
        if(diak.length) pziKepTakarit(diak.map(x => x.kepId), await pziAdat());
        alert('A feltöltés nem sikerült: ' + (e && e.message || e));
        return;
    }
    ov.remove();
    const d = await pziAdat();
    // a feltöltött anyag rögtön közös: mindenki ugyanazt használja (a képei a kiadáskor a közös tárba másolódnak)
    const p = { id: 'tpl-u' + pziId(), n: nev, tema: PZI_TEMA, feltoltott: 1, diak };
    d.sablonok = d.sablonok || {}; d.sablonok[p.id] = p; prvMent('prezik');
    pziSzerk = null; renderPrezik();
}
// ---- „Gondtalan nyugdíjas élet” – a Keynote-prezentáció újraépítve (1280×720) ----
// Animáció: data-a = belépés módja (fel, bal, jobb, zoom, nyit), --d = késleltetés.
// A .fr elemek kattintásra (→ / szóköz) jelennek meg, sorban. A data-szam elem
// megjelenéskor felpörgeti a benne lévő számot.
const NYD_K = 'prezi/nyugdij/';
const nydPoz = (l, t, w, h) => `left:${l}px;top:${t}px;${w ? `width:${w}px;` : ''}${h ? `height:${h}px;` : ''}`;
const nydLogo = `<img class="ab nyd-logo" src="${NYD_K}ovb.png" alt="OVB">`;
const nydFej = (kick, cim) => (kick ? `<div class="ab nyd-kick" data-a="fel">${kick}</div>` : '') + `<div class="ab nyd-cim${kick ? '' : ' fent'}" data-a="fel" style="--d:.08s">${cim}</div>`;
const nydForras = t => `<div class="ab nyd-forras" data-a="fel" style="--d:.6s">${t}</div>`;
const NYD_ICON = {
    haz: '<svg viewBox="0 0 24 24" fill="none" stroke="#4a6280" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/></svg>',
    pajzs: '<svg viewBox="0 0 24 24" fill="none" stroke="#66cccc" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
    ora: '<svg viewBox="0 0 24 24" fill="none" stroke="#ff99cc" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
};
const NYD_DIAK = [
    // 1. Címdia
    { t: 'html', j: 'Nyitás az oktatási anyag szerint: „Kedves …! Említette az elemzés során, hogy Önnek fontos a nyugdíj témaköre. Biztosan hallott már a nyugdíjproblémáról? Rengeteget lehet olvasni erről a médiában, hallani a rádióban és látni a tévében.”',
      h: `<div class="nyd sotet">
        <div class="ab nyd-foto" data-a="jobb" style="${nydPoz(660, 0, 620, 720)}"><img src="${NYD_K}par.jpg" alt=""></div>
        <div class="ab nyd-c1" data-a="fel" style="${nydPoz(48, 200, 580)}--d:.25s">Gondtalan nyugdíjas élet</div>
        <div class="ab nyd-c1-al" data-a="fel" style="${nydPoz(48, 352, 580)}--d:.45s">a megfelelő nyugdíj-előtakarékossággal</div>
        <div class="ab nyd-c1-nev" data-a="fel" style="${nydPoz(48, 420, 580)}--d:.6s">{előadó|Szécsi Márk · Fiókvezető}</div>
        <img class="ab" src="${NYD_K}ovb.png" alt="OVB" data-a="fel" style="${nydPoz(37, 580, 65)}--d:.75s">
      </div>` },
    // 2.
    { t: 'html', j: '„Biztosan hallott már a nyugdíjproblémáról? Rengeteget lehet olvasni erről a médiában, hallani a rádióban és látni a tévében.” Kérdezze meg, ő mit hallott róla.',
      h: `<div class="nyd">${nydFej('', 'Közeleg a nyugdíjkatasztrófa')}
        <div class="ab nyd-kep" data-a="zoom" style="${nydPoz(235, 104, 809, 507)}--d:.2s"><img src="${NYD_K}ujsagcikkek.jpg" alt=""></div>${nydLogo}</div>` },
    // 3.
    { t: 'html', j: '„Ennek az oka, hogy Magyarországon egy felosztó-kirovó nyugdíjrendszer működik. Ez azt jelenti, hogy jelenleg két adófizető tart el egy nyugdíjast; a múltban 3 ember tartott el egy nyugdíjast, és a demográfiai adatok alapján 2030-ra érjük el, hogy 1 ember fog eltartani 1 nyugdíjast. Mit gondol, le lehet vonni egy ember fizetéséből annyit, hogy egy másik ember megéljen belőle?” Várja meg a választ.',
      h: `<div class="nyd">${nydFej('', 'Felosztó-kirovó rendszer')}
        <div class="ab nyd-kep" data-a="bal" style="${nydPoz(48, 111, 707, 413)}--d:.2s"><img src="${NYD_K}felosztas.png" alt=""></div>
        <div class="ab nyd-szov" data-a="fel" style="${nydPoz(792, 200, 453)}--d:.55s">Ma két adófizető tart el egy nyugdíjast. Régen hárman voltak, a demográfiai adatok szerint hamarosan egy az egyhez lesz az arány.</div>
        <div class="ab nyd-szov nyd-kerdes fr" data-a="fel" style="${nydPoz(792, 318, 453)}">Le lehet vonni egy ember fizetéséből annyit, hogy egy másik ember megéljen belőle?</div>${nydLogo}</div>` },
    // 4.
    { t: 'html', j: 'Sokan meglepődnek: azt hiszik, a befizetett járulék „gyűlik” nekik. Tisztázza egyszerűen: a nyugdíj összege nem az ügyfélen múlik.',
      h: `<div class="nyd sotet">${nydFej('Hogyan működik?', 'Az Ön befizetése nem az Ön számlájára megy')}
        <div class="ab nyd-doboz feher" data-a="bal" style="${nydPoz(48, 152, 519, 140)}--d:.25s"><b>Mai dolgozók</b><span>nyugdíjjárulékot fizetnek</span></div>
        <svg class="ab nyd-nyil" data-a="nyit" style="${nydPoz(593, 196, 93, 50)}--d:.6s" viewBox="0 0 280 140"><path d="M0 42h168V14l111 56-111 56V98H0z" fill="#ff3399"/></svg>
        <div class="ab nyd-doboz feher" data-a="jobb" style="${nydPoz(713, 152, 519, 140)}--d:.85s"><b>Mai nyugdíjasok</b><span>ebből kapják a havi nyugdíjat</span></div>
        <div class="ab nyd-szov vil fr" data-a="fel" style="${nydPoz(48, 329, 1190)}">Az Ön nyugdíját a <em>jövő dolgozói</em> fizetik majd. A Ratkó-unokák 2039–2042 közötti nyugdíjba vonulása újabb terhet tesz a kasszára.</div>
        ${nydForras('Forrás: economx.hu – a nyugdíjrendszer fenntarthatósága (2025. dec.)')}${nydLogo}</div>` },
    // 5.
    { t: 'html', j: 'Kérdezze: szerinte ez a rendszer 20–30 év múlva több vagy kevesebb nyugdíjat fog tudni fizetni, mint ma?',
      h: `<div class="nyd">${nydFej('Miért lesz nehezebb?', 'Egyre kevesebb befizető, egyre több nyugdíjas')}
        <div class="ab nyd-stat" data-a="fel" style="${nydPoz(48, 160, 384)}--d:.25s"><b data-szam>186 000</b><span>új nyugdíjas (és egyéb ellátott) évente – szemben <strong>83 000</strong> új érettségizővel (2000–2020 átlaga)</span></div>
        <div class="ab nyd-stat fr" data-a="fel" style="${nydPoz(453, 160, 384)}"><b>20% →<br>33%</b><span>ennyire nőhet a nyugdíjasok aránya 40 éven belül, ha a korhatár nem változik</span></div>
        <div class="ab nyd-stat fr" data-a="fel" style="${nydPoz(859, 160, 384)}"><b>1 : 1</b><span>2050-re két aktív korúra jut egy 65 év feletti</span></div>
        ${nydForras('Forrás: bankmonitor.hu – Három grafikon a közelgő nyugdíjkatasztrófáról (KSH-adatok alapján)')}${nydLogo}</div>` },
    // 6.
    { t: 'html', j: 'Hagyja hatni a számot. Kérdezze meg: ebből ki tudná fizetni a mostani havi kiadásait? Rezsi, élelmiszer, gyógyszer, autó?',
      h: `<div class="nyd sotet">${nydFej('Mit ad ma az állam?', 'Az átlagos öregségi nyugdíj 2026-ban')}
        <div class="ab nyd-nagyszam" data-a="zoom" data-szam style="${nydPoz(48, 160)}--d:.3s">~259 000 Ft</div>
        <div class="ab nyd-szov vil" data-a="fel" style="${nydPoz(48, 292, 700)}--d:.5s">átlagos havi öregségi nyugdíj, 2026. januártól</div>
        <div class="ab nyd-vonal fr" data-a="fel" style="${nydPoz(805, 166, 2, 160)}"></div>
        <div class="ab nyd-median fr" data-a="jobb" style="${nydPoz(889, 160, 353)}"><b data-szam>217 260 Ft</b><span>a medián nyugdíj (2025. október) – a nyugdíjasok <strong>fele ennél is kevesebbet</strong> kap</span></div>
        ${nydForras('Forrás: KSH-adatok alapján – biztosdontes.hu (2026-os emelés), bankmonitor.hu (medián, 2025. okt.)')}${nydLogo}</div>` },
    // 7.
    { t: 'html', j: 'Tegye személyessé: ha holnaptól a fizetése felét kapná, mit hagyna el először? Hagyja, hogy ő sorolja.',
      h: `<div class="nyd">${nydFej('A nyugdíjszakadék', 'Nyugdíjba vonuláskor a jövedelem kb. a felére esik')}
        <div class="ab nyd-cimke" data-a="fel" style="${nydPoz(48, 152)}--d:.2s">Nettó átlagkereset (2026. július)</div>
        <div class="ab nyd-sav teal" data-a="nyit" style="${nydPoz(48, 188, 800, 67)}--d:.35s"></div>
        <div class="ab nyd-savertek" data-a="fel" data-szam style="${nydPoz(869, 196)}--d:.9s">523 300 Ft</div>
        <div class="fr" data-a="fade">
          <div class="ab nyd-cimke" style="${nydPoz(48, 281)}">Átlagos öregségi nyugdíj (2026)</div>
          <div class="ab nyd-sav pink nyd-nyilo" style="${nydPoz(48, 317, 396, 67)}"></div>
          <div class="ab nyd-savertek" data-szam style="${nydPoz(465, 325)}">~259 000 Ft</div>
        </div>
        <div class="ab nyd-szov nyd-kerdes fr" data-a="fel" style="${nydPoz(48, 411, 1100)}">≈ 49% · havonta kb. 264 000 Ft-tal kevesebb</div>
        ${nydForras('Forrás: KSH, 2026. júliusi keresetek (adozona.hu); átlagnyugdíj: biztosdontes.hu. Átlagokra számolt arány.')}${nydLogo}</div>` },
    // 8.
    { t: 'html', j: '„Nyugdíjas éveiben nem fog éhezni… de nem biztos, hogy azt fog ebédelni, amit szeretne, hanem ami belefér a költségvetésbe. Normális dolgok luxussá válnak. Normális életöröm nem lesz megfizethető.” Kérdezze: milyen életszínvonal-változást fog ez okozni Önnél?',
      h: `<div class="nyd">${nydFej('', 'Ha a jövedelme több, mint felére csökken…')}
        <div class="ab nyd-kep" data-a="fel" style="${nydPoz(263, 104, 755, 507)}--d:.2s"><img src="${NYD_K}eletszinvonal.jpg" alt=""></div>${nydLogo}</div>` },
    // 9.
    { t: 'html', j: '„Lesznek olyan emberek, akik nyugdíjas éveikben lakótársat keresnek, visszaadják a telefonjukat, eladják az autójukat. Fennáll a veszély, hogy ezek az emberek mi leszünk!”',
      h: `<div class="nyd">${nydFej('', 'Ha a jövedelme több, mint felére csökken…')}
        <div class="ab nyd-kep" data-a="fel" style="${nydPoz(204, 104, 872, 507)}--d:.2s"><img src="${NYD_K}valtozas.jpg" alt=""></div>${nydLogo}</div>` },
    // 10.
    { t: 'html', j: 'Az eredeti dián szereplő cikkcím: „Ez lehet a magyar nyugdíjasok veszte: totális összeomlás jön”. Kérdezze: Ön mire számít – munkából vagy megtakarításból lesz plusz bevétele?',
      h: `<div class="nyd sotet">${nydFej('Ha a jövedelme több, mint felére csökken…', 'A magyarok harmada már nem bízik az állami nyugdíjban')}
        <div class="ab nyd-harmad" data-a="zoom" style="${nydPoz(48, 168, 357)}--d:.3s">1/3</div>
        <div class="ab nyd-szov vil nyd-vastag" data-a="fel" style="${nydPoz(432, 152, 824)}--d:.55s">biztos benne, hogy a nyugdíja mellett <strong>más jövedelemforrása is lesz</strong> időskorában – vagyis úgy gondolja, hogy a mostani rendszer így fenntarthatatlan.</div>
        <div class="ab nyd-szov nyd-teal nyd-vastag fr" data-a="fel" style="${nydPoz(432, 265, 824)}">Nem mindegy, hogy ez a bevétel munkából vagy megtakarításból származik majd.</div>${nydLogo}</div>` },
    // 11.
    { t: 'html', j: 'Kérdezze: Ön hány évesen szeretné abbahagyni a munkát? És mi van, ha addig egészségileg nem bírja? Aki magára számít, az dönthet arról, mikor áll meg.',
      h: `<div class="nyd">${nydFej('Mit gondolnak az emberek?', 'Már ők sem hisznek a 65 éves nyugdíjban')}
        <div class="ab nyd-kartya vilagos teal-cs" data-a="fel" style="${nydPoz(48, 152, 576, 253)}--d:.25s"><span>A hivatalos korhatár ma</span><b class="nyd-ev teal" data-szam>65 év</b></div>
        <div class="ab nyd-kartya sotet pink-cs fr" data-a="fel" style="${nydPoz(656, 152, 576, 253)}"><span>Amire a 30–59 évesek átlagosan számítanak</span><b class="nyd-ev pink" data-szam>69 év</b><em>A 30-as és 40-es korosztály leggyakoribb válasza: <strong>70 év</strong></em></div>
        ${nydForras('Forrás: K&amp;H Biztosító reprezentatív felmérése (infostart.hu, 2022); korhatár 2026-ban: Nyugdíjguru (infostart.hu)')}${nydLogo}</div>` },
    // 12.
    { t: 'html', j: 'Minden lépés kicsi és érthető döntésnek tűnik, mégis lefelé visz. Kérdezze: ezek közül melyik állomáson van most? Mit mondott magának eddig, amikor szóba került?',
      h: `<div class="nyd sotet">${nydFej('És ha nem tesz semmit?', 'Így néz ki a „majd ráérek” útvonal')}
        <div class="ab nyd-lepcso" data-a="fel" style="${nydPoz(48, 147, 284, 143)}--d:.3s"><b>1. Ma</b><span>„Most nem fér bele, majd jövőre.”</span></div>
        <div class="ab nyd-lepcso fr" data-a="fel" style="${nydPoz(348, 187, 284, 143)}"><b>2. 5–10 év</b><span>Lakás, autó, gyerekek – mindig van fontosabb.</span></div>
        <div class="ab nyd-lepcso fr" data-a="fel" style="${nydPoz(648, 227, 284, 168)}"><b>3. 55 évesen</b><span>Feltűnik, hogy közel a vége – a szükséges havi összeg többszörös.</span></div>
        <div class="ab nyd-lepcso pink fr" data-a="fel" style="${nydPoz(948, 267, 284, 137)}"><b>4. 65 évesen</b><span>Fél fizetés. Tovább dolgozni, vagy a gyerekekre szorulni.</span></div>${nydLogo}</div>` },
    // 13.
    { t: 'html', j: 'Ezek az emberek nyugdíjas korukban is dolgoznak, mert a nyugdíjukból nem tudnak megélni. Kérdezze: Ön hány évesen szeretne még dolgozni?',
      h: `<div class="nyd">${nydFej('', 'A nyugdíjkatasztrófa már elkezdődött!')}
        <div class="ab nyd-kep" data-a="zoom" style="${nydPoz(285, 104, 708, 507)}--d:.2s"><img src="${NYD_K}dolgozo-nyugdijasok.jpg" alt=""></div>${nydLogo}</div>` },
    // 14. – az ügyfél számai: vetítés előtt kitölthetők
    { t: 'html', j: 'A célösszeg: kívánt havi összeg × 12 hónap × a nyugdíjban várhatóan töltött évek (férfiaknál kb. 14 év). Kérdezze vissza: jól emlékszem, hogy ennyit keres havonta? Ha nincs teljes bejelentés, a várható állami nyugdíj ennél is alacsonyabb lehet.',
      h: `<div class="nyd">${nydFej('Kiértékelés', 'Az Ön számai')}
        <div class="ab nyd-kartya vilagos teal-cs kicsi" data-a="fel" style="${nydPoz(48, 147, 380, 203)}--d:.25s"><span>Mai munkabér</span><b data-szam>{mai munkabér|490 000 Ft}</b></div>
        <div class="ab nyd-kartya vilagos pink-cs kicsi" data-a="fel" style="${nydPoz(449, 147, 380, 203)}--d:.45s"><span>Várható állami nyugdíj</span><b class="pinkszin" data-szam>{várható állami nyugdíj|147 000 Ft}</b><em>{állami nyugdíj megjegyzés|a bér kb. 30%-a (nem teljes bejelentés miatt)}</em></div>
        <div class="ab nyd-kartya vilagos teal-cs kicsi" data-a="fel" style="${nydPoz(852, 147, 380, 203)}--d:.65s"><span>Kívánt havi összeg nyugdíjasként</span><b data-szam>{kívánt havi összeg|343 000 Ft}</b><em>{kívánt összeg megjegyzés|a mai nettó 100%-a, 14 évre}</em></div>
        <div class="ab nyd-celdoboz fr" data-a="fel" style="${nydPoz(48, 381, 1184, 161)}"><div><span>Öngondoskodás célösszege</span><b data-szam>{célösszeg|57 624 000 Ft}</b></div><div class="jobb"><p>Rendelkezésre álló idő: <strong>{rendelkezésre álló idő|30 év}</strong></p><p>Cél: <strong>{az ügyfél célja|pecázni Magyarországon}</strong></p></div></div>
        ${nydLogo}</div>` },
    // 15.
    { t: 'html', j: 'Foglalja össze még egyszer az előnyöket: teljes piaci hozam a bank helyett, szétterített kockázat világszerte, 20% állami támogatás, és az idő Ön mellett dolgozik.',
      h: `<div class="nyd">${nydFej('A megoldás', 'A nyugdíja három lábon áll – kettő Önön múlik')}
        <div class="ab nyd-lab vilagos" data-a="fel" style="${nydPoz(48, 152, 380, 244)}--d:.25s">${NYD_ICON.haz}<b>Állami nyugdíj</b><span>Az alap – de átlagosan a mai fizetés kb. fele.</span></div>
        <div class="ab nyd-lab sotet fr" data-a="fel" style="${nydPoz(449, 152, 380, 244)}">${NYD_ICON.pajzs}<b>Öngondoskodás</b><span>Nyugdíjbiztosítás befektetési alapokkal – az állam 20% SZJA-visszatérítéssel támogatja.</span></div>
        <div class="ab nyd-lab sotet fr" data-a="fel" style="${nydPoz(852, 152, 380, 244)}">${NYD_ICON.ora}<b>Idő</b><span>A legerősebb tényező: minél korábban kezdi, annál kevesebb kell havonta.</span></div>
        ${nydForras('SZJA-visszatérítés: nyugdíjbiztosításnál évi max. 130 000 Ft, nyugdíjpénztárnál évi max. 150 000 Ft (az aktuális szabályok szerint).')}${nydLogo}</div>` }
];
// ===== Cégadatok a bemutatókban (Beállítások → Vezetői → „Cégbemutató – számok”, config/ceg_szamok, csak az admin menti) =====
// A diákon ⟦kulcs⟧ jelöli őket; vetítéskor és az előnézetben a beállított érték kerül a helyére.
const CEG_SZ_MEZOK = [
    ['alapEv', 'Az OVB alapításának éve', '1970'], ['alapHely', 'Alapítás helye (ragozva)', 'Kölnben'], ['huEv', 'Magyarországon jelen van … óta', '1992'],
    ['orszag', 'Országok száma Európában', '17'], ['ugyfel', 'Ügyfelek száma (Európa)', '5 millió'], ['munkatars', 'Munkatársak száma (Cégbemutató 2024)', '30 000'],
    ['tanacsado', 'Pénzügyi tanácsadók (Európa)', '~6 000'], ['szerzEv', 'Új szerződés évente', '520 000'], ['szerzPerc', 'Szerződéskötés gyakorisága', '1 / perc'],
    ['partner', 'Termékpartnerek', '100+']
];
let cegSzBeall = store.load('sf_ceg_szamok', null) || {};
const cegSz = k => { if(k === 'evTap'){ const e = parseInt(cegSz('alapEv'), 10); return e ? `${new Date().getFullYear() - e}+` : '56+'; }
    const v = cegSzBeall[k]; return String(v != null && String(v).trim() ? v : (CEG_SZ_MEZOK.find(x => x[0] === k) || [])[2] || '').trim(); };
const CG = k => `⟦${k}⟧`;
const cegSzov = v => String(v || '').replace(/⟦(\w+)⟧/g, (m, k) => esc(cegSz(k)) || m);
// induláskor egyszer frissítjük a központi értékeket (addig a legutóbb látottak / alapértékek)
let cegSzP = null;
const cegSzBetolt = (friss) => { if(cegSzP && !friss) return cegSzP;
    return cegSzP = (typeof window.sfGetConfigDoc === 'function' ? window.sfGetConfigDoc('ceg_szamok') : Promise.resolve(null))
        .then(d => { if(d && d.ertek){ cegSzBeall = d.ertek; store.save('sf_ceg_szamok', d.ertek); } return cegSzBeall; }).catch(() => cegSzBeall); };
setTimeout(() => { cegSzBetolt(); }, 4000);
// Mező a diákon: {név} vagy {név|alapérték} – az alapérték látszik, ha nem töltöd ki.
const PZI_HELY_RE = /\{([^{}\n]{1,80})\}/g;
const pziHelyBont = m => { const i = m.indexOf('|'); return i < 0 ? [m.trim(), ''] : [m.slice(0, i).trim(), m.slice(i + 1)]; };
// A „Cégbemutató 2024” (OVB) diái – a PowerPoint-fájlból átalakítva (prezi/ceg), az eredeti animációs sorrenddel.
const CEG_DIAK = [
    { t: 'html', j: "", h: "<div class=\"ce\" style=\"background:#fff\"><div class=\"ab ce-pic\" style=\"left:0.0px;top:0.0px;width:1280.0px;height:720.0px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image1.jpg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp\" style=\"left:141.0px;top:240.0px;width:707.0px;height:253.73px;\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:64.0px;font-weight:400;color:#ffffff;font-family:'Poppins',sans-serif;\">NÉHÁNY LÉPÉS</span></p><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:72.0px;font-weight:700;color:#ffffff;font-family:'Poppins',sans-serif;\">A PÉNZÜGYI </span></p><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:0.99;\"><span style=\"font-size:72.0px;font-weight:700;color:#ffffff;font-family:'Poppins',sans-serif;\">ELÉGEDETTSÉGHEZ</span></p></div></div></div>" },
    { t: 'html', j: "", h: "<div class=\"ce\" style=\"background:#fff\"><div class=\"ab ce-pic\" style=\"left:0.0px;top:0.0px;width:1280.0px;height:720.0px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image2.jpg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:982.54px;top:585.56px;width:313.42px;height:17.78px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"2\"><div class=\"ce-in\" style=\"background:#00b7e5;\"></div></div><div class=\"ab ce-sp\" style=\"left:872.67px;top:253.67px;width:21.67px;height:33.83px;\"><div class=\"ce-tx\" style=\"padding:0.0px 0.0px 0.0px 0.0px;justify-content:flex-start;white-space:nowrap;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:14.67px;font-weight:700;color:#ffffff;font-family:'Poppins',sans-serif;\">L</span></p></div></div><div class=\"ab ce-sp\" style=\"left:880.0px;top:253.67px;width:23.5px;height:33.83px;\"><div class=\"ce-tx\" style=\"padding:0.0px 0.0px 0.0px 0.0px;justify-content:flex-start;white-space:nowrap;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:14.67px;font-weight:700;color:#ffffff;font-family:'Poppins',sans-serif;\">T</span></p></div></div><div class=\"ab ce-sp\" style=\"left:889.0px;top:253.67px;width:23.83px;height:33.83px;\"><div class=\"ce-tx\" style=\"padding:0.0px 0.0px 0.0px 0.0px;justify-content:flex-start;white-space:nowrap;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:14.67px;font-weight:700;color:#ffffff;font-family:'Poppins',sans-serif;\">P</span></p></div></div><div class=\"ab ce-sp\" style=\"left:846.33px;top:193.83px;width:56.17px;height:55.83px;\"><svg class=\"ce-g\" viewBox=\"0 0 56.17 55.83\" preserveAspectRatio=\"none\"><path d=\"M1.46 22.50 C1.46 10.83 10.82 1.46 22.26 1.46 C33.91 1.46 43.27 10.83 43.27 22.50 C43.27 34.17 33.91 43.75 22.26 43.75 C10.82 43.75 1.46 34.17 1.46 22.50 M55.54 53.54 C45.35 43.75 45.35 43.75 45.35 43.75 C44.93 43.33 44.31 43.33 43.89 43.54 C38.48 38.13 38.48 38.13 38.48 38.13 C42.23 34.17 44.52 28.54 44.52 22.50 C44.52 10.21 34.53 0.00 22.26 0.00 C9.99 0.00 0.00 10.21 0.00 22.50 C0.00 35.00 9.99 45.00 22.26 45.00 C28.08 45.00 33.49 42.92 37.44 39.17 C43.06 44.58 43.06 44.58 43.06 44.58 C43.06 45.00 43.06 45.42 43.48 45.63 C53.88 55.63 53.88 55.63 53.88 55.63 C54.09 55.83 54.29 55.83 54.71 55.83 C55.13 55.83 55.33 55.83 55.75 55.42 C56.17 55.00 56.17 54.17 55.54 53.54\" fill=\"#ffffff\" stroke=\"none\"/></svg></div><div class=\"ab ce-sp\" style=\"left:846.33px;top:193.83px;width:56.17px;height:55.83px;\"><svg class=\"ce-g\" viewBox=\"0 0 56.17 55.83\" preserveAspectRatio=\"none\"><path d=\"M1.46 22.50 C1.46 10.83 10.82 1.46 22.26 1.46 C33.91 1.46 43.27 10.83 43.27 22.50 C43.27 34.17 33.91 43.75 22.26 43.75 C10.82 43.75 1.46 34.17 1.46 22.50 Z M55.54 53.54 C45.35 43.75 45.35 43.75 45.35 43.75 C44.93 43.33 44.31 43.33 43.89 43.54 C38.48 38.13 38.48 38.13 38.48 38.13 C42.23 34.17 44.52 28.54 44.52 22.50 C44.52 10.21 34.53 0.00 22.26 0.00 C9.99 0.00 0.00 10.21 0.00 22.50 C0.00 35.00 9.99 45.00 22.26 45.00 C28.08 45.00 33.49 42.92 37.44 39.17 C43.06 44.58 43.06 44.58 43.06 44.58 C43.06 45.00 43.06 45.42 43.48 45.63 C53.88 55.63 53.88 55.63 53.88 55.63 C54.09 55.83 54.29 55.83 54.71 55.83 C55.13 55.83 55.33 55.83 55.75 55.42 C56.17 55.00 56.17 54.17 55.54 53.54 Z\" fill=\"none\" stroke=\"#ffffff\" stroke-width=\"0.33\"/></svg></div><div class=\"ab ce-pic fr\" style=\"left:821.8px;top:119.09px;width:163.39px;height:202.83px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"6\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image3.png\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:641.12px;top:119.09px;width:163.39px;height:202.83px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"8\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image4.png\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:548.77px;top:284.44px;width:163.8px;height:203.33px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"9\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image5.png\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:639.33px;top:451.0px;width:163.5px;height:202.97px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"10\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image6.png\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:819.17px;top:450.91px;width:163.49px;height:203.06px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"2\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image7.png\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:915.19px;top:285.64px;width:163.49px;height:203.06px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"4\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image8.png\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:751.07px;top:318.54px;width:123.35px;height:132.36px;--d:0.0s;--t:1.0s;\" data-a=\"fade\" data-k=\"14\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image9.png\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:878.79px;top:585.56px;width:44.13px;height:29.08px;--d:0.0s;--t:0.5s;\" data-a=\"fade\" data-k=\"3\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;white-space:nowrap;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.2;\"><span style=\"font-size:16.0px;font-weight:700;color:#ffffff;font-family:Calibri,'Carlito',sans-serif;\">277</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:976.94px;top:421.83px;width:35.88px;height:29.08px;--d:0.0s;--t:0.5s;\" data-a=\"fade\" data-k=\"5\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;white-space:nowrap;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.2;\"><span style=\"font-size:16.0px;font-weight:700;color:#ffffff;font-family:Calibri,'Carlito',sans-serif;\">44</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:887.42px;top:257.14px;width:27.63px;height:29.08px;--d:0.0s;--t:0.5s;\" data-a=\"fade\" data-k=\"7\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;white-space:nowrap;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.2;\"><span style=\"font-size:16.0px;font-weight:700;color:#ffffff;font-family:Calibri,'Carlito',sans-serif;\">3</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:695.06px;top:587.18px;width:74.76px;height:61.39px;--d:0.0s;--t:0.5s;\" data-a=\"fade\" data-k=\"11\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;white-space:nowrap;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.2;\"><span style=\"font-size:10.67px;font-weight:700;color:#ffffff;font-family:Calibri,'Carlito',sans-serif;\">-  ADÓ</span></p><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.2;\"><span style=\"font-size:10.67px;font-weight:700;color:#ffffff;font-family:Calibri,'Carlito',sans-serif;\">+ ADÓKEDV.</span></p><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.2;\"><span style=\"font-size:10.67px;font-weight:700;color:#ffffff;font-family:Calibri,'Carlito',sans-serif;\">+ ÁLL. TÁM.</span></p><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.2;\"><span style=\"font-size:10.67px;font-weight:700;color:#ffffff;font-family:Calibri,'Carlito',sans-serif;\">&#8203;</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:20.02px;top:623.27px;width:496.93px;height:61.39px;--d:0.0s;--t:0.5s;\" data-a=\"wjobb\" data-k=\"15\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;white-space:nowrap;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.2;\"><span style=\"font-size:42.67px;font-weight:700;color:#053366;font-family:Calibri,'Carlito',sans-serif;\">NINCS SAJÁT TERMÉKÜNK!</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:756.6px;top:49.45px;width:112.29px;height:61.39px;--d:0.0s;--t:0.5s;\" data-a=\"wjobb\" data-k=\"1\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;white-space:nowrap;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.2;\"><span style=\"font-size:42.67px;font-weight:700;color:#053366;font-family:Calibri,'Carlito',sans-serif;\">PÉNZ</span></p></div></div><div class=\"ab ce-sp\" style=\"left:23.7px;top:33.19px;width:67.56px;height:60.44px;\"><div class=\"ce-in\" style=\"background:#ffffff;border-radius:10.07px;\"></div></div></div>" },
    { t: 'html', j: "", h: "<div class=\"ce\" style=\"background:#ffffff\"><div class=\"ab ce-pic\" style=\"left:0.0px;top:0.0px;width:1280.0px;height:720.0px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image10.jpg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp\" style=\"left:62.4px;top:43.31px;width:663.36px;height:38.78px;\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">Az OVB, mint vállalat</span></p></div></div><div class=\"ab ce-pic fr\" style=\"left:278.45px;top:333.25px;width:84.17px;height:84.17px;--d:0.0s;--t:1.0s;\" data-a=\"fel\" data-k=\"4\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image11.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:73.79px;top:333.25px;width:84.17px;height:84.17px;--d:0.0s;--t:1.0s;\" data-a=\"fel\" data-k=\"3\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image12.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:72.71px;top:492.69px;width:84.17px;height:84.17px;--d:0.0s;--t:1.0s;\" data-a=\"fel\" data-k=\"5\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image13.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:278.45px;top:163.67px;width:84.05px;height:84.05px;--d:0.0s;--t:1.0s;\" data-a=\"fel\" data-k=\"2\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image14.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:74.17px;top:163.56px;width:84.17px;height:84.17px;--d:0.0s;--t:1.0s;\" data-a=\"fel\" data-k=\"1\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image15.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:62.37px;top:254.99px;width:201.6px;height:54.93px;--d:0.0s;--t:1.0s;\" data-a=\"fel\" data-k=\"1\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:18.67px;font-weight:400;color:#000000;font-family:'Poppins',sans-serif;\">⟦alapEv⟧-ben, ⟦alapHely⟧ </span><br><span style=\"font-size:18.67px;font-weight:400;color:#000000;font-family:'Poppins',sans-serif;\">alapították</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:278.3px;top:425.19px;width:297.34px;height:32.31px;--d:0.0s;--t:1.0s;\" data-a=\"fel\" data-k=\"4\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:18.67px;font-weight:400;color:#000000;font-family:'Poppins',sans-serif;\">⟦orszag⟧ európai országban</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:62.37px;top:425.84px;width:201.6px;height:54.93px;--d:0.0s;--t:1.0s;\" data-a=\"fel\" data-k=\"3\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:18.67px;font-weight:400;color:#000000;font-family:'Poppins',sans-serif;\">⟦ugyfel⟧ ügyféllel</span><br></p></div></div><div class=\"ab ce-sp fr\" style=\"left:56.07px;top:583.06px;width:297.34px;height:54.93px;--d:0.0s;--t:1.0s;\" data-a=\"fel\" data-k=\"5\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:18.67px;font-weight:400;color:#000000;font-family:'Poppins',sans-serif;\">Több, mint ⟦munkatars⟧</span><br><span style=\"font-size:18.67px;font-weight:400;color:#000000;font-family:'Poppins',sans-serif;\">munkatárssal rendelkezik</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:278.3px;top:254.99px;width:274.28px;height:54.93px;--d:0.0s;--t:1.0s;\" data-a=\"fel\" data-k=\"2\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:18.67px;font-weight:400;color:#000000;font-family:'Poppins',sans-serif;\">⟦huEv⟧ óta jelen van Magyarországon is</span></p></div></div><div class=\"ab ce-pic\" style=\"left:509.82px;top:106.4px;width:750.52px;height:563.98px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image16.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp\" style=\"left:386.98px;top:465.01px;width:313.42px;height:17.78px;--d:0.0s;--t:0.5s;\" data-a=\"fel\"><div class=\"ce-in\" style=\"transform:rotate(270.0deg);background:#00b7e5;\"></div></div></div>" },
    { t: 'html', j: "", h: "<div class=\"ce\" style=\"background:#fff\"><div class=\"ab ce-pic\" style=\"left:0.0px;top:0.0px;width:1280.0px;height:720.0px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image17.jpg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp\" style=\"left:62.4px;top:43.2px;width:663.36px;height:38.78px;\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">Az OVB története idővonalon</span></p></div></div><div class=\"ab ce-pic fr\" style=\"left:62.4px;top:-12.28px;width:1083.53px;height:766.31px;--d:0.0s;--t:1.2s;\" data-a=\"wle\" data-k=\"1\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image18.png\" alt=\"\" style=\"width:100%;height:100%;\"></div></div></div>" },
    { t: 'html', j: "", h: "<div class=\"ce\" style=\"background:#fff\"><div class=\"ab ce-pic\" style=\"left:0.3px;top:0.0px;width:1280.0px;height:720.0px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image17.jpg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp\" style=\"left:62.4px;top:43.08px;width:663.36px;height:38.78px;\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">Miért NEM kerül pénzbe a szolgáltatásunk?</span></p></div></div><div class=\"ab ce-sp\" style=\"left:454.62px;top:-107.98px;width:365.58px;height:1301.55px;\"><div class=\"ce-in\" style=\"transform:rotate(90.0deg);background:#c6c6c6;\"></div></div><div class=\"ab ce-pic\" style=\"left:552.79px;top:264.28px;width:174.42px;height:174.42px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image19.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp\" style=\"left:523.53px;top:224.61px;width:240.0px;height:240.0px;\"><div class=\"ce-in\" style=\"background:#ffffff;box-shadow:inset 0 0 0 1.33px #ffffff;border-radius:50%;\"></div></div><div class=\"ab ce-pic\" style=\"left:542.58px;top:242.9px;width:203.42px;height:203.42px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image20.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:226.97px;top:296.99px;width:126.01px;height:126.01px;--d:0.0s;--t:1.0s;\" data-a=\"bal\" data-k=\"3\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image21.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:75.71px;top:296.99px;width:126.01px;height:126.01px;--d:0.0s;--t:1.0s;\" data-a=\"bal\" data-k=\"4\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image22.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:378.23px;top:296.99px;width:126.01px;height:126.01px;--d:0.0s;--t:1.0s;\" data-a=\"bal\" data-k=\"2\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image23.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:411.04px;top:258.82px;width:90.42px;height:27.47px;--d:0.0s;--t:1.0s;\" data-a=\"bal\" data-k=\"2\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:14.67px;font-weight:500;color:#003366;font-family:'Poppins',sans-serif;\">BANK</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:200.39px;top:241.05px;width:175.9px;height:63.01px;--d:0.0s;--t:1.0s;\" data-a=\"bal\" data-k=\"3\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:center;line-height:1.1;\"><span style=\"font-size:14.67px;font-weight:500;color:#003366;font-family:'Poppins',sans-serif;\">BANKI </span><br><span style=\"font-size:14.67px;font-weight:500;color:#003366;font-family:'Poppins',sans-serif;\">ALKALMAZOTT</span><br></p></div></div><div class=\"ab ce-sp fr\" style=\"left:99.94px;top:258.82px;width:150.2px;height:27.47px;--d:0.0s;--t:1.0s;\" data-a=\"bal\" data-k=\"4\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:14.67px;font-weight:500;color:#003366;font-family:'Poppins',sans-serif;\">MEGOLDÁS</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:552.97px;top:157.63px;width:182.63px;height:61.39px;--d:0.0s;--t:0.5s;\" data-a=\"fade\" data-k=\"1\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;white-space:nowrap;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.2;\"><span style=\"font-size:42.67px;font-weight:400;color:#002060;font-family:Calibri,'Carlito',sans-serif;\">40 000 Ft</span></p></div></div></div>" },
    { t: 'html', j: "", h: "<div class=\"ce\" style=\"background:#fff\"><div class=\"ab ce-pic\" style=\"left:0.3px;top:0.0px;width:1280.0px;height:720.0px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image17.jpg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp\" style=\"left:454.62px;top:-107.98px;width:365.58px;height:1301.55px;\"><div class=\"ce-in\" style=\"transform:rotate(90.0deg);background:#c6c6c6;\"></div></div><div class=\"ab ce-pic\" style=\"left:552.79px;top:264.28px;width:174.42px;height:174.42px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image19.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp\" style=\"left:523.53px;top:224.61px;width:240.0px;height:240.0px;\"><div class=\"ce-in\" style=\"background:#ffffff;box-shadow:inset 0 0 0 1.33px #ffffff;border-radius:50%;\"></div></div><div class=\"ab ce-pic\" style=\"left:542.58px;top:242.9px;width:203.42px;height:203.42px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image20.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic\" style=\"left:378.23px;top:296.99px;width:126.01px;height:126.01px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image24.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:782.58px;top:296.99px;width:126.01px;height:126.01px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"1\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image13.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic\" style=\"left:226.97px;top:296.99px;width:126.01px;height:126.01px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image21.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:933.84px;top:296.99px;width:126.01px;height:126.01px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"2\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image25.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic\" style=\"left:75.71px;top:296.99px;width:126.01px;height:126.01px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image22.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:1085.1px;top:296.99px;width:126.01px;height:126.01px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"3\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image22.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp\" style=\"left:411.04px;top:258.82px;width:90.42px;height:27.47px;\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:14.67px;font-weight:500;color:#003366;font-family:'Poppins',sans-serif;\">BANK</span></p></div></div><div class=\"ab ce-sp\" style=\"left:200.39px;top:241.05px;width:175.9px;height:63.01px;\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:center;line-height:1.1;\"><span style=\"font-size:14.67px;font-weight:500;color:#003366;font-family:'Poppins',sans-serif;\">BANKI </span><br><span style=\"font-size:14.67px;font-weight:500;color:#003366;font-family:'Poppins',sans-serif;\">ALKALMAZOTT</span><br></p></div></div><div class=\"ab ce-sp fr\" style=\"left:1105.77px;top:258.82px;width:150.2px;height:27.47px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"3\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:14.67px;font-weight:500;color:#003366;font-family:'Poppins',sans-serif;\">MEGOLDÁS</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:820.21px;top:259.89px;width:150.2px;height:27.47px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"1\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:14.67px;font-weight:500;color:#003366;font-family:'Poppins',sans-serif;\">OVB</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:921.75px;top:241.05px;width:150.2px;height:45.24px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"2\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:center;line-height:1.1;\"><span style=\"font-size:14.67px;font-weight:500;color:#003366;font-family:'Poppins',sans-serif;\">OVB</span><br><span style=\"font-size:14.67px;font-weight:500;color:#003366;font-family:'Poppins',sans-serif;\">MUNKATÁRS</span></p></div></div><div class=\"ab ce-pic fr\" style=\"left:291.41px;top:439.48px;width:149.83px;height:57.34px;--d:0.0s;--t:0.5s;\" data-a=\"wjobb\" data-k=\"4\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image26.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:845.59px;top:439.48px;width:149.83px;height:57.5px;--d:0.0s;--t:0.5s;\" data-a=\"wle\" data-k=\"5\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image27.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:304.79px;top:517.49px;width:144.25px;height:27.47px;--d:0.0s;--t:0.5s;\" data-a=\"wjobb\" data-k=\"4\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:14.67px;font-weight:500;color:#003366;font-family:'Poppins',sans-serif;\">FIZETÉS/JUTALÉK</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:846.55px;top:517.1px;width:186.91px;height:27.47px;--d:0.0s;--t:1.0s;\" data-a=\"fade\" data-k=\"5\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:14.67px;font-weight:500;color:#003366;font-family:'Poppins',sans-serif;\">FIZETÉS/JUTALÉK</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:78.69px;top:568.03px;width:144.25px;height:29.08px;--d:1.0s;--t:1.0s;\" data-a=\"fade\" data-k=\"6\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:16.0px;font-weight:600;color:#003366;font-family:'Poppins',sans-serif;\">SAJÁT TERMÉK</span></p></div></div><div class=\"ab ce-pic fr\" style=\"left:1059.85px;top:553.1px;width:186.39px;height:49.32px;--d:0.0s;--t:1.0s;\" data-a=\"wbal\" data-k=\"7\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image28.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:1059.85px;top:566.4px;width:186.39px;height:29.08px;--d:1.0s;--t:1.0s;\" data-a=\"fade\" data-k=\"7\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:16.0px;font-weight:600;color:#003366;font-family:'Poppins',sans-serif;\">100%-OS MEGOLDÁS</span></p></div></div><div class=\"ab ce-pic fr\" style=\"left:119.08px;top:441.85px;width:40.05px;height:96.47px;--d:0.0s;--t:1.0s;\" data-a=\"wfel\" data-k=\"6\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image29.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:1131.82px;top:441.85px;width:40.05px;height:96.47px;--d:0.0s;--t:1.0s;\" data-a=\"wfel\" data-k=\"7\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image29.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic\" style=\"left:543.07px;top:242.9px;width:203.42px;height:203.42px;--d:0.0s;--t:0.5s;\" data-a=\"wle\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image30.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp\" style=\"left:99.94px;top:258.82px;width:150.2px;height:27.47px;\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:14.67px;font-weight:500;color:#003366;font-family:'Poppins',sans-serif;\">MEGOLDÁS</span></p></div></div><div class=\"ab ce-sp\" style=\"left:552.97px;top:157.63px;width:182.63px;height:61.39px;\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;white-space:nowrap;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.2;\"><span style=\"font-size:42.67px;font-weight:400;color:#002060;font-family:Calibri,'Carlito',sans-serif;\">40 000 Ft</span></p></div></div><div class=\"ab ce-sp\" style=\"left:62.4px;top:43.08px;width:663.36px;height:38.78px;\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">Miért NEM kerül pénzbe a szolgáltatásunk?</span></p></div></div></div>" },
    { t: 'html', j: "", h: "<div class=\"ce\" style=\"background:#fff\"><div class=\"ab ce-pic\" style=\"left:0.0px;top:0.0px;width:1280.0px;height:720.0px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image31.jpg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp\" style=\"left:62.4px;top:43.08px;width:663.36px;height:38.78px;\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">Pénzügyi célok</span></p></div></div><div class=\"ab ce-pic\" style=\"left:465.77px;top:191.18px;width:337.5px;height:337.63px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image32.png\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:485.31px;top:238.87px;width:164.68px;height:149.19px;--d:0.0s;--t:0.5s;\" data-a=\"fel\" data-k=\"3\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image33.png\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:634.52px;top:423.99px;width:164.68px;height:149.19px;--d:0.0s;--t:0.5s;\" data-a=\"fel\" data-k=\"4\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image33.png\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:629.23px;top:217.87px;width:164.68px;height:149.19px;--d:0.0s;--t:0.5s;\" data-a=\"fel\" data-k=\"5\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image33.png\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:-3.28px;top:623.45px;width:1297.14px;height:19.05px;--d:0.5s;--t:1.0s;\" data-a=\"bal\" data-k=\"2\"><div class=\"ce-in\" style=\"background:#00b8e6;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:418.75px;top:642.5px;width:442.5px;height:61.39px;--d:0.0s;--t:0.5s;\" data-a=\"fade\" data-k=\"2\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;white-space:nowrap;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.2;\"><span style=\"font-size:42.67px;font-weight:400;color:#002060;font-family:Calibri,'Carlito',sans-serif;\">PÉNZÜGYI ALAPHELYZET</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:563.38px;top:67.21px;width:131.7px;height:61.39px;--d:0.0s;--t:0.5s;\" data-a=\"fade\" data-k=\"1\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;white-space:nowrap;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.2;\"><span style=\"font-size:42.67px;font-weight:400;color:#002060;font-family:Calibri,'Carlito',sans-serif;\">CÉLOK</span></p></div></div></div>" },
    { t: 'html', j: "Az 1. rész vége. Tovább lépve megnyílik az ügyfél elemzőfüzete – kitöltés után innen, az ABS-diától folytatjuk.", h: "<div class=\"ce\" style=\"background:#fff\"><div class=\"ab ce-pic\" style=\"left:0.0px;top:0.0px;width:1280.0px;height:720.0px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image34.jpg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:407.48px;top:164.33px;width:173.0px;height:473.89px;--d:0.0s;--t:1.0s;\" data-a=\"fel\" data-k=\"1\"><div class=\"ce-in\" style=\"background:#00b8e6;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:701.15px;top:169.75px;width:171.36px;height:468.46px;--d:0.0s;--t:1.0s;\" data-a=\"fel\" data-k=\"5\"><div class=\"ce-in\" style=\"background:#003366;box-shadow:inset 0 0 0 1.33px #223962;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:417.91px;top:323.03px;width:152.14px;height:35.54px;--d:0.5s;--t:0.5s;\" data-a=\"fade\" data-k=\"2\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:center;line-height:1.1;\"><span style=\"font-size:21.33px;font-weight:500;color:#ffffff;font-family:'Poppins',sans-serif;\">Diagnózis</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:415.27px;top:441.07px;width:152.14px;height:35.54px;--d:0.5s;--t:0.5s;\" data-a=\"fade\" data-k=\"3\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:center;line-height:1.1;\"><span style=\"font-size:21.33px;font-weight:500;color:#ffffff;font-family:'Poppins',sans-serif;\">Recept</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:417.91px;top:551.81px;width:152.14px;height:35.54px;--d:0.5s;--t:0.5s;\" data-a=\"fade\" data-k=\"4\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:center;line-height:1.1;\"><span style=\"font-size:21.33px;font-weight:500;color:#ffffff;font-family:'Poppins',sans-serif;\">Gyógyulás</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:417.91px;top:217.51px;width:152.14px;height:35.54px;--d:1.0s;--t:0.5s;\" data-a=\"fade\" data-k=\"1\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:center;line-height:1.1;\"><span style=\"font-size:21.33px;font-weight:500;color:#ffffff;font-family:'Poppins',sans-serif;\">Vizsgálat</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:709.45px;top:322.87px;width:154.78px;height:35.54px;--d:0.0s;--t:0.5s;\" data-a=\"fade\" data-k=\"9\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:center;line-height:1.1;\"><span style=\"font-size:21.33px;font-weight:500;color:#ffffff;font-family:'Poppins',sans-serif;\">Kiértékelés</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:709.45px;top:441.07px;width:152.14px;height:35.54px;--d:0.0s;--t:0.5s;\" data-a=\"fade\" data-k=\"7\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:center;line-height:1.1;\"><span style=\"font-size:21.33px;font-weight:500;color:#ffffff;font-family:'Poppins',sans-serif;\">Tervezet</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:712.09px;top:551.53px;width:152.14px;height:61.39px;--d:1.0s;--t:0.5s;\" data-a=\"fade\" data-k=\"5\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:center;line-height:1.1;\"><span style=\"font-size:21.33px;font-weight:500;color:#ffffff;font-family:'Poppins',sans-serif;\">Célok elérése</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:710.77px;top:217.51px;width:152.14px;height:35.54px;--d:0.0s;--t:0.5s;\" data-a=\"fade\" data-k=\"11\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:center;line-height:1.1;\"><span style=\"font-size:21.33px;font-weight:500;color:#ffffff;font-family:'Poppins',sans-serif;\">Elemzés</span></p></div></div><div class=\"ab ce-pic fr\" style=\"left:463.34px;top:258.43px;width:60.92px;height:60.92px;--d:0.0s;--t:0.5s;\" data-a=\"split\" data-k=\"2\"><div class=\"ce-in\" style=\"transform:rotate(90.0deg);overflow:hidden;\"><img src=\"prezi/ceg/image35.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:463.85px;top:370.98px;width:60.92px;height:60.92px;--d:0.0s;--t:0.5s;\" data-a=\"split\" data-k=\"3\"><div class=\"ce-in\" style=\"transform:rotate(90.0deg);overflow:hidden;\"><img src=\"prezi/ceg/image35.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:463.34px;top:483.53px;width:60.92px;height:60.92px;--d:0.0s;--t:0.5s;\" data-a=\"split\" data-k=\"4\"><div class=\"ce-in\" style=\"transform:rotate(90.0deg);overflow:hidden;\"><img src=\"prezi/ceg/image35.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:756.37px;top:258.43px;width:60.92px;height:60.92px;--d:0.0s;--t:0.5s;\" data-a=\"split\" data-k=\"10\"><div class=\"ce-in\" style=\"transform:rotate(270.0deg);overflow:hidden;\"><img src=\"prezi/ceg/image35.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:755.05px;top:370.81px;width:60.92px;height:60.92px;--d:0.0s;--t:0.5s;\" data-a=\"split\" data-k=\"8\"><div class=\"ce-in\" style=\"transform:rotate(270.0deg);overflow:hidden;\"><img src=\"prezi/ceg/image35.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:755.05px;top:483.53px;width:60.92px;height:60.92px;--d:0.0s;--t:0.5s;\" data-a=\"split\" data-k=\"6\"><div class=\"ce-in\" style=\"transform:rotate(270.0deg);overflow:hidden;\"><img src=\"prezi/ceg/image35.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp\" style=\"left:23.7px;top:33.19px;width:67.56px;height:60.44px;\"><div class=\"ce-in\" style=\"background:#ffffff;border-radius:10.07px;\"></div></div></div>" },
    { t: 'html', j: "", h: "<div class=\"ce\" style=\"background:#fff\"><div class=\"ab ce-pic\" style=\"left:0.0px;top:0.0px;width:1280.0px;height:720.0px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image17.jpg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:0.0px;top:535.49px;width:1280.0px;height:187.27px;--d:0.0s;--t:1.0s;\" data-a=\"fel\" data-k=\"1\"><div class=\"ce-in\" style=\"background:#00b8e6;\"></div></div><div class=\"ab ce-sp\" style=\"left:62.4px;top:43.08px;width:663.36px;height:38.78px;\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">ABS rendszerben dolgozunk</span></p></div></div><div class=\"ab ce-pic fr\" style=\"left:277.07px;top:124.93px;width:436.71px;height:472.89px;--d:0.0s;--t:1.0s;\" data-a=\"fade\" data-k=\"1\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image37.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic\" style=\"left:348.38px;top:246.15px;width:294.07px;height:230.46px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image38.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:730.16px;top:332.65px;width:462.84px;height:42.01px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"2\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:26.67px;font-weight:500;color:#000000;font-family:'Poppins',sans-serif;\">A pénzügyi biztonság jegyében</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:694.03px;top:383.67px;width:462.84px;height:18.21px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"2\"><div class=\"ce-in\" style=\"background:#00b8e6;\"></div></div></div>" },
    { t: 'html', j: "", h: "<div class=\"ce\" style=\"background:#fff\"><div class=\"ab ce-pic\" style=\"left:0.0px;top:0.0px;width:1280.0px;height:720.0px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image39.jpg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp\" style=\"left:62.4px;top:43.08px;width:663.36px;height:38.78px;\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">ABS rendszerben dolgozunk</span></p></div></div><div class=\"ab ce-sp\" style=\"left:754.49px;top:176.15px;width:525.51px;height:412.18px;\"><div class=\"ce-in\" style=\"background:#c6c6c6;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:824.37px;top:190.61px;width:402.5px;height:38.78px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"1\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">A, mint analízis</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:824.37px;top:341.67px;width:455.63px;height:67.86px;--d:0.0s;--t:1.0s;\" data-a=\"fade\" data-k=\"2\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:400;color:#000000;font-family:'Poppins',sans-serif;\">Az elkészült elemzést</span></p><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:400;color:#000000;font-family:'Poppins',sans-serif;\">több pénzügyi szakértő fogja kiértékelni.</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:725.76px;top:199.13px;width:98.61px;height:18.78px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"1\"><div class=\"ce-in\" style=\"background:#00b8e6;\"></div></div></div>" },
    { t: 'html', j: "", h: "<div class=\"ce\" style=\"background:#fff\"><div class=\"ab ce-pic\" style=\"left:0.0px;top:0.0px;width:1280.0px;height:720.0px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image40.jpg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp\" style=\"left:62.4px;top:43.08px;width:663.36px;height:38.78px;\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">ABS rendszerben dolgozunk</span></p></div></div><div class=\"ab ce-sp\" style=\"left:754.49px;top:176.15px;width:525.51px;height:412.18px;\"><div class=\"ce-in\" style=\"background:#c6c6c6;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:824.37px;top:189.77px;width:402.5px;height:38.78px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"1\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">B, mint bevizsgálás</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:725.76px;top:199.77px;width:98.61px;height:18.78px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"1\"><div class=\"ce-in\" style=\"background:#00b8e6;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:787.95px;top:379.61px;width:192.38px;height:38.78px;--d:0.0s;--t:0.5s;\" data-a=\"jobb\" data-k=\"3\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">Tanácsadás</span></p></div></div><div class=\"ab ce-ln fr\" style=\"left:872.18px;top:239.14px;width:1px;height:120.86px;--d:0.0s;--t:0.5s;\" data-a=\"jobb\" data-k=\"2\"><svg class=\"ce-g\" style=\"overflow:visible\" viewBox=\"0 0 1 120.85700787401575\"><defs><marker id=\"m11\" viewBox=\"0 0 10 10\" refX=\"0\" refY=\"5\" markerWidth=\"3\" markerHeight=\"3\" orient=\"auto-start-reverse\"><path d=\"M0 0L10 5L0 10z\" fill=\"#00b8e6\"/></marker></defs><line x1=\"0\" y1=\"0\" x2=\"0.0\" y2=\"80.87\" stroke=\"#00b8e6\" stroke-width=\"13.33\" marker-end=\"url(#m11)\"/></svg></div><div class=\"ab ce-sp fr\" style=\"left:862.07px;top:249.24px;width:402.5px;height:96.94px;--d:0.0s;--t:0.5s;\" data-a=\"jobb\" data-k=\"4\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:center;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:400;color:#000000;font-family:'Poppins',sans-serif;\">3-5 év</span></p><p style=\"margin:0.0px 0 0.0px;text-align:center;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:400;color:#000000;font-family:'Poppins',sans-serif;\"> </span><span style=\"font-size:24.0px;font-weight:400;color:#000000;font-family:'Poppins',sans-serif;\">p</span><span style=\"font-size:24.0px;font-weight:400;color:#000000;font-family:'Poppins',sans-serif;\">énzügyi</span><span style=\"font-size:24.0px;font-weight:400;color:#000000;font-family:'Poppins',sans-serif;\"> </span><span style=\"font-size:24.0px;font-weight:400;color:#000000;font-family:'Poppins',sans-serif;\">előny</span></p><p style=\"margin:0.0px 0 0.0px;text-align:center;line-height:1.2;\"><span style=\"font-size:24.0px;font-weight:400;color:#000000;font-family:'Poppins',sans-serif;\">&#8203;</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:855.49px;top:422.06px;width:134.78px;height:87.24px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"5\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:64.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">?</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:1009.06px;top:375.26px;width:255.51px;height:38.78px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"6\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">Pénzügyi döntés</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:1026.46px;top:450.69px;width:73.71px;height:38.78px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"7\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">Igen</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:1127.92px;top:450.69px;width:109.29px;height:38.78px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"8\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">Nem</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:1130.25px;top:482.72px;width:73.71px;height:96.94px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"9\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">-...</span></p><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">-...</span></p><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">-...</span></p></div></div><div class=\"ab ce-pic fr\" style=\"left:1031.18px;top:497.31px;width:96.0px;height:72.14px;--d:0.0s;--t:0.5s;\" data-a=\"wjobb\" data-k=\"10\"><div class=\"ce-in\" style=\"transform:rotate(245.52455deg);overflow:hidden;\"><img src=\"prezi/ceg/image41.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-pic fr\" style=\"left:845.03px;top:523.61px;width:108.47px;height:34.57px;--d:0.0s;--t:0.5s;\" data-a=\"wjobb\" data-k=\"11\"><div class=\"ce-in\" style=\"transform:rotate(342.6256666666667deg);overflow:hidden;\"><img src=\"prezi/ceg/image28.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:827.0px;top:525.81px;width:135.53px;height:38.78px;--d:0.0s;--t:0.5s;\" data-a=\"wjobb\" data-k=\"11\"><div class=\"ce-in\" style=\"transform:rotate(342.6256666666667deg);\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:center;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">Aláírás</span></p></div></div></div></div>" },
    { t: 'html', j: "", h: "<div class=\"ce\" style=\"background:#fff\"><div class=\"ab ce-pic\" style=\"left:0.0px;top:0.0px;width:1280.0px;height:720.0px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image43.jpg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp\" style=\"left:62.4px;top:43.08px;width:663.36px;height:38.78px;\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">ABS rendszerben dolgozunk</span></p></div></div><div class=\"ab ce-sp\" style=\"left:754.49px;top:176.15px;width:525.51px;height:412.18px;\"><div class=\"ce-in\" style=\"background:#c6c6c6;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:824.37px;top:190.61px;width:402.5px;height:38.78px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"1\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:600;color:#000000;font-family:'Poppins',sans-serif;\">S, mint szervízszolgáltatás</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:824.37px;top:341.67px;width:402.5px;height:126.02px;--d:0.0s;--t:1.0s;\" data-a=\"fade\" data-k=\"2\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:400;color:#000000;font-family:'Poppins',sans-serif;\">Kölcsönös információcsere annak érdekében, hogy pénzügyei mindig a jó irányba haladjanak.</span><span style=\"font-size:24.0px;font-weight:400;color:#000000;font-family:'Poppins',sans-serif;\"> </span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:725.76px;top:199.13px;width:98.61px;height:18.78px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"1\"><div class=\"ce-in\" style=\"background:#00b8e6;\"></div></div></div>" },
    { t: 'html', j: "", h: "<div class=\"ce\" style=\"background:#fff\"><div class=\"ab ce-pic\" style=\"left:0.0px;top:0.0px;width:1280.0px;height:720.0px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image44.jpg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp\" style=\"left:23.7px;top:33.19px;width:67.56px;height:60.44px;\"><div class=\"ce-in\" style=\"background:#ffffff;border-radius:10.07px;\"></div></div></div>" },
    { t: 'html', j: "", h: "<div class=\"ce\" style=\"background:#fff\"><div class=\"ab ce-pic\" style=\"left:0.0px;top:0.0px;width:1280.0px;height:720.0px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image45.jpg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:0.0px;top:409.41px;width:1280.0px;height:101.55px;--d:0.0s;--t:1.0s;\" data-a=\"jobb\" data-k=\"1\"><div class=\"ce-in\" style=\"background:#00b8e6;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:0.0px;top:510.8px;width:1280.0px;height:209.2px;--d:0.0s;--t:1.0s;\" data-a=\"fel\" data-k=\"2\"><div class=\"ce-in\" style=\"background:#003366;\"></div></div><div class=\"ab ce-grp fr\" style=\"left:430.94px;top:564.61px;width:409.88px;height:160.87px;--d:0.0s;--t:1.0s;\" data-a=\"fade\" data-k=\"2\"><div class=\"ce-grp\" style=\"left:-430.9363779527559px;top:-564.6077690288714px\"><div class=\"ab ce-sp\" style=\"left:605.99px;top:564.61px;width:59.64px;height:59.77px;\"><svg class=\"ce-g\" viewBox=\"0 0 59.64 59.77\" preserveAspectRatio=\"none\"><path d=\"M29.82 59.77 C46.32 59.77 59.64 46.42 59.64 29.89 C59.64 13.35 46.32 0.00 29.82 0.00 C13.52 0.00 0.00 13.35 0.00 29.89 C0.00 46.42 13.52 59.77 29.82 59.77 Z M29.82 8.37 C41.75 8.37 51.29 18.13 51.29 29.89 C51.29 41.84 41.75 51.41 29.82 51.41 C18.09 51.41 8.35 41.84 8.35 29.89 C8.35 18.13 18.09 8.37 29.82 8.37 Z\" fill=\"#ffffff\" stroke=\"none\"/></svg></div><div class=\"ab ce-sp\" style=\"left:601.17px;top:663.64px;width:8.54px;height:62.12px;\"><svg class=\"ce-g\" viewBox=\"0 0 8.54 62.12\" preserveAspectRatio=\"none\"><path d=\"M4.17 0.00 C1.99 0.00 0.00 2.00 0.00 4.19 C0.00 57.92 0.00 57.92 0.00 57.92 C0.00 60.32 1.99 62.12 4.17 62.12 C6.55 62.12 8.54 60.32 8.54 57.92 C8.54 4.19 8.54 4.19 8.54 4.19 C8.54 2.00 6.55 0.00 4.17 0.00 Z\" fill=\"#ffffff\" stroke=\"none\"/></svg></div><div class=\"ab ce-sp\" style=\"left:662.05px;top:663.64px;width:8.26px;height:62.12px;\"><svg class=\"ce-g\" viewBox=\"0 0 8.26 62.12\" preserveAspectRatio=\"none\"><path d=\"M4.13 0.00 C1.77 0.00 0.00 2.00 0.00 4.19 C0.00 57.92 0.00 57.92 0.00 57.92 C0.00 60.32 1.77 62.12 4.13 62.12 C6.49 62.12 8.26 60.32 8.26 57.92 C8.26 4.19 8.26 4.19 8.26 4.19 C8.26 2.00 6.49 0.00 4.13 0.00 Z\" fill=\"#ffffff\" stroke=\"none\"/></svg></div><div class=\"ab ce-sp\" style=\"left:532.17px;top:573.84px;width:59.64px;height:59.77px;\"><svg class=\"ce-g\" viewBox=\"0 0 59.64 59.77\" preserveAspectRatio=\"none\"><path d=\"M29.82 59.77 C46.12 59.77 59.64 46.42 59.64 29.89 C59.64 13.35 46.12 0.00 29.82 0.00 C13.32 0.00 0.00 13.35 0.00 29.89 C0.00 46.42 13.32 59.77 29.82 59.77 Z M29.82 8.37 C41.55 8.37 51.09 18.13 51.09 29.89 C51.09 41.64 41.55 51.41 29.82 51.41 C17.89 51.41 8.35 41.64 8.35 29.89 C8.35 18.13 17.89 8.37 29.82 8.37 Z\" fill=\"#ffffff\" stroke=\"none\"/></svg></div><div class=\"ab ce-sp\" style=\"left:527.21px;top:672.86px;width:8.54px;height:52.89px;\"><svg class=\"ce-g\" viewBox=\"0 0 8.54 52.89\" preserveAspectRatio=\"none\"><path d=\"M4.37 0.00 C4.37 0.00 4.37 0.00 4.37 0.00 C1.99 0.00 0.20 1.80 0.20 4.19 C0.00 48.50 0.00 48.50 0.00 48.50 C0.00 50.89 1.79 52.89 4.17 52.89 C4.17 52.89 4.17 52.89 4.17 52.89 C6.55 52.89 8.34 50.89 8.34 48.70 C8.54 4.19 8.54 4.19 8.54 4.19 C8.54 2.00 6.75 0.00 4.37 0.00 Z\" fill=\"#ffffff\" stroke=\"none\"/></svg></div><div class=\"ab ce-sp\" style=\"left:458.21px;top:582.93px;width:59.64px;height:59.77px;\"><svg class=\"ce-g\" viewBox=\"0 0 59.64 59.77\" preserveAspectRatio=\"none\"><path d=\"M29.82 59.77 C46.32 59.77 59.64 46.42 59.64 29.89 C59.64 13.35 46.32 0.00 29.82 0.00 C13.32 0.00 0.00 13.35 0.00 29.89 C0.00 46.42 13.32 59.77 29.82 59.77 Z M29.82 8.37 C41.55 8.37 51.29 17.93 51.29 29.89 C51.29 41.64 41.55 51.41 29.82 51.41 C18.09 51.41 8.35 41.64 8.35 29.89 C8.35 17.93 18.09 8.37 29.82 8.37 Z\" fill=\"#ffffff\" stroke=\"none\"/></svg></div><div class=\"ab ce-sp\" style=\"left:453.25px;top:682.09px;width:8.54px;height:43.66px;\"><svg class=\"ce-g\" viewBox=\"0 0 8.54 43.66\" preserveAspectRatio=\"none\"><path d=\"M4.37 0.00 C4.37 0.00 4.37 0.00 4.37 0.00 C2.18 0.00 0.20 1.79 0.20 4.19 C0.00 39.27 0.00 39.27 0.00 39.27 C0.00 41.67 1.99 43.46 4.17 43.66 C4.17 43.66 4.17 43.66 4.17 43.66 C6.55 43.66 8.34 41.67 8.34 39.47 C8.54 4.19 8.54 4.19 8.54 4.19 C8.54 1.79 6.75 0.00 4.37 0.00 Z\" fill=\"#ffffff\" stroke=\"none\"/></svg></div><div class=\"ab ce-sp\" style=\"left:679.95px;top:573.84px;width:59.64px;height:59.77px;\"><svg class=\"ce-g\" viewBox=\"0 0 59.64 59.77\" preserveAspectRatio=\"none\"><path d=\"M29.82 59.77 C46.32 59.77 59.64 46.42 59.64 29.89 C59.64 13.35 46.32 0.00 29.82 0.00 C13.32 0.00 0.00 13.35 0.00 29.89 C0.00 46.42 13.32 59.77 29.82 59.77 Z M29.82 8.37 C41.55 8.37 51.29 18.13 51.29 29.89 C51.29 41.64 41.55 51.41 29.82 51.41 C17.89 51.41 8.35 41.64 8.35 29.89 C8.35 18.13 17.89 8.37 29.82 8.37 Z\" fill=\"#ffffff\" stroke=\"none\"/></svg></div><div class=\"ab ce-sp\" style=\"left:735.87px;top:672.86px;width:8.68px;height:52.89px;\"><svg class=\"ce-g\" viewBox=\"0 0 8.68 52.89\" preserveAspectRatio=\"none\"><path d=\"M4.34 0.00 C1.97 0.00 0.00 2.00 0.20 4.19 C0.20 48.70 0.20 48.70 0.20 48.70 C0.39 50.89 2.17 52.89 4.54 52.89 C4.54 52.89 4.54 52.89 4.54 52.89 C6.70 52.89 8.68 50.89 8.68 48.50 C8.48 4.19 8.48 4.19 8.48 4.19 C8.48 1.80 6.51 0.00 4.34 0.00 Z\" fill=\"#ffffff\" stroke=\"none\"/></svg></div><div class=\"ab ce-sp\" style=\"left:753.91px;top:582.93px;width:59.5px;height:59.77px;\"><svg class=\"ce-g\" viewBox=\"0 0 59.5 59.77\" preserveAspectRatio=\"none\"><path d=\"M29.65 59.77 C46.17 59.77 59.50 46.42 59.50 29.89 C59.50 13.35 46.17 0.00 29.65 0.00 C13.33 0.00 0.00 13.35 0.00 29.89 C0.00 46.42 13.33 59.77 29.65 59.77 Z M29.65 8.37 C41.59 8.37 51.14 17.93 51.14 29.89 C51.14 41.64 41.59 51.41 29.65 51.41 C17.91 51.41 8.36 41.64 8.36 29.89 C8.36 17.93 17.91 8.37 29.65 8.37 Z\" fill=\"#ffffff\" stroke=\"none\"/></svg></div><div class=\"ab ce-sp\" style=\"left:431.07px;top:630.03px;width:409.47px;height:95.72px;\"><svg class=\"ce-g\" viewBox=\"0 0 409.47 95.72\" preserveAspectRatio=\"none\"><path d=\"M373.47 18.35 C331.51 18.35 331.51 18.35 331.51 18.35 C328.93 18.35 326.54 18.55 324.35 18.94 C317.79 12.96 309.24 9.17 299.69 9.17 C257.53 9.17 257.53 9.17 257.53 9.17 C255.15 9.17 252.76 9.37 250.37 9.77 C244.01 3.79 235.26 0.00 225.72 0.00 C183.56 0.00 183.56 0.00 183.56 0.00 C174.01 0.00 165.46 3.79 159.09 9.77 C156.71 9.37 154.32 9.17 151.74 9.17 C109.78 9.17 109.78 9.17 109.78 9.17 C100.23 9.17 91.48 12.96 85.12 18.94 C82.73 18.55 80.34 18.35 77.96 18.35 C35.80 18.35 35.80 18.35 35.80 18.35 C16.11 18.35 0.00 34.30 0.00 54.24 C0.20 91.53 0.20 91.53 0.20 91.53 C0.20 93.73 2.19 95.72 4.38 95.72 C4.38 95.72 4.38 95.72 4.38 95.72 C6.76 95.52 8.55 93.73 8.55 91.33 C8.35 54.24 8.35 54.24 8.35 54.24 C8.35 39.09 20.68 26.72 35.80 26.72 C77.96 26.72 77.96 26.72 77.96 26.72 C78.35 26.72 78.55 26.72 78.95 26.72 C75.77 32.11 73.98 38.29 73.98 45.07 C74.18 91.53 74.18 91.53 74.18 91.53 C74.18 93.73 75.97 95.72 78.35 95.72 C78.35 95.72 78.35 95.72 78.35 95.72 C80.74 95.52 82.53 93.73 82.53 91.33 C82.33 45.07 82.33 45.07 82.33 45.07 C82.33 29.91 94.66 17.55 109.78 17.55 C151.74 17.55 151.74 17.55 151.74 17.55 C152.13 17.55 152.53 17.55 152.93 17.55 C149.55 22.93 147.76 29.31 147.76 35.90 C147.76 91.53 147.76 91.53 147.76 91.53 C147.76 93.93 149.75 95.72 151.94 95.72 C154.32 95.72 156.11 93.93 156.11 91.53 C156.11 35.90 156.11 35.90 156.11 35.90 C156.11 20.74 168.44 8.38 183.56 8.38 C225.72 8.38 225.72 8.38 225.72 8.38 C240.83 8.38 253.16 20.74 253.16 35.90 C253.16 91.53 253.16 91.53 253.16 91.53 C253.16 93.93 255.15 95.72 257.34 95.72 C259.72 95.72 261.51 93.93 261.51 91.53 C261.51 35.90 261.51 35.90 261.51 35.90 C261.51 29.31 259.72 22.93 256.54 17.55 C256.94 17.55 257.14 17.55 257.53 17.55 C299.69 17.55 299.69 17.55 299.69 17.55 C314.81 17.55 327.14 29.91 327.14 45.07 C326.94 91.33 326.94 91.33 326.94 91.33 C326.94 93.73 328.73 95.52 331.12 95.72 C331.12 95.72 331.12 95.72 331.12 95.72 C333.30 95.72 335.29 93.73 335.29 91.53 C335.49 45.07 335.49 45.07 335.49 45.07 C335.49 38.29 333.70 32.11 330.52 26.72 C330.72 26.72 331.12 26.72 331.51 26.72 C373.47 26.72 373.47 26.72 373.47 26.72 C388.59 26.72 400.92 39.09 400.92 54.24 C400.72 91.33 400.72 91.33 400.72 91.33 C400.72 93.73 402.71 95.52 404.90 95.72 C404.90 95.72 404.90 95.72 404.90 95.72 C407.28 95.72 409.07 93.73 409.07 91.53 C409.47 54.24 409.47 54.24 409.47 54.24 C409.47 34.30 393.36 18.35 373.47 18.35 Z\" fill=\"#ffffff\" stroke=\"none\"/></svg></div><div class=\"ab ce-sp\" style=\"left:809.83px;top:682.09px;width:8.54px;height:43.66px;\"><svg class=\"ce-g\" viewBox=\"0 0 8.54 43.66\" preserveAspectRatio=\"none\"><path d=\"M4.17 0.00 C4.17 0.00 4.17 0.00 4.17 0.00 C1.79 0.00 0.00 1.79 0.00 4.19 C0.20 39.47 0.20 39.47 0.20 39.47 C0.20 41.67 2.18 43.66 4.37 43.66 C4.37 43.66 4.37 43.66 4.37 43.66 C6.75 43.46 8.54 41.67 8.54 39.27 C8.34 4.19 8.34 4.19 8.34 4.19 C8.34 1.79 6.55 0.00 4.17 0.00 Z\" fill=\"#ffffff\" stroke=\"none\"/></svg></div></div></div><div class=\"ab ce-sp fr\" style=\"left:382.59px;top:114.52px;width:514.82px;height:294.89px;--d:0.0s;--t:1.0s;\" data-a=\"fade\" data-k=\"3\"><div class=\"ce-in\" style=\"background:rgba(89,89,89,0.8);\"></div></div><div class=\"ab ce-pic fr\" style=\"left:511.57px;top:138.44px;width:248.47px;height:248.47px;--d:0.0s;--t:1.0s;\" data-a=\"fade\" data-k=\"3\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image46.svg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:448.47px;top:433.34px;width:383.06px;height:61.39px;--d:0.0s;--t:1.0s;\" data-a=\"fade\" data-k=\"1\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:center;line-height:1.1;\"><span style=\"font-size:42.67px;font-weight:600;color:#ffffff;font-family:'Poppins',sans-serif;\">200 000 Ft</span></p></div></div><div class=\"ab ce-sp\" style=\"left:23.7px;top:33.19px;width:67.56px;height:60.44px;\"><div class=\"ce-in\" style=\"background:#ffffff;border-radius:10.07px;\"></div></div></div>" },
    { t: 'html', j: "A bemutató vége. Tovább lépve az ügyfél értékeli a találkozót, utána jön az ajánláskérés.", h: "<div class=\"ce\" style=\"background:#fff\"><div class=\"ab ce-pic\" style=\"left:0.0px;top:0.0px;width:1280.0px;height:720.0px;\"><div class=\"ce-in\" style=\"overflow:hidden;\"><img src=\"prezi/ceg/image48.jpg\" alt=\"\" style=\"width:100%;height:100%;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:71.34px;top:182.53px;width:688.15px;height:313.42px;--d:0.0s;--t:1.0s;\" data-a=\"bal\" data-k=\"1\"><div class=\"ce-in\" style=\"background:#c6c6c6;\"></div></div><div class=\"ab ce-sp fr\" style=\"left:155.23px;top:307.08px;width:663.36px;height:67.86px;--d:1.0s;--t:1.0s;\" data-a=\"fade\" data-k=\"1\"><div class=\"ce-tx\" style=\"padding:4.8px 9.6px 4.8px 9.6px;justify-content:flex-start;\"><p style=\"margin:0.0px 0 0.0px;text-align:left;line-height:1.1;\"><span style=\"font-size:24.0px;font-weight:500;color:#000000;font-family:'Poppins',sans-serif;\">Az igazán sikeres orvosok és ügyvédek </span><br><span style=\"font-size:24.0px;font-weight:500;color:#000000;font-family:'Poppins',sans-serif;\">ajánlás alapján dolgoznak, akárcsak mi.</span></p></div></div><div class=\"ab ce-sp fr\" style=\"left:412.34px;top:487.07px;width:313.42px;height:17.78px;--d:2.0s;--t:1.0s;\" data-a=\"bal\" data-k=\"1\"><div class=\"ce-in\" style=\"background:#00b7e5;\"></div></div><div class=\"ab ce-sp\" style=\"left:23.7px;top:33.19px;width:67.56px;height:60.44px;\"><div class=\"ce-in\" style=\"background:#ffffff;border-radius:10.07px;\"></div></div></div>" }
];
const CEG_ABS = 8;   // a 2. rész (ABS) első diája
// Bedolgozás 2026 (BD Judik Igazgatóság) – a Keynote-anyag diái képként (prezi/bedolgozas/bNN.jpg, 16:9).
// Fejezetek: 1 borító · 2–14 Felvételi · 15–21 Starter PG (újraépítve, lásd SPC_DIAK) · 22–25 Relikvia (REL_DIAK) · 26–27 PG 1 · 28–36 PG 2 (PG2_DIAK) · 37–42 PG 3 (PG3_DIAK) · 43–46 PG 4.
// A bedolgozás lépései ebből kapják a saját diáikat (BED_ALAP_DIAK).
const BED_JEGYZET = { 10: 'Mindegyik életkorban ugyanaz a cél: 55 millió Ft 65 éves korra – a kezdés időpontja dönti el, mennyi kell hozzá havonta.',
    12: 'Háttér: 9,9 Mio. lakosság · 2,8 Mio. nyugdíjas · 600 E nem lesz nyugdíja.' };
// Léptetés: a diák képén a tartalmi blokkok (dia % koordinátákban: x0, y0, x1, y1, a háttér színe) kattintásra jelennek meg.
// A blokk helyét előbb a háttér színével letakarjuk, fölé kerül a blokk képrészlete .fr elemként (a vetítő sorban felfedi).
const BED_LEP = {"2":[[2,44,40,52,"#003466"],[2,55,40,63,"#003466"],[2,66,40,74,"#003466"]],"3":[[3.75,22.22,33.75,54.44,"#ffffff"],[35.0,22.22,65.0,54.44,"#ffffff"],[66.25,22.22,96.25,54.44,"#ffffff"],[3.75,56.67,33.75,87.78,"#ffffff"],[35.0,56.67,65.0,87.78,"#ffffff"],[66.25,56.67,96.25,87.78,"#ffffff"]],"4":[[2,18,50,92,"#ffffff"],[50,18,98,88,"#ffffff"]],"5":[[2,18,58,90,"#ffffff"],[58,13,99,44,"#ffffff"],[58,44,99,88,"#ffffff"]],"6":[[3,20,50,88,"#ffffff"],[50,20,97,88,"#ffffff"]],"7":[[8,24,90,72,"#ffffff"],[6,72,20,82,"#ffffff"],[74,72,94,82,"#ffffff"]],"8":[[3.12,21.11,55.0,87.78,"#ffffff"],[56.88,36.67,85.62,51.11,"#ffffff"]],"9":[[3.75,26.67,45.62,42.22,"#ffffff"],[3.75,58.89,33.75,81.11,"#ffffff"],[35.0,58.89,65.0,81.11,"#ffffff"],[66.25,58.89,96.25,81.11,"#ffffff"]],"10":[[3,20,22.5,60,"#ffffff"],[22.5,20,41,60,"#ffffff"],[41,20,60,60,"#ffffff"],[60,20,78.5,60,"#ffffff"],[78.5,20,98,60,"#ffffff"],[3,60,98,88,"#ffffff"]],"11":[[16.88,40.0,26.25,48.89,"#ffffff"],[56.25,40.0,68.12,48.89,"#ffffff"],[5.62,50.0,92.5,65.56,"#ffffff"]],"12":[[3,20,50,90,"#ffffff"],[50,20,97,88,"#ffffff"]],"13":[[3,17,58,94,"#ffffff"],[58,20,96,64,"#ffffff"]],"26":[[2,44,40,52,"#003466"],[2,55,40,63,"#003466"],[2,66,40,74,"#003466"]],"27":[[3.75,22.22,68.12,85.56,"#ffffff"],[69.38,23.33,86.88,72.22,"#ffffff"],[70.0,73.33,85.0,83.33,"#ffffff"]],"43":[[2,44,40,52,"#003466"],[2,55,40,63,"#003466"],[2,66,40,74,"#003466"]],"44":[[3,20,49,92,"#ffffff"],[49,20,97,88,"#ffffff"]],"45":[[3,22,33,94,"#ffffff"],[33,22,66,94,"#ffffff"],[66,22,98,88,"#ffffff"]],"46":[[49,62,98,88,"#ffffff"]]};
const bedDiaHtml = n => { const src = `prezi/bedolgozas/b${String(n).padStart(2, '0')}.jpg`, L = BED_LEP[n] || [], px = (v, m) => (v / 100 * m).toFixed(1) + 'px';
    const fedo = L.map(([x0, y0, x1, y1, c]) => `<div class="ab" style="left:${px(x0, 1280)};top:${px(y0, 720)};width:${px(x1 - x0, 1280)};height:${px(y1 - y0, 720)};background:${c}"></div>`).join('');
    const resz = L.map(([x0, y0, x1, y1], i) => `<div class="ab ce-pic fr" data-a="fade" data-k="${i + 1}" style="left:${px(x0, 1280)};top:${px(y0, 720)};width:${px(x1 - x0, 1280)};height:${px(y1 - y0, 720)};"><div class="ce-in" style="overflow:hidden;"><img src="${src}" alt="" style="position:absolute;left:-${px(x0, 1280)};top:-${px(y0, 720)};width:1280px;height:720px;max-width:none;"></div></div>`).join('');
    return `<div class="ce" style="background:#fff"><div class="ab ce-pic" style="left:0;top:0;width:1280px;height:720px;"><div class="ce-in" style="overflow:hidden;"><img src="${src}" alt="" style="width:100%;height:100%;object-fit:cover;"></div></div>${fedo}${resz}</div>`; };
// ---- Bedolgozás 2026 · Starter PG (15–21. dia) – a Keynote-képek helyett újraépítve (1280×720) ----
// Tervezet-stílus. A képek (fotók, QR-kódok, app-képernyő) a prezi/bedolgozas/starter/ mappában.
// data-a = belépés, a .fr[data-k] elemek kattintásra jelennek meg, sorban.
const SPC_K = 'prezi/bedolgozas/starter/';
const SPC_I = {
    eszkoz: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/>',
    ugyfel: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
    nyil: '<path d="M4 12h12M12 6l6 6-6 6"/>',
    nyugdij: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    gyerek: '<circle cx="12" cy="6" r="2.5"/><path d="M7 11h10M12 11v10M8.5 21l3.5-5 3.5 5"/>',
    befektet: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    szerviz: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
    elemzes: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    kiert: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    tanacs: '<path d="M21 12a8.5 8.5 0 0 1-12.3 7.6L3.5 21l1.4-4.9A8.5 8.5 0 1 1 21 12z"/>',
    pipa: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    naptar: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
    telefon: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M11 18h2"/>',
    repulo: '<path d="M21 15.5 13.5 11V5a1.5 1.5 0 0 0-3 0v6L3 15.5v2l7.5-2.3V19L8 20.5V22l4-1 4 1v-1.5L13.5 19v-3.8l7.5 2.3z"/>',
    kulcs: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8M17 6l3 3M14.5 8.5l2 2"/>',
    reteg: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    csillag: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    szorzo: '<path d="M6 6l12 12M18 6 6 18"/>',
    lepcso: '<path d="M3 20h5v-5h5v-5h5V5h3"/>',
    csoport: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    korte: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
    stopper: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V10M10 2.5h4M18.5 6.5 17 8"/>'
};
const spcIc = (k, s) => `<svg class="i" width="${s || 26}" height="${s || 26}" viewBox="0 0 24 24">${SPC_I[k]}</svg>`;
const spcLogo = (c, w) => `<svg width="${w}" height="${Math.round(w * 52 / 60)}" viewBox="0 0 60 52"><path d="M14 14l9-3v16h-9zM26 10l9-3v20h-9zM38 6l12-5v26H38z" fill="${c}"/><text x="30" y="49" text-anchor="middle" font-family="Georgia,serif" font-size="17" fill="${c}" letter-spacing="1">OVB</text></svg>`;
const spcPoz = (l, t, w, h) => `left:${l}px;top:${t}px;${w ? `width:${w}px;` : ''}${h ? `height:${h}px;` : ''}`;
const spcFr = (k, a) => `class="ab fr" data-a="${a || 'fel'}" data-k="${k}"`;
// közös váz: csík, fejezetszám, felső címke, cím, logó, oldalszám
const spcFej = (n, eb, cim) => `<div class="ab spc-strip"></div><div class="ab spc-num">0${n}</div>
    <div class="ab spc-eb" data-a="fel"><b></b>${eb}</div><div class="ab spc-tt" data-a="fel" style="--d:.08s">${cim}</div>
    <div class="ab spc-lg">${spcLogo('#0e3a6b', 46)}</div><div class="ab spc-pgn">Starter PG · ${n} / 7</div>`;
const spcDia = (h, j) => ({ t: 'html', j: j || '', h: `<div class="spc">${h}</div>` });
const SPC_ELSOK = [['nyugdij', 'Kata', 'Nyugdíj', '15.000 Ft'], ['gyerek', 'Tamás', 'Gyermek', '20.000 Ft'], ['befektet', 'Csaba', 'Befektetés', '50 M Ft']];
const SPC_LEPES = [['elemzes', 'Elemzés', 'elemzes'], ['kiert', 'Kiértékelés', 'kiertekeles'], ['tanacs', 'Tanácsadás', 'tanacsadas']];
const SPC_ADATOK = ['Fénykép', 'Személyi igazolvány', 'Lakcímkártya', 'Adókártya', 'Legmagasabb iskolai végzettség', 'Bankszámlaszerződés / számlakivonat', 'TAJ-szám'];
const SPC_AKADEMIA = [['A', 'július 6–9.', '20.000 Ft', 'augusztus 2.'], ['B', 'július 27–30.', '20.000 Ft', 'szeptember 6.']];
const SPC_DIAK = [
    // 1. Címdia
    spcDia(`<div class="ab" style="${spcPoz(0, 0, 420, 720)}background:linear-gradient(160deg,#0e3a6b 0,#0f6f8e 60%,#0f9b8e 100%)"></div>
        <div class="ab" data-a="zoom" style="${spcPoz(250, 110, 500, 500)}border-radius:50%;padding:14px;background:#f7f5f1"><div class="spc-ph" style="width:100%;height:100%;border-radius:50%;background-image:url(${SPC_K}portre.jpg);background-position:center 20%"></div></div>
        <div class="ab" style="${spcPoz(56, 60)}font-size:14px;font-weight:600;letter-spacing:.14em;color:rgba(255,255,255,.75)">BEDOLGOZÁS 2026</div>
        <div class="ab" style="left:56px;bottom:50px">${spcLogo('#fff', 60)}</div>
        <div class="ab" data-a="fel" style="${spcPoz(810, 150)}font-size:14px;font-weight:600;letter-spacing:.14em;color:#0f9b8e">2. FEJEZET</div>
        <div class="ab" data-a="fel" style="${spcPoz(806, 176)}--d:.1s;font-size:76px;font-weight:700;color:#0e3a6b;line-height:1;letter-spacing:-.02em;white-space:nowrap">Starter PG</div>
        <div class="ab spc-muted" data-a="fel" style="${spcPoz(810, 270)}--d:.2s;font-size:19px">BD Judik Igazgatóság</div>
        ${[['eszkoz', 'Munkaeszköz'], ['ugyfel', 'Ügyfél'], ['nyil', 'Munkafolyamat']].map(([k, t], i) =>
            `<div ${spcFr(i + 1)} style="${spcPoz(810, 340 + i * 60)}"><div class="spc-sor" style="font-size:21px;font-weight:600"><span class="spc-ic spc-k${i + 1}" style="width:46px;height:46px;border-radius:15px">${spcIc(k, 22)}</span>${t}</div></div>`).join('')}`),
    // 2. Elemzőfüzet
    spcDia(spcFej(2, 'Munkaeszköz', 'Az Elemzőfüzet') + `
        <div ${spcFr(1, 'zoom')} style="${spcPoz(96, 176, 470, 400)}">
            <div style="width:400px;height:400px;border-radius:50%;padding:12px;background:linear-gradient(135deg,#0e3a6b,#0f9b8e)"><div class="spc-ph" style="width:100%;height:100%;border-radius:50%;background-image:url(${SPC_K}csapat.jpg)"></div></div>
            <div style="position:absolute;left:304px;top:324px;background:#e2007a;color:#fff;font-weight:600;font-size:15px;padding:10px 18px;border-radius:999px;box-shadow:0 8px 20px rgba(226,0,122,.3);white-space:nowrap">Pénzügyi elemzés</div></div>
        <div ${spcFr(2)} style="${spcPoz(590, 176, 280, 190)}"><div class="spc-card" style="height:190px;padding:30px"><div style="font-size:60px;font-weight:700;color:#0e3a6b;line-height:1">4,0 M</div><div class="spc-muted" style="font-size:17px;margin-top:10px">ügyfél</div></div></div>
        <div ${spcFr(3)} style="${spcPoz(590, 386, 280, 190)}"><div class="spc-card" style="height:190px;padding:30px"><div style="font-size:60px;font-weight:700;color:#0f9b8e;line-height:1">95%</div><div class="spc-muted" style="font-size:17px;margin-top:10px">ajánlás</div></div></div>
        <div ${spcFr(4)} style="${spcPoz(890, 176, 310, 400)}"><div class="spc-card" style="height:400px;padding:34px;display:flex;flex-direction:column"><span class="spc-ic spc-k2">${spcIc('szerviz')}</span>
            <div style="margin-top:auto;font-size:30px;font-weight:700;color:#0e3a6b;line-height:1.15">Szerviz<br>szolgáltatás</div></div></div>`),
    // 3. Kikkel kezdünk?
    spcDia(spcFej(3, 'Ügyfél', 'Kikkel kezdünk?') + SPC_ELSOK.map(([k, n, c, o], i) => `
        <div ${spcFr(i + 1)} style="${spcPoz(96 + i * 250, 190, 230, 380)}"><div class="spc-card" style="height:380px;padding:28px;display:flex;flex-direction:column">
            <span class="spc-ic spc-k${i + 1}">${spcIc(k)}</span><div style="font-size:26px;font-weight:700;color:#0e3a6b;margin-top:26px">${n}</div><div class="spc-muted" style="font-size:15px">${c}</div>
            <div style="margin-top:auto;font-size:13px;color:#9aa5b4;text-transform:uppercase;letter-spacing:.08em">Cél</div><div style="font-size:26px;font-weight:700">${o}</div></div></div>`).join('') + `
        <div ${spcFr(4, 'zoom')} style="${spcPoz(870, 190, 330, 380)}"><div class="spc-gr" style="height:380px;border-radius:28px;padding:36px;display:flex;flex-direction:column">
            <div style="font-size:14px;font-weight:600;letter-spacing:.16em;opacity:.8">MAXIMUM</div>
            <div style="font-size:150px;font-weight:700;line-height:1;margin-top:auto">5</div><div style="font-size:28px;font-weight:600">elemzés</div></div></div>`),
    // 4. Munkafolyamatok – a három lépés egymás után, mindegyikből nyíl fut a „Munkatárs vezetése” sávba
    spcDia(spcFej(4, 'Munkafolyamat', 'Munkafolyamatok') + SPC_LEPES.map(([k, t, kep], i) => `
        <div ${spcFr(i + 1)} style="${spcPoz(130 + i * 380, 172, 260)}text-align:center">
            <div style="width:190px;height:190px;margin:0 auto;border-radius:50%;padding:8px;background:#fff;box-shadow:0 10px 30px rgba(14,58,107,.1)"><div class="spc-ph" style="width:100%;height:100%;border-radius:50%;background-image:url(${SPC_K}${kep}.jpg)"></div></div>
            <div class="spc-ic spc-k${i + 1}" style="margin:-30px auto 0;position:relative;border:4px solid #f7f5f1">${spcIc(k, 22)}</div>
            <div style="font-size:22px;font-weight:700;color:#0e3a6b;margin-top:10px">${i + 1}. ${t}</div></div>` +
        (i < 2 ? `<svg class="ab" data-a="fel" style="${spcPoz(390 + i * 380, 257)}" width="120" height="20"><path d="M4 10h108m-9-7 9 7-9 7" fill="none" stroke="#c9cfd8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>` : '')).join('') + `
        <svg class="ab fr" data-a="fade" data-k="4" style="${spcPoz(0, 448)}" width="1280" height="100" viewBox="0 0 1280 100">${[[260, 540], [640, 640], [1020, 740]].map(([x0, x1]) =>
            `<path d="M${x0} 4C${x0} 50 ${x1} 40 ${x1} 84" fill="none" stroke="#e2007a" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9"/><path d="m${x1 - 8} 78 8 10 8-10" fill="none" stroke="#e2007a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>
        <div ${spcFr(4)} style="${spcPoz(420, 546, 440, 84)}"><div class="spc-sor" style="height:84px;gap:20px;padding:0 30px 0 10px;border-radius:999px;background:linear-gradient(120deg,#e2007a,#a1005a);color:#fff;box-shadow:0 12px 30px rgba(161,0,90,.25)">
            <div class="spc-ph" style="width:62px;height:62px;border-radius:50%;border:3px solid rgba(255,255,255,.45);background-image:url(${SPC_K}hegy.jpg)"></div>
            <div style="font-size:26px;font-weight:700">Munkatárs vezetése</div></div></div>`),
    // 5. OVB Tools
    spcDia(spcFej(5, 'Munkaeszköz', 'Applikáció: OVB Tools') + `
        <div class="ab spc-card" data-a="fel" style="${spcPoz(96, 180, 440, 400)}--d:.2s;padding:40px;display:flex;flex-direction:column">
            <div style="width:110px;height:110px;border-radius:30px;background:linear-gradient(135deg,#0e3a6b,#1b6aa8);display:grid;place-items:center">${spcLogo('#fff', 72)}</div>
            <div style="font-size:34px;font-weight:700;color:#0e3a6b;margin-top:30px">OVB Tools</div>
            <div class="spc-muted" style="font-size:17px;margin-top:10px;line-height:1.5">Töltsd le a telefonodra: olvasd be a QR-kódot a kamerával.</div></div>` +
        [['qr-apple', 'App Store', 'k1'], ['qr-google', 'Google Play', 'k2']].map(([q, t, k], i) => `
        <div ${spcFr(i + 1)} style="${spcPoz(570 + i * 320, 180, 300, 400)}"><div class="spc-card" style="height:400px;padding:28px;text-align:center">
            <div class="spc-ph" style="width:244px;height:244px;border-radius:12px;background-image:url(${SPC_K}${q}.jpg)"></div>
            <div class="spc-sor" style="justify-content:center;gap:10px;margin-top:22px;font-size:20px;font-weight:700;color:#0e3a6b"><span class="spc-ic spc-${k}" style="width:34px;height:34px;border-radius:11px">${spcIc('telefon', 18)}</span>${t}</div></div></div>`).join('')),
    // 6. Start App – szükséges adatok
    spcDia(spcFej(6, 'Munkaeszköz', 'Start App – szükséges adatok') + `
        <div ${spcFr(1)} style="${spcPoz(96, 176, 680, 420)}"><div class="spc-card" style="height:420px;padding:22px 34px">${SPC_ADATOK.map((t, i) =>
            `<div class="spc-sor" style="padding:12.5px 0;font-size:19px;font-weight:500;${i ? 'border-top:1px dashed #e3e6eb' : ''}"><span style="width:30px;height:30px;border-radius:10px;background:#e6f6f4;color:#0f9b8e;display:grid;place-items:center">${spcIc('pipa', 16)}</span>${t}<span style="margin-left:auto;font-size:13px;color:#b0b8c4;font-weight:600">${String(i + 1).padStart(2, '0')}</span></div>`).join('')}</div></div>
        <div ${spcFr(2, 'jobb')} style="${spcPoz(820, 176, 380, 420)}"><div class="spc-gr" style="height:420px;border-radius:28px;padding:18px"><div class="spc-ph" style="width:100%;height:100%;border-radius:16px;background-image:url(${SPC_K}app.jpg);background-size:contain;background-repeat:no-repeat"></div></div></div>`),
    // 7. Akadémia jelentkezés
    spcDia(spcFej(7, 'Akadémia', 'Akadémia jelentkezés') + SPC_AKADEMIA.map(([b, hat, dij, nap], i) => `
        <div ${spcFr(i + 1)} style="${spcPoz(96 + i * 560, 180, 540, 330)}"><div class="spc-card" style="height:330px;overflow:hidden">
            <div class="spc-sor" style="height:120px;gap:20px;padding:0 34px;color:#fff;background:${i ? 'linear-gradient(120deg,#0f9b8e,#36c2a8)' : 'linear-gradient(120deg,#0e3a6b,#1b6aa8)'}">
                <span style="width:70px;height:70px;border-radius:22px;background:rgba(255,255,255,.2);font-size:38px;font-weight:700;display:grid;place-items:center">${b}</span>
                <div><div style="font-size:14px;opacity:.85;letter-spacing:.1em">KÉPZÉS NAPJA</div><div style="font-size:32px;font-weight:700">${nap}</div></div></div>
            <div style="padding:16px 34px">${[['naptar', 'Befizetési határidő', hat], ['kiert', 'Képzés díja', dij]].map(([k, l, v], j) =>
                `<div class="spc-sor" style="padding:26px 0;${j ? 'border-top:1px dashed #e3e6eb' : ''}"><span style="color:#0f9b8e;display:flex">${spcIc(k, 24)}</span><span class="spc-muted" style="font-size:17px">${l}</span><span style="margin-left:auto;font-size:24px;font-weight:700">${v}</span></div>`).join('')}</div></div></div>`).join(''))
];
// ---- Bedolgozás 2026 · Relikvia (22–25. dia) – újraépítve, a Starter PG vázában, lila fejezetszínnel ----
const REL_K = 'prezi/bedolgozas/relikvia/';
const relFej = (n, eb, cim) => spcFej(n, eb, cim).replace('Starter PG · ' + n + ' / 7', 'Relikvia · ' + n + ' / 4');
const relDia = (h, j) => ({ t: 'html', j: j || '', h: `<div class="spc lila">${h}</div>` });
const REL_UTAK = [['Horvátország', 'horvat'], ['Görögország', 'gorog'], ['Kuba', 'kuba']];
const REL_DIAK = [
    // 1. Címdia
    relDia(`<div class="ab" style="${spcPoz(0, 0, 420, 720)}background:linear-gradient(160deg,#0e3a6b 0,#5b4fb8 60%,#8e5bd6 100%)"></div>
        <div class="ab" data-a="zoom" style="${spcPoz(250, 110, 500, 500)}border-radius:50%;padding:14px;background:#f7f5f1"><div class="spc-ph" style="width:100%;height:100%;border-radius:50%;background-image:url(${REL_K}tengerpart.jpg)"></div></div>
        <div class="ab" style="${spcPoz(56, 60)}font-size:14px;font-weight:600;letter-spacing:.14em;color:rgba(255,255,255,.75)">BEDOLGOZÁS 2026</div>
        <div class="ab" style="left:56px;bottom:50px">${spcLogo('#fff', 60)}</div>
        <div class="ab" data-a="fel" style="${spcPoz(810, 150)}font-size:14px;font-weight:600;letter-spacing:.14em;color:#8e5bd6">3. FEJEZET</div>
        <div class="ab" data-a="fel" style="${spcPoz(806, 176)}--d:.1s;font-size:76px;font-weight:700;color:#0e3a6b;line-height:1;letter-spacing:-.02em;white-space:nowrap">Relikvia</div>
        <div class="ab spc-muted" data-a="fel" style="${spcPoz(810, 270)}--d:.2s;font-size:19px">BD Judik Igazgatóság</div>
        ${[['repulo', 'Utazás', 'k1'], ['kulcs', 'Relikvia', 'k2'], ['pipa', 'Kritérium', 'k4']].map(([k, t, c], i) =>
            `<div ${spcFr(i + 1)} style="${spcPoz(810, 340 + i * 60)}"><div class="spc-sor" style="font-size:21px;font-weight:600"><span class="spc-ic spc-${c}" style="width:46px;height:46px;border-radius:15px">${spcIc(k, 22)}</span>${t}</div></div>`).join('')}`),
    // 2. Utazás – képeslapszerű, a kártyát kitöltő fotók
    relDia(relFej(2, 'Utazás', 'Utazás') + REL_UTAK.map(([n, f], i) => `
        <div ${spcFr(i + 1)} style="${spcPoz(96 + i * 375, 168, 350, 430)}border-radius:26px;overflow:hidden;box-shadow:0 14px 34px rgba(14,58,107,.18)">
            <div class="spc-ph" style="position:absolute;inset:0;background-image:url(${REL_K}${f}.jpg)"></div>
            <div style="position:absolute;inset:0;background:linear-gradient(0deg,rgba(40,30,110,.85) 0,rgba(40,30,110,0) 45%)"></div>
            <div style="position:absolute;left:26px;bottom:24px;color:#fff"><div style="font-size:13px;letter-spacing:.14em;opacity:.8;font-weight:600">0${i + 1} · ÚTI CÉL</div><div style="font-size:30px;font-weight:700">${n}</div></div>
            <span class="spc-ic spc-k4" style="position:absolute;right:20px;top:20px;width:46px;height:46px;border-radius:15px">${spcIc('repulo', 22)}</span></div>`).join('')),
    // 3. Az OVB kulcstartó – középen, háttérfénnyel
    relDia(relFej(3, 'Relikvia', 'Az OVB kulcstartó') + `
        <div class="ab" data-a="fade" style="${spcPoz(300, 150, 680, 470)}background:radial-gradient(closest-side,rgba(142,91,214,.28),rgba(142,91,214,0))"></div>
        <div ${spcFr(1, 'zoom')} style="${spcPoz(470, 170, 340, 340)}border-radius:50%;padding:12px;background:linear-gradient(135deg,#0e3a6b,#8e5bd6);box-shadow:0 20px 50px rgba(91,79,184,.35)">
            <div class="spc-ph" style="width:100%;height:100%;border-radius:50%;background-image:url(${REL_K}kulcstarto.jpg)"></div>
            <span class="spc-ic spc-k4" style="position:absolute;left:290px;top:10px;width:64px;height:64px;border-radius:50%;border:4px solid #f7f5f1">${spcIc('kulcs', 30)}</span></div>
        <div ${spcFr(2)} style="${spcPoz(340, 540, 600)}text-align:center;font-size:44px;font-weight:700;color:#0e3a6b">OVB kulcstartó</div>`),
    // 4. A kritérium – óriási „1”, mellette az igényfelmérő és a fotó
    relDia(relFej(4, 'Kritérium', 'A kritérium') + `
        <div class="ab spc-card" data-a="fel" style="${spcPoz(96, 176, 1104, 400)}--d:.15s"></div>
        <div ${spcFr(1, 'bal')} style="${spcPoz(96, 176, 400, 400)}border-radius:24px 0 0 24px;background:linear-gradient(150deg,#0e3a6b,#8e5bd6);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center">
            <div style="font-size:220px;font-weight:700;line-height:.9">1</div><div style="font-size:28px;font-weight:600;letter-spacing:.1em">DARAB</div></div>
        <div ${spcFr(2)} style="${spcPoz(536, 262, 370)}"><span class="spc-ic spc-k4">${spcIc('elemzes')}</span>
            <div style="font-size:48px;font-weight:700;color:#0e3a6b;margin-top:26px">Igényfelmérő</div><div class="spc-muted" style="font-size:22px">(Pénzügyi elemzés)</div></div>
        <div ${spcFr(3, 'zoom')} style="${spcPoz(930, 251, 250, 250)}border-radius:50%;background:url(${SPC_K}csapat.jpg) center/cover"></div>`)
];
// ---- Bedolgozás 2026 · PG 2 – Karrierbeszélgetés (28–36. dia) – újraépítve, a Starter PG vázában, lila fejezetszínnel ----
const PG2_K = 'prezi/bedolgozas/pg2/';
const pg2Fej = (n, eb, cim) => spcFej(n, eb, cim).replace('Starter PG · ' + n + ' / 7', 'PG 2 · ' + n + ' / 9');
const pg2Dia = (h, j) => ({ t: 'html', j: j || '', h: `<div class="spc" style="--spc-sav:linear-gradient(180deg,#0e3a6b 0,${PG2_P.k} 55%,${PG2_P.f} 100%);--spc-szin:${PG2_P.f}">${h}</div>` });
// A fejezet színe egy helyen: f = fő, k = átmenet közepe, s/d/dd = sötétebbek, v/vv = világosabbak, a = árnyék (rgba eleje).
const PG2_P = { f: '#e58a1f', k: '#a8673a', s: '#cf7414', d: '#b36310', dd: '#94520c', v: '#f0a94e', vv: '#f7cd93', a: 'rgba(207,116,20,' };
const PG2_SZIN = { fv: PG2_P.d, fvg: `linear-gradient(150deg,${PG2_P.dd},${PG2_P.f})`, r1: '#0f9b8e', r2: PG2_P.v, r3: PG2_P.s, navy: '#0e3a6b' };
const pg2Sor = (l, t, w, h, x) => `<div ${spcFr(x.k)} style="${spcPoz(l, t, w, h)}"><div class="spc-sor" style="height:${h}px;padding:0 26px;border-radius:18px;background:#fff;box-shadow:0 6px 18px rgba(14,58,107,.06)">
    <span style="width:34px;height:34px;border-radius:50%;background:${x.szin};flex:none"></span>
    <div style="width:250px"><div style="font-size:21px;font-weight:700;color:#0e3a6b;line-height:1.15">${x.nev}</div><div class="spc-muted" style="font-size:13px">${x.al}</div></div>
    <div style="width:200px;text-align:right;font-size:24px;font-weight:700;color:#0e3a6b">${x.eh}</div>
    <div style="width:200px;text-align:right;font-size:24px;font-weight:700;color:${x.ftSzin || '#0e3a6b'}">${x.ft}</div>
    <div style="margin-left:auto;font-size:24px;font-weight:700;color:#0e3a6b">${x.jov}</div></div></div>`;
const pg2Tabla = sorok => `<div class="ab" data-a="fel" style="${spcPoz(96, 176, 1104)}display:flex;font-size:12px;font-weight:700;letter-spacing:.1em;color:#9aa5b4;padding:0 26px">
        <span style="width:300px"></span><span style="width:216px;text-align:right">EGYSÉG</span><span style="width:216px;text-align:right">× FT / EH</span><span style="margin-left:auto">= JÖVEDELEM</span></div>`
    + sorok.map((x, i) => pg2Sor(96, 204 + i * 88, 1104, 74, { ...x, k: i + 1 })).join('');
const pg2Osszesen = (k, ossz) => `<div ${spcFr(k, 'jobb')} style="${spcPoz(700, 486, 500, 84)}"><div class="spc-sor" style="height:84px;padding:0 30px;border-radius:20px;background:${PG2_SZIN.fvg};color:#fff;box-shadow:0 12px 28px ${PG2_P.a}.3)">
        <span style="font-size:20px;opacity:.9">Összesen</span><span style="margin-left:auto;font-size:36px;font-weight:700">${ossz}</span></div></div>`;
// idővonal: hónapok (x), fent a teendők, lent az egység-célok
const PG2_HO = ['Okt.', 'Nov.', 'Dec.', 'Jan.', 'Febr.', 'Márc.', 'Ápr.', 'Máj.', 'Jún.', 'Júl.'];
const pg2X = i => 150 + i * 112;
const PG2_UT = [[1, 'fent', 'MNB képzés<br>MNB vizsga'], [2, 'lent', '500 ES'], [3, 'fent', 'Előkészítő<br>szeminárium'], [4, 'lent', '1.000 ES'],
    [6, 'fent', 'Esély<br>szeminárium'], [7, 'lent', '2.000 ES'], [9, 'cel', 'Fiókvezető<br>2026.07.01.']];
const PG2_DIAK = [
    // 1. Címdia
    pg2Dia(`<div class="ab" style="${spcPoz(0, 0, 420, 720)}background:linear-gradient(160deg,#0e3a6b 0,${PG2_P.k} 60%,${PG2_P.f} 100%)"></div>
        <div class="ab" data-a="zoom" style="${spcPoz(250, 110, 500, 500)}border-radius:50%;padding:14px;background:#f7f5f1"><div class="spc-ph" style="width:100%;height:100%;border-radius:50%;background-image:url(${PG2_K}irany.jpg)"></div></div>
        <div class="ab" style="${spcPoz(56, 60)}font-size:14px;font-weight:600;letter-spacing:.14em;color:rgba(255,255,255,.75)">BEDOLGOZÁS 2026</div>
        <div class="ab" style="left:56px;bottom:50px">${spcLogo('#fff', 60)}</div>
        <div class="ab" data-a="fel" style="${spcPoz(810, 104)}font-size:14px;font-weight:600;letter-spacing:.14em;color:${PG2_P.f}">5. FEJEZET</div>
        <div class="ab" data-a="fel" style="${spcPoz(806, 130)}--d:.1s;font-size:76px;font-weight:700;color:#0e3a6b;line-height:1;letter-spacing:-.02em;white-space:nowrap">PG 2</div>
        <div class="ab" data-a="fel" style="${spcPoz(810, 212)}--d:.15s;font-size:30px;font-weight:700;color:${PG2_P.k};white-space:nowrap">Karrierbeszélgetés</div>
        <div class="ab spc-muted" data-a="fel" style="${spcPoz(810, 258)}--d:.2s;font-size:19px">BD Judik Igazgatóság</div>
        ${[['reteg', 'Egység', 'k1'], ['befektet', 'Karrier', 'k2'], ['csillag', 'Fiókvezető', ''], ['szorzo', 'Szorzók', ''], ['lepcso', 'Felépítés', 'k1']].map(([k, t, c], i) =>
            `<div ${spcFr(i + 1)} style="${spcPoz(810, 318 + i * 56)}"><div class="spc-sor" style="font-size:21px;font-weight:600"><span class="spc-ic${c ? ' spc-' + c : ''}" style="width:44px;height:44px;border-radius:14px;${c ? '' : `background:linear-gradient(135deg,${PG2_P.dd},${PG2_P.f})`}">${spcIc(k, 21)}</span>${t}</div></div>`).join('')}`),
    // 2. Mi az egység?
    pg2Dia(pg2Fej(2, 'Egység', 'Mi az egység (EH / ES)?') + `
        <div ${spcFr(1)} style="${spcPoz(96, 170, 420, 250)}"><div class="spc-card" style="height:250px;padding:26px 30px">
            <div style="font-size:12px;font-weight:700;letter-spacing:.12em;color:${PG2_P.f}">EGY ÜGYFÉL</div>
            ${['20.000 Ft nyugdíj', '5.500 Ft BB / év', '50 milliós hitel'].map(t => `<div style="font-size:22px;font-weight:500;margin-top:20px">${t}</div>`).join('')}</div></div>
        <svg ${spcFr(2, 'bal')} style="${spcPoz(530, 268)}" width="44" height="40" viewBox="0 0 44 40"><path d="M2 20h34M24 6l14 14-14 14" fill="none" stroke="${PG2_P.f}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <div ${spcFr(2, 'zoom')} style="${spcPoz(590, 170, 250, 250)}"><div style="height:250px;border-radius:26px;background:${PG2_SZIN.fvg};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 14px 30px ${PG2_P.a}.3)">
            <div style="font-size:96px;font-weight:700;line-height:1">108</div><div style="font-size:24px;opacity:.9;margin-top:6px">EH</div></div></div>
        <div ${spcFr(3)} style="${spcPoz(870, 170, 330, 250)}"><div class="spc-card" style="height:250px;padding:26px 30px">
            <div style="font-size:12px;font-weight:700;letter-spacing:.12em;color:${PG2_P.f}">EGYSÉGEK</div>
            ${['360 EH', '86 EH', '5 EH', '108 EH'].map(t => `<div style="font-size:22px;font-weight:700;color:#0e3a6b;text-align:right;margin-top:12px">${t}</div>`).join('')}</div></div>
        <div ${spcFr(4)} style="${spcPoz(96, 450, 560, 120)}"><div class="spc-sor" style="height:120px;padding:0 34px;border-radius:24px;background:linear-gradient(120deg,#0e3a6b,#1b6aa8);color:#fff">
            <span style="font-size:26px;font-weight:700">1 ügyfél</span><span style="margin-left:auto;font-size:44px;font-weight:700">≈ 100 EH</span></div></div>
        <div ${spcFr(4)} style="${spcPoz(680, 450, 520, 120)}"><div class="spc-card spc-sor" style="height:120px;padding:0 34px">
            <span style="font-size:26px;font-weight:700;color:#0e3a6b">EH / ES</span><span style="margin-left:auto;font-size:44px;font-weight:700;color:${PG2_P.s}">500 EH</span></div></div>`),
    // 3. Fiókvezető vs. munkatárs
    pg2Dia(pg2Fej(3, 'Szerepkör', 'Fiókvezető vs. munkatárs') + [['Fiókvezető', PG2_SZIN.fvg, `${PG2_P.s}`, ['Elemzés', 'Tanácsadás', 'Munkatárs vezetése'], 'Vezetői pótlék'],
        ['Munkatárs', 'linear-gradient(120deg,#0f9b8e,#36c2a8)', '#0f9b8e', ['Saját elemzés', 'Saját tanácsadás'], 'Fizetés']].map(([cim, hatter, szin, pontok, ered], i) => `
        <div ${spcFr(i + 1)} style="${spcPoz(96 + i * 330, 170, 310, 420)}"><div class="spc-card" style="height:420px;overflow:hidden;display:flex;flex-direction:column">
            <div style="height:76px;background:${hatter};color:#fff;font-size:24px;font-weight:700;display:grid;place-items:center">${cim}</div>
            <div style="padding:22px 28px">${pontok.map(p => `<div class="spc-sor" style="gap:12px;font-size:19px;font-weight:500;padding:7px 0"><span style="width:9px;height:9px;border-radius:50%;background:${szin};flex:none"></span>${p}</div>`).join('')}</div>
            <div style="margin-top:auto;padding:0 28px 28px;text-align:center"><svg width="30" height="34" viewBox="0 0 30 34" style="display:block;margin:0 auto 12px"><path d="M15 2v26M5 19l10 11 10-11" fill="none" stroke="${szin}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>
                <div style="border:2.5px solid ${szin};border-radius:14px;padding:12px;font-size:19px;font-weight:700;color:${szin}">${ered}</div></div></div></div>`).join('') + `
        <div ${spcFr(3, 'zoom')} style="${spcPoz(800, 170, 400, 420)}"><div style="height:420px;border-radius:24px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 14px 30px ${PG2_P.a}.25)">
            <div style="flex:4;background:${PG2_SZIN.fvg};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center"><div style="font-size:120px;font-weight:700;line-height:1">80</div></div>
            <div style="flex:1;background:linear-gradient(120deg,#0f9b8e,#36c2a8);color:#fff;display:flex;align-items:center;justify-content:center;gap:12px"><span style="font-size:40px;font-weight:700">20</span></div></div></div>`),
    // 4. Karrierszintek és jövedelem – lépcsőzetes oszlopok
    pg2Dia(pg2Fej(4, 'Karrier', 'Karrierszintek és jövedelem') + [['Rep 1', '281 Ft / EH', '500 EH', '140.500 Ft', 190, 'linear-gradient(170deg,#0f9b8e,#36c2a8)'],
        ['Rep 2', '562 Ft / EH', '1.000 EH', '562.000 Ft', 270, `linear-gradient(170deg,${PG2_P.v},${PG2_P.vv})`],
        ['Rep 3', '675 Ft / EH', '1.000 EH', '675.000 Ft', 310, `linear-gradient(170deg,${PG2_P.dd},${PG2_P.f})`],
        ['FV', '1.012 Ft / EH', '1.000 EH', '1.012.000 Ft', 380, 'linear-gradient(170deg,#0e3a6b,#1b6aa8)']].map(([n, ft, eh, jov, m, h], i) => `
        <div ${spcFr(i + 1)} style="${spcPoz(96 + i * 222, 590 - m - 50, 200, m + 50)}">
            <div style="height:42px;text-align:center;font-size:22px;font-weight:700;color:#0e3a6b">${jov}</div>
            <div style="height:${m}px;margin-top:8px;border-radius:20px 20px 8px 8px;background:${h};color:#fff;text-align:center;padding-top:22px">
                <div style="font-size:28px;font-weight:700">${n}</div><div style="font-size:15px;opacity:.9;margin-top:6px;line-height:1.5">${ft}<br>${eh}</div></div></div>`).join('') + `
        <div ${spcFr(5, 'jobb')} style="${spcPoz(990, 170, 210, 420)}"><div class="spc-card" style="height:420px;padding:26px;text-align:center">
            <div style="font-size:13px;font-weight:700;letter-spacing:.08em;color:#0f9b8e">REP 1 = 500 EH</div>
            ${[['5', 'elemzés', '5 óra'], ['5', 'tanácsadás', '5 óra']].map(([n, t, o]) => `<div style="margin-top:30px"><div style="font-size:58px;font-weight:700;color:#0e3a6b;line-height:1">${n}</div><div style="font-size:17px;font-weight:600;margin-top:6px">${t}</div><div class="spc-muted" style="font-size:15px">${o}</div></div>`).join('')}</div></div>`),
    // 5. Fiókvezetői jövedelem
    pg2Dia(pg2Fej(5, 'Fiókvezető', 'Fiókvezetői jövedelem') + pg2Tabla([
        { szin: PG2_SZIN.navy, nev: 'Fiókvezető', al: 'saját egység', eh: '500 EH', ft: '1.012 Ft', jov: '506.000 Ft' },
        { szin: PG2_SZIN.r1, nev: 'Rep 1', al: 'különbözet: 1.012 – 281', eh: '500 EH', ft: '731 Ft', ftSzin: PG2_SZIN.r1, jov: '365.500 Ft' },
        { szin: PG2_SZIN.r2, nev: 'Rep 2', al: 'különbözet: 1.012 – 562', eh: '500 EH', ft: '450 Ft', ftSzin: PG2_SZIN.r2, jov: '225.000 Ft' }]) + pg2Osszesen(4, '1.096.500 Ft')),
    // 6. Fiókvezető → kitartás
    pg2Dia(pg2Fej(6, 'Fiókvezető', 'Fiókvezető → kitartás') + pg2Tabla([
        { szin: PG2_SZIN.navy, nev: 'Fiókvezető', al: 'saját egység', eh: '500 EH', ft: '1.012 Ft', jov: '506.000 Ft' },
        { szin: PG2_SZIN.r1, nev: '3 × Rep 1', al: '3 × 400 EH', eh: '1.200 EH', ft: '731 Ft', ftSzin: PG2_SZIN.r1, jov: '877.200 Ft' },
        { szin: PG2_SZIN.r2, nev: '3 × Rep 2', al: '3 × 400 EH', eh: '1.200 EH', ft: '450 Ft', ftSzin: PG2_SZIN.r2, jov: '540.000 Ft' }]) + pg2Osszesen(4, '1.923.200 Ft')),
    // 7. Szorzók – vízszintes oszlopok, jobbra a különbözet a GST-hez
    pg2Dia(pg2Fej(7, 'Szorzók', 'Szorzók') + `<div class="ab" data-a="fel" style="${spcPoz(900, 172, 300)}font-size:12px;font-weight:700;letter-spacing:.1em;color:#9aa5b4">KÜLÖNBÖZET A GST-HEZ</div>` +
        [['GST', 1012, '1.012 Ft', 'linear-gradient(90deg,#0e3a6b,#1b6aa8)', ''], ['R3', 675, '675 Ft', `linear-gradient(90deg,${PG2_P.dd},${PG2_P.f})`, '+337 Ft'],
         ['R2', 562, '562 Ft', `linear-gradient(90deg,${PG2_P.v},${PG2_P.vv})`, '+450 Ft'], ['R1', 281, '281 Ft', 'linear-gradient(90deg,#0f9b8e,#36c2a8)', '+731 Ft']].map(([n, v, ft, h, kul], i) => `
        <div ${spcFr(i + 1, 'wbal')} style="${spcPoz(96, 204 + i * 96, 760, 74)}"><div class="spc-sor" style="height:74px;gap:14px">
            <span style="width:80px;height:74px;border-radius:16px;background:#fff;box-shadow:0 6px 18px rgba(14,58,107,.06);display:grid;place-items:center;font-size:22px;font-weight:700;color:#0e3a6b;flex:none">${n}</span>
            <span style="width:${Math.round(v / 1012 * 650)}px;height:74px;border-radius:16px;background:${h};color:#fff;font-size:22px;font-weight:700;display:flex;align-items:center;padding-left:22px;white-space:nowrap">${ft}</span></div></div>` +
        (kul ? `<div ${spcFr(i + 1)} style="${spcPoz(900, 204 + i * 96, 300, 74)}"><div class="spc-card spc-sor" style="height:74px;padding:0 24px;border-radius:16px">
            <span class="spc-muted" style="font-size:17px">${n}</span><span style="margin-left:auto;font-size:26px;font-weight:700;color:#0f9b8e">${kul}</span></div></div>` : '')).join('')),
    // 8. Karrierterv – a két dokumentum
    pg2Dia(pg2Fej(8, 'Karrierterv', 'Karrierterv') + `
        <div ${spcFr(1)} style="${spcPoz(96, 166, 330, 440)}"><div class="spc-card" style="height:440px;padding:16px"><div class="spc-ph" style="width:100%;height:100%;border-radius:12px;background-image:url(${PG2_K}karrierterv.jpg);background-size:contain;background-repeat:no-repeat"></div></div></div>
        <div ${spcFr(2)} style="${spcPoz(450, 166, 750, 440)}"><div class="spc-card" style="height:440px;padding:16px"><div class="spc-ph" style="width:100%;height:100%;border-radius:12px;background-image:url(${PG2_K}kriteriumok.jpg);background-size:contain;background-repeat:no-repeat"></div></div></div>`),
    // 9. Az út a fiókvezetésig – idővonal, a lépések időrendben jönnek
    pg2Dia(pg2Fej(9, 'Felépítés', 'Az út a fiókvezetésig') + `
        <div class="ab" data-a="nyit" style="${spcPoz(pg2X(0), 398, pg2X(9) - pg2X(0), 6)}border-radius:3px;background:#e2e5ea"></div>
        <div class="ab" data-a="fel" style="${spcPoz(pg2X(0) - 20, 168)}font-size:18px;font-weight:700;color:#0e3a6b">2025</div>
        <div class="ab" data-a="fel" style="${spcPoz(pg2X(3) - 20, 168)}font-size:18px;font-weight:700;color:#0e3a6b">2026</div>
        ${PG2_HO.map((h, i) => `<div class="ab" data-a="fel" style="${spcPoz(pg2X(i) - 40, PG2_UT.some(u => u[0] === i && u[1] === 'lent') ? 350 : 424, 80)}--d:${(.05 * i).toFixed(2)}s;text-align:center;font-size:15px;color:#6b7788">${h}</div>
            <div class="ab" data-a="zoom" style="${spcPoz(pg2X(i) - 8, 393, 16, 16)}--d:${(.05 * i).toFixed(2)}s;border-radius:50%;background:#c9cfd8"></div>`).join('')}
        ${PG2_UT.map(([i, hol, t], n) => { const x = pg2X(i), cel = hol === 'cel', fent = hol !== 'lent', szin = hol === 'lent' ? `${PG2_P.f}` : cel ? `${PG2_P.d}` : '#0f9b8e';
            const doboz = fent ? `<div style="position:absolute;left:-75px;top:-196px;width:150px;height:76px;border-radius:14px;background:${cel ? PG2_SZIN.fvg : 'linear-gradient(120deg,#0f9b8e,#36c2a8)'};color:#fff;font-size:15px;font-weight:700;line-height:1.25;display:grid;place-items:center;text-align:center;box-shadow:0 8px 20px rgba(14,58,107,.15)">${t}</div>
                    <div style="position:absolute;left:-1.5px;top:-120px;width:3px;height:108px;background:${szin}"></div>`
                : `<div style="position:absolute;left:-1.5px;top:12px;width:3px;height:80px;background:${szin}"></div>
                    <div style="position:absolute;left:-70px;top:92px;width:140px;height:62px;border-radius:14px;background:#fff;border:2.5px solid ${szin};color:${szin};font-size:20px;font-weight:700;display:grid;place-items:center">${t}</div>`;
            return `<div ${spcFr(n + 1, 'fade')} style="${spcPoz(x, 401, 1, 1)}">${doboz}<div style="position:absolute;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;background:${szin};border:4px solid #f7f5f1;box-sizing:border-box"></div></div>`; }).join('')}
        <div ${spcFr(8)} style="${spcPoz(96, 590, 1104)}font-size:16px;color:#6b7788">ES = egység. Ha később kezdesz (pl. júliusban), a lépések ugyanígy, eltolva követik egymást.</div>`)
];
// ---- Bedolgozás 2026 · PG 3 (37–42. dia) – újraépítve, a Starter PG vázában, magenta fejezetszínnel ----
const PG3_K = 'prezi/bedolgozas/pg3/';
// a fejezet színe egy helyen (mint a PG2_P): f = fő, k = átmenet közepe, s/d/dd = sötétebbek, v/vv = világosabbak, a = árnyék
const PG3_P = { f: '#d62f7f', k: '#8a3a86', s: '#b8236b', d: '#9c1d5c', dd: '#7d174b', v: '#e6609f', vv: '#f39cc4', a: 'rgba(184,35,107,' };
const pg3Fej = (n, eb, cim) => spcFej(n, eb, cim).replace('Starter PG · ' + n + ' / 7', 'PG 3 · ' + n + ' / 6');
const pg3Dia = (h, j) => ({ t: 'html', j: j || '', h: `<div class="spc" style="--spc-sav:linear-gradient(180deg,#0e3a6b 0,${PG3_P.k} 55%,${PG3_P.f} 100%);--spc-szin:${PG3_P.f}">${h}</div>` });
const pg3Gr = (a, b, sz) => `linear-gradient(${sz || 120}deg,${a},${b})`;
// tölcsér: soronként szélesedő → keskenyedő sávok, mellette az eredmény
const pg3Tolcser = (sorok, eredmeny, eredHatter) => sorok.map(([n, t, h], i) => `
        <div ${spcFr(i + 1, 'zoom')} style="${spcPoz(96 + i * 46, 180 + i * 82, 720 - i * 92, 68)}"><div style="height:68px;border-radius:16px;background:${h};color:#fff;display:flex;align-items:baseline;justify-content:center;gap:10px;padding-top:14px;box-shadow:0 8px 20px rgba(14,58,107,.1)">
            <span style="font-size:30px;font-weight:700">${n}</span><span style="font-size:20px;opacity:.95">${t}</span></div></div>`).join('') + `
        <svg ${spcFr(sorok.length + 1, 'bal')} style="${spcPoz(850, 345)}" width="60" height="44" viewBox="0 0 60 44"><path d="M4 22h46M34 6l16 16-16 16" fill="none" stroke="#c9cfd8" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <div ${spcFr(sorok.length + 1, 'zoom')} style="${spcPoz(940, 220, 260, 290)}"><div style="height:290px;border-radius:26px;background:${eredHatter};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 16px 34px rgba(14,58,107,.2)">
            <div style="font-size:13px;font-weight:700;letter-spacing:.14em;opacity:.85">EREDMÉNY</div><div style="font-size:44px;font-weight:700;margin-top:34px">${eredmeny}</div><div style="font-size:22px;opacity:.9;margin-top:6px">Ft</div></div></div>`;
const pg3Hajo = szin => `<svg width="70" height="66" viewBox="0 0 70 66"><path d="M34 4v38H8z" fill="${szin}"/><path d="M38 12v30h20z" fill="${szin}"/><path d="M4 48h62l-6 8H10z" fill="${szin}"/><path d="M4 62c6-4 10-4 16 0s10 4 16 0 10-4 16 0 10 4 16 0" fill="none" stroke="${szin}" stroke-width="3" stroke-linecap="round"/></svg>`;
const PG3_DIAK = [
    // 1. Címdia
    pg3Dia(`<div class="ab" style="${spcPoz(0, 0, 420, 720)}background:linear-gradient(160deg,#0e3a6b 0,${PG3_P.k} 60%,${PG3_P.f} 100%)"></div>
        <div class="ab" data-a="zoom" style="${spcPoz(250, 110, 500, 500)}border-radius:50%;padding:14px;background:#f7f5f1"><div class="spc-ph" style="width:100%;height:100%;border-radius:50%;background-image:url(${PG3_K}portre.jpg);background-position:center 30%"></div></div>
        <div class="ab" style="${spcPoz(56, 60)}font-size:14px;font-weight:600;letter-spacing:.14em;color:rgba(255,255,255,.75)">BEDOLGOZÁS 2026</div>
        <div class="ab" style="left:56px;bottom:50px">${spcLogo('#fff', 60)}</div>
        <div class="ab" data-a="fel" style="${spcPoz(810, 150)}font-size:14px;font-weight:600;letter-spacing:.14em;color:${PG3_P.f}">6. FEJEZET</div>
        <div class="ab" data-a="fel" style="${spcPoz(806, 176)}--d:.1s;font-size:76px;font-weight:700;color:#0e3a6b;line-height:1;letter-spacing:-.02em;white-space:nowrap">PG 3</div>
        <div class="ab spc-muted" data-a="fel" style="${spcPoz(810, 270)}--d:.2s;font-size:19px">BD Judik Igazgatóság</div>
        ${[['csoport', 'Ügyfélkör', 'k1'], ['tanacs', 'Ajánlás', 'k2'], ['korte', 'Megoldás', '']].map(([k, t, c], i) =>
            `<div ${spcFr(i + 1)} style="${spcPoz(810, 340 + i * 60)}"><div class="spc-sor" style="font-size:21px;font-weight:600"><span class="spc-ic${c ? ' spc-' + c : ''}" style="width:46px;height:46px;border-radius:15px;${c ? '' : `background:${pg3Gr(PG3_P.dd, PG3_P.f, 135)}`}">${spcIc(k, 22)}</span>${t}</div></div>`).join('')}`),
    // 2. Ügyfélkör – koncentrikus körök
    pg3Dia(pg3Fej(2, 'Ügyfélkör', 'Ügyfélkör') + `
        <div ${spcFr(1, 'zoom')} style="${spcPoz(110, 160, 440, 440)}">${[[440, PG3_P.vv], [340, PG3_P.s], [250, PG3_P.vv], [164, PG3_P.s]].map(([d, h], i) =>
            `<div style="position:absolute;left:${(440 - d) / 2}px;top:${(440 - d) / 2}px;width:${d}px;height:${d}px;border-radius:50%;background:${h};border:3px solid #f7f5f1;box-sizing:border-box"></div>`).join('')}
            <div style="position:absolute;left:175px;top:175px;width:90px;height:90px;border-radius:50%;background:#fff;display:grid;place-items:center;text-align:center;font-size:14px;font-weight:700;color:${PG3_P.s};line-height:1.15">Ügyfél-<br>kör</div>
            ${[[1, 280, '#fff'], [2, 318, PG3_P.d], [3, 362, '#fff'], [4, 405, PG3_P.d]].map(([n, y, c]) => `<div style="position:absolute;left:205px;top:${y - 10}px;width:30px;text-align:center;font-size:16px;font-weight:700;color:${c}">${n}</div>`).join('')}</div>
        <div ${spcFr(2)} style="${spcPoz(610, 196, 330)}">${['Család / barátok', 'Közeli ismerős', 'Távoli ismerős', 'Ismerős'].map((t, i) =>
            `<div class="spc-sor" style="height:72px;font-size:21px;font-weight:500"><span style="width:44px;height:44px;border-radius:50%;flex:none;display:grid;place-items:center;font-size:17px;font-weight:700;background:${i % 2 ? PG3_P.vv : PG3_P.s};color:${i % 2 ? PG3_P.d : '#fff'}">${i + 1}</span>${t}</div>`).join('')}</div>
        <div ${spcFr(3, 'jobb')} style="${spcPoz(960, 180, 240, 190)}"><div style="height:190px;border-radius:24px;background:${pg3Gr(PG3_P.dd, PG3_P.f, 150)};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 14px 30px ${PG3_P.a}.3)">
            <div style="font-size:58px;font-weight:700;line-height:1">25 db</div><div style="font-size:21px;margin-top:12px;opacity:.95">ügyfél</div></div></div>
        <div ${spcFr(4, 'jobb')} style="${spcPoz(960, 394, 240, 190)}"><div style="height:190px;border-radius:24px;background:${pg3Gr('#0e3a6b', '#1b6aa8', 150)};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 14px 30px rgba(14,58,107,.25)">
            <div style="font-size:58px;font-weight:700;line-height:1">5 db</div><div style="font-size:21px;margin-top:12px;opacity:.95">ajánlás</div></div></div>`),
    // 3. Az ügyfélkör ereje – tölcsér
    pg3Dia(pg3Fej(3, 'Ügyfélkör', 'Az ügyfélkör ereje') + pg3Tolcser([['500', 'ismerős', pg3Gr('#0e3a6b', '#1b6aa8')], ['300', 'ügyfél', pg3Gr(PG3_P.dd, PG3_P.k)],
        ['100', 'elemzés', pg3Gr(PG3_P.d, PG3_P.s)], ['50', 'tanácsadás', pg3Gr(PG3_P.s, PG3_P.f)], ['25', 'szerződés', pg3Gr(PG3_P.v, PG3_P.vv)]], '1.062.500', pg3Gr(PG3_P.dd, PG3_P.f, 150))),
    // 4. Az ajánlás ereje – tölcsér
    pg3Dia(pg3Fej(4, 'Ajánlás', 'Az ajánlás ereje') + pg3Tolcser([['100', 'elemzés', pg3Gr('#0e3a6b', '#1b6aa8')], ['300', 'ajánlás', pg3Gr(PG3_P.dd, PG3_P.k)],
        ['100', 'elemzés', pg3Gr(PG3_P.d, PG3_P.s)], ['50', 'tanácsadás', pg3Gr(PG3_P.s, PG3_P.f)], ['25', 'szerződés', pg3Gr(PG3_P.v, PG3_P.vv)]], '1.800.500', pg3Gr('#0e3a6b', '#1b6aa8', 150))),
    // 5. Út a Kincses Szigetre – hullámzó és egyenletes út
    pg3Dia(pg3Fej(5, 'Megoldás', 'Út a Kincses Szigetre') + `
        <div ${spcFr(3, 'zoom')} style="${spcPoz(940, 250, 260, 260)}"><div style="height:260px;border-radius:50%;background:${pg3Gr('#0e3a6b', '#1b6aa8', 150)};color:#fff;display:grid;place-items:center;text-align:center;font-size:32px;font-weight:700;line-height:1.2;box-shadow:0 16px 34px rgba(14,58,107,.25)">Kincses<br>Sziget</div></div>
        <div ${spcFr(1, 'wbal')} style="${spcPoz(96, 186, 840, 150)}">
            <div style="position:absolute;left:0;top:30px">${pg3Hajo('#0e3a6b')}</div>
            <div style="position:absolute;left:90px;top:0;font-size:18px;font-weight:700;color:${PG3_P.f}">Hullámzó út</div>
            <svg style="position:absolute;left:84px;top:22px" width="760" height="130" viewBox="0 0 760 130"><path d="M6 60 C 60 0, 120 0, 170 60 S 290 130, 350 60 S 470 -10, 530 60 S 660 128, 750 92" fill="none" stroke="${PG3_P.f}" stroke-width="6" stroke-linecap="round"/></svg></div>
        <div ${spcFr(2, 'wbal')} style="${spcPoz(96, 400, 840, 140)}">
            <div style="position:absolute;left:0;top:40px">${pg3Hajo('#0e3a6b')}</div>
            <svg style="position:absolute;left:84px;top:0" width="760" height="90" viewBox="0 0 760 90"><path d="M6 76 L 750 10" fill="none" stroke="#0f9b8e" stroke-width="6" stroke-linecap="round"/></svg>
            <div style="position:absolute;left:90px;top:96px;font-size:18px;font-weight:700;color:#0f9b8e">Egyenletes út</div></div>`),
    // 6. 10 perces füzet
    pg3Dia(pg3Fej(6, 'Megoldás', '10 perces füzet') + `
        <div ${spcFr(1)} style="${spcPoz(96, 166, 460, 440)}"><div class="spc-card" style="height:440px;padding:22px;display:flex;justify-content:center"><div class="spc-ph" style="width:280px;height:396px;border-radius:10px;background-image:url(${PG3_K}fuzet.jpg);box-shadow:0 10px 24px rgba(14,58,107,.18)"></div></div></div>
        <div ${spcFr(2)} style="${spcPoz(640, 250, 560)}"><span class="spc-ic" style="width:84px;height:84px;border-radius:26px;background:${pg3Gr(PG3_P.dd, PG3_P.f, 135)}">${spcIc('stopper', 40)}</span>
            <div style="font-size:56px;font-weight:700;color:#0e3a6b;margin-top:30px;line-height:1.1">10 perces füzet</div></div>`)
];
// újraépítve: Starter PG (15–21.), Relikvia (22–25.), PG 2 (28–36.), PG 3 (37–42.); a többi még a Keynote-képekből
const BED_UJ = { 15: SPC_DIAK, 22: REL_DIAK, 28: PG2_DIAK, 37: PG3_DIAK };
const BED_DIAK = Array.from({ length: 46 }, (_, x) => { for(const [k, l] of Object.entries(BED_UJ)) if(x + 1 >= +k && x + 1 < +k + l.length) return l[x + 1 - k];
    return { t: 'html', j: BED_JEGYZET[x + 1] || '', h: bedDiaHtml(x + 1) }; });
// ===== „Gyermekjövő” – gyermek-megtakarítás (a Kőrös Gábor-féle Generali PPT-ből, a Bedolgozás 2026 dizájnjával újraépítve) =====
const GYJ_K = 'prezi/gyermek/';
const GYJ_P = { f: '#3a9d4c', k: '#2f8a7a', s: '#2d7f3c', d: '#236533', v: '#7cc46f', vv: '#d7efcf', a: 'rgba(58,157,76,' };
const GYJ_DB = 18;
const gyjFej = (n, eb, cim) => `<div class="ab spc-strip"></div><div class="ab spc-num">${String(n).padStart(2, '0')}</div>
    <div class="ab spc-eb" data-a="fel"><b></b>${eb}</div><div class="ab spc-tt" data-a="fel" style="--d:.08s">${cim}</div>
    <div class="ab spc-lg">${spcLogo('#0e3a6b', 46)}</div><div class="ab spc-pgn">Gyermekjövő · ${n} / ${GYJ_DB}</div>`;
const gyjDia = (h, j) => ({ t: 'html', j: j || '', h: `<div class="spc" style="--spc-sav:linear-gradient(180deg,#0e3a6b 0,${GYJ_P.k} 55%,${GYJ_P.f} 100%);--spc-szin:${GYJ_P.f}">${h}</div>` });
const gyjGr = (a, b, sz) => `linear-gradient(${sz || 135}deg,${a},${b})`;
const GYJ_ZOLD = gyjGr(GYJ_P.d, GYJ_P.v), GYJ_KEK = gyjGr('#0e3a6b', '#1b6aa8'), GYJ_PINK = gyjGr('#c2185b', '#e2007a');
// nagy, kiemelt szám egy színes dobozban
const gyjDoboz = (l, t, w, h, hatter, szam, al, k, meret) => `<div ${spcFr(k, 'zoom')} style="${spcPoz(l, t, w, h)}"><div style="height:${h}px;border-radius:26px;background:${hatter};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 20px;box-shadow:0 16px 34px rgba(14,58,107,.2)">
    <div style="font-size:${meret || 52}px;font-weight:700;line-height:1.05;letter-spacing:-.01em">${szam}</div>${al ? `<div style="font-size:19px;margin-top:12px;opacity:.95;line-height:1.3">${al}</div>` : ''}</div></div>`;
// számozott hátrány-/előny-kártyák két oszlopban
const gyjPontok = (lista, szin, ikon) => lista.map(([c, s], i) => `<div ${spcFr(i + 1)} style="${spcPoz(96 + (i % 2) * 552, 168 + Math.floor(i / 2) * 156, 532, 140)}"><div class="spc-card" style="height:140px;padding:20px 24px;display:flex;gap:18px;align-items:flex-start">
    <span class="spc-ic" style="width:46px;height:46px;border-radius:15px;background:${szin}">${ikon ? spcIc(ikon, 22) : `<b style="font-size:19px">${i + 1}</b>`}</span>
    <div><div style="font-size:20px;font-weight:700;color:#0e3a6b;line-height:1.2">${c}</div><div class="spc-muted" style="font-size:14.5px;line-height:1.42;margin-top:6px">${s}</div></div></div></div>`).join('');
// fánk: saját befizetés / hozam aránya
const gyjFank = (saj, hoz) => { const r = 70, k = 2 * Math.PI * r, p = saj / (saj + hoz);
    return `<svg width="200" height="200" viewBox="0 0 200 200"><circle cx="100" cy="100" r="${r}" fill="none" stroke="${GYJ_P.f}" stroke-width="34"/>
        <circle cx="100" cy="100" r="${r}" fill="none" stroke="#0e3a6b" stroke-width="34" stroke-dasharray="${(k * p).toFixed(1)} ${k.toFixed(1)}" transform="rotate(-90 100 100)"/></svg>`; };
const gyjBabaKalk = (havi, ossz, saj, hoz) => gyjDia(gyjFej(havi === '15.000' ? 6 : 7, 'Babakötvény', `Babakötvény – ${havi} Ft/hó, 0 éves kortól`) + `
    <div ${spcFr(1)} style="${spcPoz(96, 176, 560, 400)}"><div class="spc-card" style="height:400px;padding:34px 36px;display:flex;flex-direction:column">
        <div class="spc-muted" style="font-size:15px;text-transform:uppercase;letter-spacing:.08em;font-weight:600">Gyorselemzés</div>
        <div style="font-size:22px;color:#0e3a6b;font-weight:600;margin-top:14px;line-height:1.4">5,5%-os tényleges hozammal* kalkulálva, 18 éves korig körülbelül ennyi lesz a teljes megtakarítás:</div>
        <div style="margin-top:auto;font-size:64px;font-weight:700;color:${GYJ_P.f};line-height:1;letter-spacing:-.02em">${ossz} Ft</div>
        <div class="spc-muted" style="font-size:12.5px;margin-top:14px">* Tényleges hozam = az összes költség levonása utáni nettó hozam.</div></div></div>
    <div ${spcFr(2, 'zoom')} style="${spcPoz(690, 176, 510, 400)}"><div class="spc-card" style="height:400px;padding:30px 34px;display:flex;align-items:center;gap:30px">
        ${gyjFank(saj, hoz)}<div style="display:flex;flex-direction:column;gap:26px">
            <div><div class="spc-sor" style="gap:10px"><i style="width:14px;height:14px;border-radius:4px;background:#0e3a6b;display:inline-block"></i><span class="spc-muted" style="font-size:15px">Saját befizetés · ${String(Math.round(saj / (saj + hoz) * 1000) / 10).replace('.', ',')}%</span></div>
                <div style="font-size:30px;font-weight:700;color:#0e3a6b;margin-top:4px">${saj.toLocaleString('hu-HU').replace(/\s/g, '.')} Ft</div></div>
            <div><div class="spc-sor" style="gap:10px"><i style="width:14px;height:14px;border-radius:4px;background:${GYJ_P.f};display:inline-block"></i><span class="spc-muted" style="font-size:15px">Megtakarítás hozama · ${String(Math.round(hoz / (saj + hoz) * 1000) / 10).replace('.', ',')}%</span></div>
                <div style="font-size:30px;font-weight:700;color:${GYJ_P.f};margin-top:4px">${hoz.toLocaleString('hu-HU').replace(/\s/g, '.')} Ft</div></div></div></div></div>`,
    `${havi} Ft havonta, születéstől 18 éves korig. A teljes összeg ${ossz} Ft – ebből ennyi a saját befizetés és ennyi a hozam.`);
const GYJ_DIAK = [
    // 1. Címdia
    gyjDia(`<div class="ab" style="${spcPoz(0, 0, 420, 720)}background:linear-gradient(160deg,#0e3a6b 0,${GYJ_P.k} 60%,${GYJ_P.f} 100%)"></div>
        <div class="ab" data-a="zoom" style="${spcPoz(250, 110, 500, 500)}border-radius:50%;padding:14px;background:#f7f5f1"><div class="spc-ph" style="width:100%;height:100%;border-radius:50%;background-image:url(prezi/tervezet/cel-gyerek.jpg)"></div></div>
        <div class="ab" style="${spcPoz(56, 60)}font-size:14px;font-weight:600;letter-spacing:.14em;color:rgba(255,255,255,.75)">GYERMEK-MEGTAKARÍTÁS</div>
        <div class="ab" style="left:56px;bottom:50px">${spcLogo('#fff', 60)}</div>
        <div class="ab" data-a="fel" style="${spcPoz(810, 150)}font-size:14px;font-weight:600;letter-spacing:.14em;color:${GYJ_P.f}">SZÜLŐI FELELŐSSÉG</div>
        <div class="ab" data-a="fel" style="${spcPoz(806, 176)}--d:.1s;font-size:64px;font-weight:700;color:#0e3a6b;line-height:1;letter-spacing:-.02em;white-space:nowrap">Gyermekjövő</div>
        <div class="ab spc-muted" data-a="fel" style="${spcPoz(810, 270, 400)}--d:.2s;font-size:19px;line-height:1.45">Hogyan teremtsük elő a gyermekünk indulásához szükséges tőkét?</div>
        ${[['gyerek', 'A többletköltség'], ['reteg', 'A lehetőségek'], ['befektet', 'A legjobb út']].map(([k, t], i) =>
            `<div ${spcFr(i + 1)} style="${spcPoz(810, 380 + i * 60)}"><div class="spc-sor" style="font-size:21px;font-weight:600"><span class="spc-ic" style="width:46px;height:46px;border-radius:15px;background:${[GYJ_KEK, GYJ_ZOLD, GYJ_PINK][i]}">${spcIc(k, 22)}</span>${t}</div></div>`).join('')}`,
        'Gyermekeink jövőjének biztosítása – szülői felelősség. Végigmegyünk, mibe kerül a továbbtanulás, milyen lehetőségek vannak, és melyik hozza a legtöbbet.'),
    // 2. Szülői felelősség – a 18 év utáni többletköltség
    gyjDia(gyjFej(2, 'Többletköltség', 'Gyermekeink jövőjének biztosítása') + `
        <div ${spcFr(1, 'wbal')} style="${spcPoz(96, 176, 1104, 300)}"><svg width="1104" height="300" viewBox="0 0 1104 300">
            <path d="M20 280 H1090" stroke="#c9d3df" stroke-width="2"/><path d="M20 280 V20" stroke="#c9d3df" stroke-width="2"/>
            <path d="M20 270 C 200 250, 300 150, 420 120 S 800 90, 1090 80" fill="none" stroke="${GYJ_P.f}" stroke-width="5" stroke-linecap="round"/>
            <path d="M430 30 V280" stroke="${GYJ_P.f}" stroke-width="2" stroke-dasharray="6 6"/>
            <text x="20" y="298" font-size="15" fill="#6b7788">0</text><text x="420" y="298" font-size="15" fill="#6b7788">18</text><text x="1040" y="298" font-size="15" fill="#6b7788">22/23 év</text>
            <text x="440" y="48" font-size="15" fill="${GYJ_P.s}" font-weight="600">A gyermek 18. életévét követően a kiadások jelentősen nőnek,</text>
            <text x="440" y="68" font-size="15" fill="${GYJ_P.s}" font-weight="600">miközben a támogatások megszűnnek.</text></svg></div>
        ${[['Tandíj', '300–500 ezer Ft / félév'], ['Nyelvóra', '5–10 ezer Ft / óra'], ['Külföldi ösztöndíj', '600–800 ezer Ft / félév'], ['Albérlet', '100–200 ezer Ft / hó'],
           ['Laptop', '150–400 ezer Ft'], ['Jogosítvány', '500–700 ezer Ft'], ['Egyéb', '70–150 ezer Ft / hó']].map(([c, o], i) =>
            `<div ${spcFr(2)} style="${spcPoz(470 + (i % 4) * 182, 284 + Math.floor(i / 4) * 86, 170, 76)}--d:${(i * .06).toFixed(2)}s"><div class="spc-card" style="height:76px;padding:12px 14px"><div style="font-size:15px;font-weight:700;color:#0e3a6b">${c}</div><div class="spc-muted" style="font-size:13px;margin-top:2px">${o}</div></div></div>`).join('')}
        ${gyjDoboz(96, 500, 560, 120, GYJ_PINK, '8 – 12 millió Ft', 'többletköltség 4 év alatt', 3, 46)}`,
        'Ezekkel a költségekkel kell számolni, amikor a gyerek továbbtanul. Négy év alatt 8–12 millió forint is összejöhet.'),
    // 3. Állami ösztöndíjas vs. önköltséges
    gyjDia(gyjFej(3, 'Továbbtanulás', 'Állami ösztöndíjas vagy önköltséges?') + [
        ['Ki finanszírozza a képzést?', 'A hallgató, vagy a magyar állam téríti meg a felsőoktatási intézménynek.'],
        ['Hogyan jön létre az állami ösztöndíj?', 'Beiratkozáskor a hallgatónak vállalnia kell az ösztöndíj feltételeit – ekkor válik magyar állami ösztöndíjassá.'],
        ['Milyen kötelezettséget vállal?', 'Oklevél a képzési idő másfélszeresén belül, utána annyi félévnyi hazai munkaviszony, ahány félévet az állam finanszírozott.'],
        ['Mi történik, ha nem teljesíti?', 'A jogszabály szankciót ír elő; egyedi kérelemmel kérhető a szankció mérséklése.']].map(([c, s], i) =>
        `<div ${spcFr(i + 1)} style="${spcPoz(96 + (i % 2) * 400, 176 + Math.floor(i / 2) * 210, 380, 194)}"><div class="spc-card" style="height:194px;padding:24px 26px">
            <span class="spc-ic" style="width:40px;height:40px;border-radius:13px;background:${i % 2 ? GYJ_ZOLD : GYJ_KEK}"><b style="font-size:17px">${i + 1}</b></span>
            <div style="font-size:19px;font-weight:700;color:#0e3a6b;margin-top:14px;line-height:1.25">${c}</div><div class="spc-muted" style="font-size:14.5px;line-height:1.45;margin-top:6px">${s}</div></div></div>`).join('')
        + `<div ${spcFr(5, 'zoom')} style="${spcPoz(920, 220, 280, 280)}"><div style="height:280px;border-radius:50%;background:${GYJ_PINK};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;box-shadow:0 16px 34px rgba(226,0,122,.28)">
            <div style="font-size:56px;font-weight:700;line-height:1">16 668</div><div style="font-size:19px;margin-top:10px;line-height:1.3">fő önköltséges<br>hallgató</div></div></div>`,
        'Nem minden gyerek jut be államilag finanszírozott helyre – és az ösztöndíjnak is vannak kötelezettségei.'),
    // 4. Egyetemi tandíjak
    gyjDia(gyjFej(4, 'Továbbtanulás', 'Magyarországi egyetemek tandíjai') + `
        <div ${spcFr(1)} style="${spcPoz(96, 166, 760, 446)}"><div class="spc-card" style="height:446px;padding:10px 26px;overflow:hidden">
            <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#9aa5b4;padding:12px 0 8px;border-bottom:1px solid #eef0f3"><span>Egyetem</span><span>Tandíj 2 félévre</span></div>
            ${[['Budapesti Corvinus Egyetem (BCE)', '700 000 – 780 000 Ft'], ['Budapesti Gazdasági Egyetem (BGE)', '360 000 – 770 000 Ft'], ['Budapesti Műszaki és Gazdaságtudományi Egyetem (BME)', '650 000 – 1 000 000 Ft'],
               ['Debreceni Egyetem (DE)', '240 000 – 2 700 000 Ft'], ['Eötvös Loránd Tudományegyetem (ELTE)', '260 000 – 800 000 Ft'], ['Pécsi Tudományegyetem (PTE)', '300 000 – 2 700 000 Ft'],
               ['Semmelweis Egyetem (SE)', '550 000 – 2 700 000 Ft'], ['Szegedi Tudományegyetem (SZTE)', '300 000 – 2 700 000 Ft']].map(([e, o], i) =>
                `<div style="display:flex;justify-content:space-between;gap:20px;align-items:center;height:49px;border-bottom:${i < 7 ? '1px solid #eef0f3' : '0'};font-size:15.5px"><span style="color:#1d2a3a">${e}</span><b style="color:#0e3a6b;white-space:nowrap">${o}</b></div>`).join('')}
        </div></div>
        ${gyjDoboz(890, 166, 310, 300, GYJ_ZOLD, '1,2 – 13,5', 'millió Ft lehet a tandíj<br>a teljes képzés alatt', 2, 54)}
        <div class="ab spc-muted" style="${spcPoz(890, 488, 310)}font-size:13px">Forrás: Felvi.hu</div>`,
        'A teljes képzés alatt a tandíj 1,2 millió forinttól akár 13,5 millió forintig is terjedhet.'),
    // 5. Mi az a Babakötvény?
    gyjDia(gyjFej(5, 'Babakötvény', 'Mi az a Babakötvény?') + `
        <div ${spcFr(1, 'zoom')} style="${spcPoz(96, 190, 1104, 330)}"><div class="spc-card" style="height:330px;padding:46px 56px;display:flex;align-items:center;gap:44px">
            <span class="spc-ic" style="width:110px;height:110px;border-radius:34px;background:${GYJ_KEK}">${spcIc('gyerek', 54)}</span>
            <div style="font-size:30px;line-height:1.45;color:#1d2a3a">A <b style="color:#0e3a6b">Babakötvény</b> egy speciális állampapír 18 évnél fiatalabbak számára: gyermekcélú megtakarítás, amelynél a félretett pénz után az <b style="color:${GYJ_P.f}">állam kamatot és némi állami támogatást</b> fizet.</div></div></div>`,
        'Röviden: állampapír a gyereknek, állami kamattal és egy kis támogatással.'),
    // 6–7. Babakötvény kalkulációk
    gyjBabaKalk('15.000', '5.540.327', 3240000, 2300327),
    gyjBabaKalk('20.000', '7.387.103', 4320000, 3067103),
    // 8. Babakötvény hátrányai
    gyjDia(gyjFej(8, 'Babakötvény', 'A Babakötvény + Start-számla hátrányai') + gyjPontok([
        ['Korlátozott hozzáférés', 'A megtakarítás csak a gyermek 18 éves kora után vehető fel, korábban nem férhető hozzá.'],
        ['Csak a gyermek rendelkezhet felette', 'A megtakarítást kizárólag a nagykorú gyermek veheti fel, a szülő nem.'],
        ['Állami konstrukció', 'Teljes mértékben az állami szabályozáshoz kötött, ezért a feltételek a jövőben változhatnak.'],
        ['Alacsony állami támogatás', 'Évente legfeljebb 12 000 Ft (havonta átlagosan 1 000 Ft) – önmagában nem jelent jelentős vagyonnövekedést.'],
        ['Nincs kötelező rendszeres befizetés', 'Nem ösztönöz folyamatos megtakarításra – alkalmi, kis befizetésekkel a vagyon is jóval kisebb lesz.']], GYJ_PINK),
        'Öt dolog, amire érdemes figyelni a Babakötvénynél.'),
    // 9. Fundamenta Gyerek Lakásszámla
    gyjDia(gyjFej(9, 'Lakásszámla', 'Fundamenta Gyerek Lakásszámla') + `
        <div ${spcFr(1)} style="${spcPoz(96, 170, 520, 440)}"><div class="spc-card" style="height:440px;padding:32px 34px">
            <div style="font-size:21px;line-height:1.5;color:#1d2a3a">Lakás-előtakarékossági számla, amellyel a gyermek születése után akár azonnal elkezdhető a takarékoskodás, és <b style="color:#0e3a6b">199 hónapon (16 év 7 hónap)</b> át folytatható.</div>
            <div style="font-size:14px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${GYJ_P.f};margin-top:28px">Kiemelt lakáscélok</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 18px;margin-top:12px;font-size:16px;color:#1d2a3a">${['lakásvásárlás', 'építkezés, felújítás', 'fűtéskorszerűsítés', 'nyílászárócsere', 'beépített berendezések', 'világítótestek'].map(t => `<div class="spc-sor" style="gap:8px"><span style="color:${GYJ_P.f}">${spcIc('pipa', 18)}</span>${t}</div>`).join('')}</div></div></div>
        <div ${spcFr(2, 'zoom')} style="${spcPoz(650, 170, 550, 440)}"><div class="spc-card" style="height:440px;padding:30px 34px;display:flex;flex-direction:column">
            <div style="font-size:19px;font-weight:700;color:#0e3a6b">Hogyan épül fel?</div>
            <div style="flex:1;display:flex;gap:14px;margin-top:20px;align-items:stretch">
                <div style="flex:1;display:flex;flex-direction:column;border-radius:16px;overflow:hidden;color:#fff;font-size:15px;font-weight:600;text-align:center">
                    <div style="flex:.9;background:${GYJ_P.v};display:grid;place-items:center">bónusz</div><div style="flex:.6;background:#8b98a8;display:grid;place-items:center">betéti kamat</div><div style="flex:3;background:#1d2a3a;display:grid;place-items:center">saját<br>megtakarítás</div></div>
                <div style="flex:1;border-radius:16px;background:${GYJ_PINK};color:#fff;display:grid;place-items:center;text-align:center;font-size:16px;font-weight:600;padding:10px">lakáskölcsön<br>(THM: 5,86%)</div></div>
            <div style="margin-top:14px;text-align:center;font-weight:700;color:#0e3a6b;font-size:16px;border-top:3px solid #0e3a6b;padding-top:8px">szerződéses összeg</div></div></div>`,
        'A Fundamenta gyerekszámla lakáscélra gyűjt: a saját megtakarításhoz kamat és bónusz jön, a többit lakáskölcsönként kapja meg.'),
    // 10. Fundamenta – minimum díj
    gyjDia(gyjFej(10, 'Lakásszámla', 'Fundamenta – 20.000 Ft havi díjjal') + `
        ${gyjDoboz(96, 200, 520, 330, GYJ_PINK, '20.000 Ft', 'a megtakarítás minimum havi díja!', 1, 76)}
        <div ${spcFr(2)} style="${spcPoz(660, 200, 540, 330)}"><div class="spc-card" style="height:330px;padding:38px 40px;display:flex;flex-direction:column;justify-content:center">
            <div class="spc-muted" style="font-size:15px;text-transform:uppercase;letter-spacing:.08em;font-weight:600">Szerződéses összeg</div>
            <div style="font-size:66px;font-weight:700;color:#0e3a6b;line-height:1.05;margin-top:10px">10 000 000 Ft</div>
            <div class="spc-muted" style="font-size:16px;margin-top:14px;line-height:1.45">teljes megtakarítás + felvehető lakáskölcsön</div></div></div>`,
        'Fontos: a Fundamenta gyerekszámla legalacsonyabb havi díja 20.000 forint.'),
    // 11. Fundamenta – kalkuláció
    gyjDia(gyjFej(11, 'Lakásszámla', 'Gyerekszámla kalkuláció – 20.000 Ft/hó') + `
        <div ${spcFr(1)} style="${spcPoz(96, 166, 720, 450)}"><div class="spc-card" style="height:450px;padding:20px 32px">
            ${[['Szerződéses összeg', '10 000 000 Ft', 1], ['Összes saját befizetés', '5 207 388 Ft', 1], ['Havi megtakarítás', '20 000 Ft'], ['Számlanyitási díj (a szerződéses összeg 1%-a)', '100 000 Ft'], ['Havi számlavezetési díj', '192 Ft'],
               ['Betéti kamat a befizetés után', '33 887 Ft'], ['Megtakarítási bónusz', '1 193 885 Ft'], ['EBKM megtakarítási bónusszal', '2,64 %'], ['Lejáratkor igényelhető lakáshitel', '4 792 612 Ft', 1], ['Havi fix törlesztőrészlet · 176 hónap · THM 5,86%', '40 000 Ft']].map(([c, o, f], i) =>
                `<div style="display:flex;justify-content:space-between;gap:20px;align-items:center;height:41px;border-bottom:${i < 9 ? '1px solid #eef0f3' : '0'};font-size:${f ? 17 : 15}px;${f ? 'font-weight:700;color:#0e3a6b' : 'color:#4a5668'}"><span>${c}</span><span style="white-space:nowrap">${o}</span></div>`).join('')}</div></div>
        ${gyjDoboz(850, 166, 350, 216, GYJ_ZOLD, '5,2 M Ft', 'összes saját befizetés', 2, 50)}
        ${gyjDoboz(850, 400, 350, 216, GYJ_PINK, 'csak lakásra', 'a pénz kötött célra használható fel', 3, 38)}`,
        'Ennyit fizetünk be, ennyi a kamat és a bónusz – és a végén lakáscélra használható fel.'),
    // 12. Fundamenta hátrányai
    gyjDia(gyjFej(12, 'Lakásszámla', 'A Fundamenta gyerekszámla hátrányai') + gyjPontok([
        ['Kötött felhasználás', 'Kizárólag lakáscélra (vásárlás, építés, felújítás, bővítés, korszerűsítés, hitel-önerő), dokumentumokkal igazolva.'],
        ['Magas induló költség', 'A szerződéses összeg 1%-a számlanyitási díj – a szerződés méretétől függően jelentős egyszeri kiadás.'],
        ['Korlátozott rugalmasság', 'A futamidő alatt nem lehet szabadon hozzáférni, váratlan helyzetben sem használható fel tetszőlegesen.'],
        ['Rendszeres befizetési kötelezettség', 'A vállalt havi befizetést folyamatosan teljesíteni kell – jövedelemcsökkenéskor kevésbé rugalmas.'],
        ['Nincs állami támogatás', 'A korábbi lakástakarékokkal ellentétben már nem jár hozzá állami támogatás.']], GYJ_PINK),
        'A lakásszámla öt hátránya – főleg a kötött felhasználás és a rugalmatlanság.'),
    // 13. Miből finanszírozzam?
    gyjDia(gyjFej(13, 'Állami támogatás', 'Miből finanszírozzam a többletköltséget?') + `
        <div ${spcFr(1, 'wbal')} style="${spcPoz(96, 176, 600, 420)}"><div class="spc-card" style="height:420px;padding:28px 30px;display:flex;gap:22px;align-items:flex-end">
            <div style="flex:1;display:flex;flex-direction:column;gap:10px;align-items:stretch">
                <div style="text-align:center;font-size:26px;font-weight:700;color:#0e3a6b">399 600 Ft<div class="spc-muted" style="font-size:14px;font-weight:500">/ év / gyermek*</div></div>
                <div style="height:120px;border-radius:14px;background:${GYJ_PINK};color:#fff;display:grid;place-items:center;text-align:center;font-weight:700;font-size:16px">Családi<br>adókedvezmény<br>480 000 Ft**</div>
                <div style="height:96px;border-radius:14px;background:${GYJ_KEK};color:#fff;display:grid;place-items:center;text-align:center;font-weight:700;font-size:16px">Családi pótlék<br>319 200 Ft**</div>
                <div style="text-align:center;font-size:15px;font-weight:700;color:#6b7788;border-top:3px solid #c9d3df;padding-top:8px">0 – 18 év</div></div>
            <div style="flex:1;display:flex;flex-direction:column;gap:10px;align-items:stretch">
                <div style="text-align:center;font-size:26px;font-weight:700;color:${GYJ_P.f}">0 Ft<div class="spc-muted" style="font-size:14px;font-weight:500">/ év / gyermek</div></div>
                <div style="height:226px;border-radius:14px;border:3px dashed #c9d3df;display:grid;place-items:center;font-size:90px;font-weight:700;color:#c9d3df">0</div>
                <div style="text-align:center;font-size:15px;font-weight:700;color:#6b7788;border-top:3px solid #c9d3df;padding-top:8px">18 év után</div></div></div></div>
        ${gyjDoboz(730, 176, 470, 300, GYJ_ZOLD, 'Nem jár', 'a családi pótlék és a családi adókedvezmény a felsőfokú tanulmányokat végző gyermek után', 2, 56)}
        <div class="ab spc-muted" style="${spcPoz(730, 500, 470)}font-size:12.5px;line-height:1.5">* 2 gyermekes családoknál az 1 gyermekre jutó, évente igénybe vehető állami támogatás összértéke.<br>** 2 gyermekes családokra vonatkozik, éves összegben.</div>`,
        'Pont akkor szűnik meg a családi pótlék és az adókedvezmény, amikor a legtöbb pénz kell. Ezt az összeget érdemes most félretenni.'),
    // 14. Időben elkezdett megtakarítás
    gyjDia(gyjFej(14, 'Kamatos kamat', 'Nem éri meg halogatni!') + `
        <div ${spcFr(1, 'wbal')} style="${spcPoz(96, 166, 720, 300)}"><div class="spc-card" style="height:300px;padding:18px 20px"><svg width="680" height="264" viewBox="0 0 680 264">
            ${[0, 1, 2, 3, 4, 5].map(i => `<path d="M60 ${230 - i * 42} H670" stroke="#eef0f3"/><text x="52" y="${234 - i * 42}" font-size="12" fill="#9aa5b4" text-anchor="end">${i * 5} M</text>`).join('')}
            ${[0, 5, 10, 15, 20, 25, 30].map(e => `<text x="${60 + e * 20}" y="254" font-size="12" fill="#9aa5b4" text-anchor="middle">${e}</text>`).join('')}
            <path d="M60 230 C 200 200, 360 150, 460 110 S 600 30, 660 32 L 660 170 L 60 230 Z" fill="${GYJ_P.a}.14)"/>
            <path d="M60 230 C 200 200, 360 150, 460 110 S 600 30, 660 32" fill="none" stroke="${GYJ_P.f}" stroke-width="4" stroke-linecap="round"/>
            <path d="M60 230 L 660 170" fill="none" stroke="#0e3a6b" stroke-width="4" stroke-linecap="round"/>
            <text x="300" y="150" font-size="14" font-weight="700" fill="${GYJ_P.s}">Felhalmozott tőke</text><text x="420" y="214" font-size="14" font-weight="700" fill="#0e3a6b">Befizetett összeg</text></svg></div></div>
        ${gyjDoboz(850, 166, 350, 140, GYJ_ZOLD, '23 521 297 Ft', 'felhalmozott tőke 30 év alatt', 2, 38)}
        ${gyjDoboz(850, 326, 350, 140, GYJ_KEK, '+ 16 321 297 Ft', 'a kamatos kamat hatása', 3, 36)}
        <div ${spcFr(4)} style="${spcPoz(96, 486, 1104, 130)}"><div class="spc-card" style="height:130px;padding:16px 24px">
            <div style="display:grid;grid-template-columns:150px repeat(5, 1fr);gap:6px;font-size:15px;text-align:center;align-items:center">
                <span class="spc-muted" style="text-align:left;font-size:13px">20 000 Ft/hó · 7%</span>${[10, 15, 20, 25, 30].map(e => `<b style="color:#0e3a6b">${e} év</b>`).join('')}
                <span style="text-align:left;font-weight:700;color:${GYJ_P.f}">Felhalmozott</span>${['3 440 378', '6 257 276', '10 208 121', '15 749 386', '23 521 297'].map(v => `<b style="color:${GYJ_P.f}">${v} Ft</b>`).join('')}
                <span style="text-align:left;font-weight:700;color:#0e3a6b">Befizetett</span>${['2 400 000', '3 600 000', '4 800 000', '6 000 000', '7 200 000'].map(v => `<span style="color:#0e3a6b">${v} Ft</span>`).join('')}</div>
            <div class="spc-muted" style="font-size:11.5px;margin-top:8px">Az ábra szemléltető jellegű, 7%-os éves befektetési eredményt feltételez, és nem kapcsolódik termékhez.</div></div></div>`,
        'Minél korábban kezdünk, annál kisebb havi összegből épül fel a szükséges tőke – a kamatos kamat a második évtizedben gyorsul fel igazán.'),
    // 15. Generali Kabala számokban
    gyjDia(gyjFej(15, 'Generali Kabala', 'Kabala számokban – 20.000 Ft/hó, 18 év') + `
        <div ${spcFr(1)} style="${spcPoz(96, 166, 720, 450)}"><div class="spc-card" style="height:450px;padding:18px"><div class="spc-ph" style="width:100%;height:100%;border-radius:14px;background-image:url(${GYJ_K}kabala-tabla.jpg);background-size:contain;background-repeat:no-repeat;background-color:#fff"></div></div></div>
        ${gyjDoboz(850, 166, 350, 216, GYJ_ZOLD, '9.430.981 Ft', 'a 18. év végén<br>(szerz. folyó + eseti)', 2, 42)}
        <div ${spcFr(3)} style="${spcPoz(850, 400, 350, 216)}"><div class="spc-card" style="height:216px;padding:24px 26px;display:flex;flex-direction:column;justify-content:center;gap:12px">
            <div><div class="spc-muted" style="font-size:13px">Szerződés folyó értéke</div><div style="font-size:24px;font-weight:700;color:#0e3a6b">8 411 961 Ft</div></div>
            <div><div class="spc-muted" style="font-size:13px">Eseti értéke</div><div style="font-size:24px;font-weight:700;color:#0e3a6b">1 019 020 Ft</div></div></div></div>`,
        'A Kabala számlaalakulása évről évre: a 18. év végére 9,43 millió forint.'),
    // 16. Generali Kabala – bónuszok
    gyjDia(gyjFej(16, 'Generali Kabala', 'Kabala – bónuszok') + [
        ['Díjarányos bónusz', 'Évi 240 000 Ft díjtól: 1,5% · 300 000 Ft-tól 2,5% · 480 000 Ft-tól 3% · 650 000 Ft-tól 5% bónusz, rendszeres díjként jóváírva.', GYJ_ZOLD, 'csillag'],
        ['Kabala hűségjóváírás', 'A 10. évben 8%, a 15. évben 36%, a 20. évben 56% – a rendszeres megtakarítás éves díjainak számtani átlaga alapján.', GYJ_KEK, 'lepcso'],
        ['Hűségprémium', 'A 4. évtől a rendszeres díj 10%-a a Hűségszámlára kerül, és hozzáadásra kerül annak 35%-a.', 'linear-gradient(135deg,#5b6675,#8b98a8)', 'kulcs'],
        ['Vagyonarányos bónusz', 'A 16. évtől: 16–19 éves tartamnál 0,2%; legalább 20 éves tartamnál a 15–19. évben 0,5%, a 20. évtől 0,7%.', GYJ_PINK, 'befektet']].map(([c, s, h, ik], i) =>
        `<div ${spcFr(i + 1)} style="${spcPoz(96 + (i % 2) * 552, 170 + Math.floor(i / 2) * 222, 532, 204)}"><div class="spc-card" style="height:204px;padding:26px 28px">
            <div class="spc-sor" style="gap:14px"><span class="spc-ic" style="width:50px;height:50px;border-radius:16px;background:${h}">${spcIc(ik, 24)}</span><div style="font-size:22px;font-weight:700;color:#0e3a6b">${c}</div></div>
            <div class="spc-muted" style="font-size:15.5px;line-height:1.5;margin-top:14px">${s}</div></div></div>`).join(''),
        'Négy bónusz növeli a megtakarítást – ezek miatt nő meg a vége a többi lehetőséghez képest.'),
    // 17. Előnyök
    gyjDia(gyjFej(17, 'Generali Kabala', 'Előnyök gyermek-megtakarításhoz') + gyjPontok([
        ['Szabad felhasználás', 'Lejáratkor bármilyen célra: tanulmányok, lakás, vállalkozás, jogosítvány stb.'],
        ['Magas hozampotenciál', 'Hosszú távon, befektetési eszközalapok segítségével.'],
        ['Rendszeres és eseti befizetés', 'A megtakarítás rugalmasan növelhető.'],
        ['Az élethelyzethez igazítható', 'A díj emelhető, csökkenthető, akár átmenetileg szüneteltethető.'],
        ['Egyedülálló, komplex védelem', 'Haláleseti, rokkantsági és keresőképtelenségi díjátvállalás – így a cél váratlan helyzetben is nagyobb eséllyel valósul meg.']], GYJ_ZOLD, 'pipa'),
        'A Kabala nemcsak többet hoz, hanem rugalmasabb is, és védelmet is ad a családnak.'),
    // 18. Összegzés
    gyjDia(gyjFej(18, 'Összegzés', '18 év, havi 20.000 Ft – mennyi lesz a végén?') + [
        ['Fundamenta', 5207388, '5.207.388 Ft', '#8b98a8', 'csak lakáscélra'], ['Babakötvény', 7387103, '7.387.103 Ft', '#5b7fae', 'csak a gyermek veheti fel'], ['Generali Kabala UL', 9430981, '9.430.981 Ft', GYJ_ZOLD, 'szabad felhasználás + védelem']].map(([n, v, sz, h, al], i) => {
            const mag = Math.round(v / 9430981 * 330);
            return `<div ${spcFr(i + 1, 'fel')} style="${spcPoz(150 + i * 340, 180, 300, 440)}"><div style="height:440px;display:flex;flex-direction:column;justify-content:flex-end;align-items:stretch;text-align:center">
                <div style="font-size:${i === 2 ? 34 : 28}px;font-weight:700;color:${i === 2 ? GYJ_P.s : '#0e3a6b'}">${sz}</div>
                <div style="height:${mag}px;margin-top:10px;border-radius:22px 22px 8px 8px;background:${h};${i === 2 ? `box-shadow:0 16px 34px ${GYJ_P.a}.35)` : ''};display:flex;align-items:flex-end;justify-content:center;padding-bottom:18px;color:#fff;font-size:15px;font-weight:600">${al}</div>
                <div style="font-size:20px;font-weight:700;color:#0e3a6b;margin-top:12px">${n}${i === 2 ? ' ✓' : ''}</div></div></div>`; }).join(''),
        'Ugyanannyi befizetésből: Fundamenta 5,2 millió, Babakötvény 7,4 millió, Generali Kabala 9,4 millió forint – és a Kabala szabadon felhasználható.'),
];
// ===== „Felvételi 2026 – Vállalati működés bemutató” (a Keynote-anyagból, a Bedolgozás 2026 dizájnjával újraépítve) =====
const FLV_K = 'prezi/felveteli/';
const FLV_P = { f: '#0a9fd8', k: '#1677b8', d: '#0b5f9a', v: '#5cc8ef', vv: '#d6f1fb', a: 'rgba(10,159,216,' };
const FLV_DB = 19;
const flvFej = (n, eb, cim) => `<div class="ab spc-strip"></div><div class="ab spc-num">${String(n).padStart(2, '0')}</div>
    <div class="ab spc-eb" data-a="fel"><b></b>${eb}</div><div class="ab spc-tt" data-a="fel" style="--d:.08s">${cim}</div>
    <div class="ab spc-lg">${spcLogo('#0e3a6b', 46)}</div><div class="ab spc-pgn">Felvételi · ${n} / ${FLV_DB}</div>`;
const flvDia = (h, j) => ({ t: 'html', j: j || '', h: `<div class="spc" style="--spc-sav:linear-gradient(180deg,#0e3a6b 0,${FLV_P.k} 55%,${FLV_P.f} 100%);--spc-szin:${FLV_P.f}">${h}</div>` });
const FLV_KEK = 'linear-gradient(135deg,#0e3a6b,#1b6aa8)', FLV_CIAN = `linear-gradient(135deg,${FLV_P.d},${FLV_P.f})`, FLV_ZOLD = 'linear-gradient(135deg,#0f9b8e,#36c2a8)', FLV_PINK = 'linear-gradient(135deg,#c2185b,#e2007a)';
const flvDoboz = (l, t, w, h, hatter, szam, al, k, meret) => `<div ${spcFr(k, 'zoom')} style="${spcPoz(l, t, w, h)}"><div style="height:${h}px;border-radius:26px;background:${hatter};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 20px;box-shadow:0 16px 34px rgba(14,58,107,.2)">
    <div style="font-size:${meret || 52}px;font-weight:700;line-height:1.05;letter-spacing:-.01em">${szam}</div>${al ? `<div style="font-size:18px;margin-top:10px;opacity:.95;line-height:1.3">${al}</div>` : ''}</div></div>`;
const flvKartya = (l, t, w, h, k, belso) => `<div ${spcFr(k)} style="${spcPoz(l, t, w, h)}"><div class="spc-card" style="height:${h}px;padding:24px 26px">${belso}</div></div>`;
const flvKor = (l, t, d, kep, k) => `<div ${spcFr(k, 'zoom')} style="${spcPoz(l, t, d, d)}"><div style="width:${d}px;height:${d}px;border-radius:50%;padding:10px;background:${FLV_CIAN}"><div class="spc-ph" style="width:100%;height:100%;border-radius:50%;background-image:url(${kep})"></div></div></div>`;
// 2019 → 2020 kulcsszám-sor (érték, változás)
const flvSor = (c, a, b, v, utolso) => `<div style="display:grid;grid-template-columns:1fr 120px 120px 110px;gap:10px;align-items:center;height:44px;border-bottom:${utolso ? 0 : '1px solid #eef0f3'};font-size:15.5px">
    <span style="color:#1d2a3a">${c}</span><span style="text-align:right;color:#6b7788">${a}</span><b style="text-align:right;color:#0e3a6b">${b}</b><b style="text-align:right;color:${/^-/.test(v) ? '#c2185b' : '#0f9b8e'}">${v}</b></div>`;
const flvFejSor = cim => `<div style="display:grid;grid-template-columns:1fr 120px 120px 110px;gap:10px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#9aa5b4;padding-bottom:6px;border-bottom:2px solid #eef0f3">
    <span>${cim}</span><span style="text-align:right">2019</span><span style="text-align:right">2020</span><span style="text-align:right">Változás</span></div>`;
// a következő esedékes INFO / Starter időpont a beállításokból (window.sfInfoDatumok, sfInfoIdo, sfStarterDatumok)
function flvKovIdo(mi){
    const ma = new Date(); ma.setHours(0, 0, 0, 0);
    const fmt = d => { const x = new Date(d + 'T12:00:00'); return `${x.getFullYear()}. ${String(x.getMonth() + 1).padStart(2, '0')}. ${String(x.getDate()).padStart(2, '0')}.`; };
    const jovo = d => new Date(String(d).slice(0, 10) + 'T23:59:00') >= ma;
    if(mi === 'info'){ const ido = window.sfInfoIdo || { tol: '19:00', ig: '21:00' };
        const d = (window.sfInfoDatumok || []).map(x => String(x).slice(0, 10)).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x) && jovo(x)).sort()[0];
        return d ? `${fmt(d)} · ${ido.tol}–${ido.ig}` : 'időpont hamarosan'; }
    const st = (window.sfStarterDatumok || []).filter(x => x && /^\d{4}-\d{2}-\d{2}$/.test(x.d) && jovo(x.d)).sort((a, b) => a.d.localeCompare(b.d))[0];
    return st ? `${fmt(st.d)}${st.tol ? ` · ${st.tol}${st.ig ? '–' + st.ig : ''}` : ''}` : 'időpont hamarosan';
}
// a dia tartalma minden vetítéskor frissen készül (getter), így a beállított időpontok azonnal látszanak
const flvKovLepes = gyart => { const o = { t: 'html' }; Object.defineProperty(o, 'h', { enumerable: true, get: () => gyart().h }); Object.defineProperty(o, 'j', { enumerable: true, get: () => gyart().j }); return o; };
const FLV_DIAK = [
    // 1. Címdia
    flvDia(`<div class="ab" style="${spcPoz(0, 0, 420, 720)}background:linear-gradient(160deg,#0e3a6b 0,${FLV_P.k} 60%,${FLV_P.f} 100%)"></div>
        <div class="ab" data-a="zoom" style="${spcPoz(250, 110, 500, 500)}border-radius:50%;padding:14px;background:#f7f5f1"><div class="spc-ph" style="width:100%;height:100%;border-radius:50%;background-image:url(${FLV_K}cim.jpg);background-position:60% center"></div></div>
        <div class="ab" style="${spcPoz(56, 60)}font-size:14px;font-weight:600;letter-spacing:.14em;color:rgba(255,255,255,.75)">FELVÉTELI 2026</div>
        <div class="ab" style="left:56px;bottom:50px">${spcLogo('#fff', 60)}</div>
        <div class="ab" data-a="fel" style="${spcPoz(810, 150)}font-size:14px;font-weight:600;letter-spacing:.14em;color:${FLV_P.f}">VÁLLALATI MŰKÖDÉS</div>
        <div class="ab" data-a="fel" style="${spcPoz(806, 176, 420)}--d:.1s;font-size:60px;font-weight:700;color:#0e3a6b;line-height:1.02;letter-spacing:-.02em">Az OVB bemutatása</div>
        ${[['ugyfel', 'Az OVB ötlete'], ['reteg', 'OVB Európa'], ['lepcso', 'Képzés és karrier']].map(([k, t], i) =>
            `<div ${spcFr(i + 1)} style="${spcPoz(810, 380 + i * 60)}"><div class="spc-sor" style="font-size:21px;font-weight:600"><span class="spc-ic" style="width:46px;height:46px;border-radius:15px;background:${[FLV_KEK, FLV_CIAN, FLV_ZOLD][i]}">${spcIc(k, 22)}</span>${t}</div></div>`).join('')}`,
        'Vállalati működés bemutató: mi az OVB ötlete, mekkora a cég, és milyen képzés és karrier vár rá.'),
    // 2. Az OVB ötlete – A példa
    flvDia(flvFej(2, 'Az OVB ötlete', 'A példa: autót vennél') + `
        ${flvKartya(96, 190, 330, 380, 1, `<span class="spc-ic" style="background:${FLV_KEK}">${spcIc('ugyfel')}</span>
            <div style="font-size:26px;font-weight:700;color:#0e3a6b;margin-top:24px">Új autót szeretnél</div><div class="spc-muted" style="font-size:16px;line-height:1.5;margin-top:10px">Elmész a márkakereskedésekbe, és mindenhol meghallgatod az ajánlatot.</div>
            <div style="margin-top:34px;font-size:46px">🚗❔</div>`)}
        ${[['BMW', 'a BMW-t ajánlja'], ['Mercedes', 'a Mercedest ajánlja'], ['Volkswagen', 'a Volkswagent ajánlja']].map(([m, t], i) =>
            flvKartya(470, 190 + i * 130, 420, 114, i + 2, `<div class="spc-sor" style="gap:16px"><span class="spc-ic" style="width:46px;height:46px;border-radius:15px;background:${FLV_PINK}">${spcIc('tanacs', 22)}</span>
                <div><div style="font-size:20px;font-weight:700;color:#0e3a6b">${m} kereskedő</div><div class="spc-muted" style="font-size:15px">mindig ${t}</div></div></div>`)).join('')}
        ${flvDoboz(930, 190, 270, 380, FLV_PINK, '?', 'Mindenki a saját márkáját adja el – a döntés egyedül a tiéd.', 5, 110)}`,
        'Ha autót veszel, minden kereskedő a saját márkáját ajánlja – senki nem hasonlít össze helyetted.'),
    // 3. Az OVB ötlete – B példa
    flvDia(flvFej(3, 'Az OVB ötlete', 'B példa: van, aki összehasonlít') + `
        ${flvKartya(96, 190, 330, 380, 1, `<span class="spc-ic" style="background:${FLV_KEK}">${spcIc('ugyfel')}</span>
            <div style="font-size:26px;font-weight:700;color:#0e3a6b;margin-top:24px">Új autót szeretnél</div><div class="spc-muted" style="font-size:16px;line-height:1.5;margin-top:10px">Egy független autóklubhoz fordulsz, amelyik nem egyetlen márkát képvisel.</div>`)}
        ${flvDoboz(466, 230, 300, 300, FLV_CIAN, 'Független<br>tanácsadó', 'összehasonlítja a márkákat, és elmondja, melyik a legjobb neked', 2, 40)}
        ${['BMW', 'Mercedes', 'Volkswagen'].map((m, i) => flvKartya(810, 190 + i * 130, 390, 114, i + 3, `<div class="spc-sor" style="gap:16px"><span class="spc-ic" style="width:46px;height:46px;border-radius:15px;background:${FLV_ZOLD}">${spcIc('pipa', 22)}</span>
            <div style="font-size:20px;font-weight:700;color:#0e3a6b">${m}</div><span class="spc-muted" style="margin-left:auto;font-size:14px">összevetve</span></div>`)).join('')}`,
        'Ha van valaki, aki az összes márkát ismeri és összehasonlítja, sokkal jobb döntést hozol. Ez az OVB ötlete.'),
    // 4. Személyre szabott tanácsok – a pénzügyi piacon
    flvDia(flvFej(4, 'Az OVB ötlete', 'Személyre szabott tanácsokat adunk') + `
        <div ${spcFr(1)} style="${spcPoz(96, 176, 420, 440)}"><div class="spc-card" style="height:440px;padding:16px 24px">
            ${[['Bank', 'kiert'], ['Biztosítás', 'pipa'], ['Lakástakarék', 'kulcs'], ['Ingatlan', 'kulcs'], ['Befektetés', 'befektet'], ['Nyugdíj', 'nyugdij'], ['Állam', 'reteg']].map(([t, ik], i) =>
                `<div class="spc-sor" style="height:58px;border-bottom:${i < 6 ? '1px solid #eef0f3' : 0};gap:14px"><span class="spc-ic" style="width:38px;height:38px;border-radius:12px;background:${FLV_PINK}">${spcIc(ik, 18)}</span><b style="font-size:18px;color:#0e3a6b">${t}</b><span class="spc-muted" style="margin-left:auto;font-size:13.5px">a sajátját ajánlja</span></div>`).join('')}</div></div>
        ${flvDoboz(560, 260, 300, 270, FLV_KEK, 'OVB', 'átlátja az egészet,<br>és összehasonlít', 2, 64)}
        ${flvKartya(900, 230, 300, 330, 3, `<span class="spc-ic" style="background:${FLV_ZOLD}">${spcIc('ugyfel')}</span>
            <div style="font-size:24px;font-weight:700;color:#0e3a6b;margin-top:22px">Az ügyfél</div><div class="spc-muted" style="font-size:16px;line-height:1.5;margin-top:10px">egy helyen kap tanácsot az összes pénzügyéhez – a saját helyzetére szabva.</div>`)}`,
        'A pénzügyekben ugyanez a helyzet: bank, biztosító, lakástakarék – mindenki a sajátját adja. Az OVB átlátja az egészet.'),
    // 5. Társaság – Ügyfél – Tanácsadó
    flvDia(flvFej(5, 'Az OVB ötlete', 'Kinek az oldalán állunk?') + `
        <div ${spcFr(1, 'zoom')} style="${spcPoz(150, 190, 420, 420)}"><div style="width:420px;height:420px;border-radius:50%;border:6px solid #e2007a;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(226,0,122,.05)">
            <span class="spc-ic" style="width:70px;height:70px;border-radius:22px;background:${FLV_PINK}">${spcIc('reteg', 32)}</span><div style="font-size:28px;font-weight:700;color:#0e3a6b;margin-top:16px">Társaság</div><div class="spc-muted" style="font-size:15px;margin-top:4px">bank, biztosító</div></div></div>
        <div ${spcFr(2, 'zoom')} style="${spcPoz(560, 190, 420, 420)}"><div style="width:420px;height:420px;border-radius:50%;border:6px solid #0f9b8e;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;background:rgba(15,155,142,.06)">
            <div style="text-align:center"><span class="spc-ic" style="width:64px;height:64px;border-radius:20px;background:${FLV_ZOLD};margin:0 auto">${spcIc('csoport', 30)}</span><div style="font-size:26px;font-weight:700;color:#0e3a6b;margin-top:10px">Ügyfél</div></div>
            <div style="text-align:center"><span class="spc-ic" style="width:64px;height:64px;border-radius:20px;background:${FLV_KEK};margin:0 auto">${spcIc('ugyfel', 30)}</span><div style="font-size:26px;font-weight:700;color:#0e3a6b;margin-top:10px">Tanácsadó</div></div></div></div>
        ${flvKartya(1000, 300, 200, 200, 3, `<div style="font-size:20px;font-weight:700;color:#0f9b8e;line-height:1.3">A tanácsadó az ügyfél oldalán áll.</div>`)}`,
        'A tanácsadó nem a társaságot képviseli, hanem az ügyfelet – vele egy oldalon áll.'),
    // 6. Termékpartnerek
    flvDia(flvFej(6, 'OVB Európa', 'Több mint 100 termékpartner Európában') + `
        <div ${spcFr(1, 'zoom')} style="${spcPoz(96, 170, 1104, 470)}"><div class="spc-card" style="height:470px;padding:20px"><div class="spc-ph" style="width:100%;height:100%;background-image:url(${FLV_K}partnerek.jpg);background-size:contain;background-repeat:no-repeat"></div></div></div>`,
        'Bankok, biztosítók, lakástakarékok, befektetési alapkezelők – több mint 100 partner közül választunk.'),
    // 7. 50 év
    flvDia(flvFej(7, 'OVB Európa', 'Erős múlt – erős jövő') + `
        <div ${spcFr(1, 'zoom')} style="${spcPoz(96, 190, 520, 400)}"><div class="spc-card" style="height:400px;padding:30px;display:grid;place-items:center"><div class="spc-ph" style="width:100%;height:100%;background-image:url(${FLV_K}50ev.jpg);background-size:contain;background-repeat:no-repeat"></div></div></div>
        ${flvDoboz(660, 190, 540, 190, FLV_KEK, CG('alapEv'), 'az OVB alapítása', 2, 70)}
        ${flvDoboz(660, 400, 540, 190, FLV_CIAN, CG('evTap') + ' év', 'tapasztalat a pénzügyi tanácsadásban', 3, 64)}`,
        'Az OVB ⟦alapEv⟧-ben indult – 2020-ban ünnepelte az 50. születésnapját.'),
    // 8. OVB Európa számokban
    flvDia(flvFej(8, 'OVB Európa', 'Az OVB Európa számokban') + `
        ${[[CG('evTap'), 'év tapasztalat'], [CG('orszag'), 'ország Európában'], [CG('ugyfel'), 'ügyfél'], [CG('tanacsado'), 'pénzügyi tanácsadó'], [CG('szerzEv'), 'új szerződés évente'], [CG('szerzPerc'), 'új szerződés'], [CG('partner'), 'termékpartner']].map(([sz, t], i) =>
            `<div ${spcFr(i < 4 ? 1 : 2)} style="${spcPoz(96 + (i % 2) * 262, 176 + Math.floor(i / 2) * 112, 246, 98)}--d:${(i * .05).toFixed(2)}s"><div class="spc-card" style="height:98px;padding:16px 20px"><div style="font-size:30px;font-weight:700;color:${i === 2 ? '#e2007a' : '#0e3a6b'};line-height:1">${sz}</div><div class="spc-muted" style="font-size:14.5px;margin-top:6px">${t}</div></div></div>`).join('')}
        <div ${spcFr(3, 'zoom')} style="${spcPoz(640, 176, 560, 440)}"><div class="spc-card" style="height:440px;padding:14px;overflow:hidden"><div class="spc-ph" style="width:100%;height:100%;border-radius:14px;background-image:url(${FLV_K}terkep.jpg)"></div></div></div>`,
        'Az OVB ⟦orszag⟧ európai országban, ⟦ugyfel⟧ ügyféllel és ⟦tanacsado⟧ tanácsadóval dolgozik – új szerződés: ⟦szerzPerc⟧.'),
    // 9. Részvényesek
    flvDia(flvFej(9, 'OVB Európa', 'Stabil tulajdonosi háttér') + (() => {
        const R = [['Basler Beteiligungsholding', 32.57, '#f2c230'], ['SIGNAL IDUNA (életbiztosító)', 31.67, '#0e3a6b'], ['SIGNAL IDUNA (egészségbiztosító)', 21.27, '#7cc46f'], ['Generali CEE Holding', 11.48, FLV_P.f], ['Közkézhányad', 3.0, '#1f6f7a']];
        const r = 120, k = 2 * Math.PI * r; let off = 0;
        const iv = R.map(([, p, c]) => { const s = `<circle cx="160" cy="160" r="${r}" fill="none" stroke="${c}" stroke-width="56" stroke-dasharray="${(k * p / 100).toFixed(1)} ${k.toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 160 160)"/>`; off += k * p / 100; return s; }).join('');
        return `<div ${spcFr(1, 'zoom')} style="${spcPoz(96, 180, 320, 320)}"><svg width="320" height="320" viewBox="0 0 320 320">${iv}</svg></div>
            ${flvKartya(440, 176, 360, 440, 2, R.map(([n, p, c], i) => `<div class="spc-sor" style="height:78px;border-bottom:${i < 4 ? '1px solid #eef0f3' : 0};gap:12px"><i style="width:14px;height:44px;border-radius:5px;background:${c};flex:none"></i><div><div style="font-size:15.5px;color:#1d2a3a;font-weight:600">${n}</div><div style="font-size:22px;font-weight:700;color:#0e3a6b">${String(p).replace('.', ',')}%</div></div></div>`).join(''))}
            ${flvDoboz(830, 176, 370, 210, FLV_KEK, '259 M €', 'piaci kapitalizáció<br>(2020. 12. 30.)', 3, 50)}
            ${flvKartya(830, 406, 370, 210, 4, `<div class="spc-muted" style="font-size:14px">OVB Holding AG részvény</div><div style="font-size:24px;font-weight:700;color:#0e3a6b;margin-top:6px">14 251 314 db</div>
                <div class="spc-muted" style="font-size:14px;margin-top:14px">Árfolyam (2020. 12. 30.)</div><div style="font-size:24px;font-weight:700;color:#0e3a6b;margin-top:6px">18,20 €</div>`)}`; })(),
        'Az OVB tőzsdén jegyzett cég, mögötte nagy európai biztosítók – köztük a Generali – állnak.'),
    // 10. Konszern kulcsszámai
    flvDia(flvFej(10, 'OVB Európa', 'Az OVB-konszern kulcsszámai') + `
        ${flvKartya(96, 170, 760, 440, 1, flvFejSor('Működés') + flvSor('Ügyfelek', '3,76 M', '3,96 M', '+5,5%') + flvSor('Pénzügyi tanácsadók', '5 069', '5 248', '+3,5%') + flvSor('Jutalékbevétel', '257,8 M €', '270,6 M €', '+4,9%', 1)
            + '<div style="height:22px"></div>' + flvFejSor('Pénzügyek') + flvSor('Üzemi eredmény (EBIT)', '14,1 M €', '14,9 M €', '+5,7%') + flvSor('EBIT-marzs', '5,5%', '5,5%', '±0,0') + flvSor('Konszern-eredmény', '11,0 M €', '10,5 M €', '-4,8%', 1))}
        ${flvDoboz(890, 170, 310, 210, FLV_ZOLD, '+5,5%', 'több ügyfél egy év alatt', 2, 60)}
        ${flvDoboz(890, 400, 310, 210, FLV_KEK, '3,96 M', 'ügyfél 2020 végén', 3, 56)}`,
        'Évről évre több ügyfél és több tanácsadó – a cég stabilan nő.'),
    // 11. Régiók
    flvDia(flvFej(11, 'OVB Európa', 'Régiók – 2019 → 2020') + [
        ['Közép- és Kelet-Európa', FLV_CIAN, [['Ügyfelek', '2,52 M', '2,70 M', '+7,0%'], ['Tanácsadók', '2 919', '3 071', '+5,2%'], ['Jutalékbevétel', '122,9 M €', '130,4 M €', '+6,0%'], ['EBIT', '11,1 M €', '14,2 M €', '+28,0%']]],
        ['Németország', FLV_KEK, [['Ügyfelek', '612 982', '609 432', '-0,6%'], ['Tanácsadók', '1 295', '1 242', '-4,1%'], ['Jutalékbevétel', '61,6 M €', '61,3 M €', '-0,4%'], ['EBIT', '7,9 M €', '8,1 M €', '+2,6%']]],
        ['Dél- és Nyugat-Európa', FLV_ZOLD, [['Ügyfelek', '619 374', '652 934', '+5,4%'], ['Tanácsadók', '855', '935', '+9,4%'], ['Jutalékbevétel', '73,3 M €', '78,9 M €', '+7,6%'], ['EBIT', '4,8 M €', '4,2 M €', '-13,5%']]]].map(([n, h, l], i) =>
        `<div ${spcFr(i + 1)} style="${spcPoz(96 + i * 372, 170, 356, 440)}"><div class="spc-card" style="height:440px;overflow:hidden">
            <div style="background:${h};color:#fff;padding:18px 22px;font-size:20px;font-weight:700">${n}${i === 0 ? ' <span style="font-size:13px;opacity:.85;font-weight:600">· Magyarország is</span>' : ''}</div>
            <div style="padding:8px 22px">${l.map(([c, a, b, v], j) => `<div style="padding:12px 0;border-bottom:${j < 3 ? '1px solid #eef0f3' : 0}"><div class="spc-muted" style="font-size:13.5px">${c}</div>
                <div style="display:flex;align-items:baseline;gap:8px;margin-top:3px"><span style="font-size:14px;color:#9aa5b4">${a} →</span><b style="font-size:21px;color:#0e3a6b">${b}</b><b style="margin-left:auto;font-size:14.5px;color:${/^-/.test(v) ? '#c2185b' : '#0f9b8e'}">${v}</b></div></div>`).join('')}</div></div></div>`).join(''),
        'A legerősebb növekedés Közép- és Kelet-Európában van – ide tartozik Magyarország is.'),
    // 12. Képzés és karrier
    flvDia(flvFej(12, 'Képzés és karrier', 'Heti 15–20 órával indul') + `
        ${flvKartya(96, 170, 330, 440, 1, `<div class="spc-muted" style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.08em">Kezdő jövedelem</div>
            ${[['1. hónap', '200.000 Ft'], ['3. hónaptól', '300.000 Ft'], ['6. hónaptól', '500.000 Ft']].map(([h, o], i) => `<div style="margin-top:${i ? 18 : 16}px"><div class="spc-muted" style="font-size:15px">${h}</div><div style="font-size:32px;font-weight:700;color:${['#5b7fae', FLV_P.k, '#0f9b8e'][i]}">${o}</div></div>`).join('')}
            <div style="margin-top:22px;font-size:15px;color:#1d2a3a;line-height:1.5"><b>Elemzés</b> (ügyfelek)<br><b>Kiértékelés</b> (PC + team)</div>`)}
        ${flvKartya(450, 170, 360, 440, 2, `<div class="spc-muted" style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.08em">A képzés lépései</div>
            ${['4 hetes alapszeminárium (Basic 1)', '4 hetes felépítő szeminárium (Basic 2)', 'Szakoktatás (Modul 1–9)', 'Tanácsadás (hatósági vizsga)'].map((t, i) => `<div class="spc-sor" style="margin-top:20px;gap:14px"><span class="spc-ic" style="width:40px;height:40px;border-radius:13px;background:${FLV_CIAN}"><b style="font-size:17px">${i + 1}</b></span><span style="font-size:17px;font-weight:600;color:#0e3a6b">${t}</span></div>`).join('')}`)}
        <div ${spcFr(3, 'fel')} style="${spcPoz(840, 170, 360, 440)}"><div style="height:440px;display:flex;flex-direction:column;gap:12px">
            ${[['OVB Karriere Campus', FLV_KEK], ['Financial Advisor (fiókvezető)', FLV_CIAN], ['5–10 munkatárs', FLV_ZOLD], ['1,2–2 M Ft / hó bevétel', FLV_PINK]].map(([t, h]) => `<div style="flex:1;border-radius:20px;background:${h};color:#fff;display:grid;place-items:center;text-align:center;font-size:20px;font-weight:700;padding:0 16px">${t}</div>`).join('<div style="text-align:center;color:#9aa5b4;font-size:18px;line-height:.4">↓</div>')}</div></div>`,
        'Heti 15–20 órában kezdhető. A jövedelem hónapról hónapra nő, a képzés lépésről lépésre visz a hatósági vizsgáig és a vezetői szintig.'),
    // 13. Karriere Campus
    flvDia(flvFej(13, 'Képzés és karrier', 'OVB Karriere Campus') + `
        ${flvDoboz(96, 190, 400, 400, FLV_KEK, 'Karriere<br>Campus', 'az OVB saját képzési központja', 1, 54)}
        ${['Kommunikáció', 'Retorika', 'Soft skills', 'Prezentációs technika', 'Pénzügyi oktatás', 'Vezetés (leadership)', 'Csapatépítés', 'Értékesítés és marketing'].map((t, i) =>
            `<div ${spcFr(2)} style="${spcPoz(540 + (i % 2) * 336, 190 + Math.floor(i / 2) * 104, 320, 88)}--d:${(i * .05).toFixed(2)}s"><div class="spc-card" style="height:88px;padding:0 22px;display:flex;align-items:center;gap:14px"><span class="spc-ic" style="width:40px;height:40px;border-radius:13px;background:${i % 2 ? FLV_ZOLD : FLV_CIAN}">${spcIc('pipa', 18)}</span><b style="font-size:18px;color:#0e3a6b">${t}</b></div></div>`).join('')}`,
        'A képzés nemcsak szakmai: kommunikáció, prezentáció, vezetés – olyan készségek, amelyek az élet minden területén hasznosak.'),
    // 14. Mi a következő lépés? – az időpontok a Beállítások → INFO és szeminárium pontból jönnek
    flvKovLepes(() => flvDia(`<div class="ab spc-ph" style="${spcPoz(0, 0, 1280, 720)}background-image:url(${FLV_K}csapat.jpg)"></div>
        <div class="ab" style="${spcPoz(0, 0, 620, 720)}background:linear-gradient(90deg,rgba(14,58,107,.94) 0,rgba(14,58,107,.86) 70%,rgba(14,58,107,0) 100%)"></div>
        <div class="ab" data-a="fel" style="${spcPoz(80, 90)}font-size:14px;font-weight:600;letter-spacing:.14em;color:${FLV_P.v}">FELVÉTELI 2026</div>
        <div class="ab" data-a="fel" style="${spcPoz(76, 118)}--d:.1s;font-size:54px;font-weight:700;color:#fff;line-height:1.05;letter-spacing:-.02em">Mi a következő<br>lépés?</div>
        ${[['naptar', 'Cégbemutató', flvKovIdo('info')], ['csoport', 'Starter szeminárium', flvKovIdo('starter')], ['stopper', '6 hetes próbaidő', 'kipróbálod, milyen nálunk dolgozni']].map(([ik, c, s], i) =>
            `<div ${spcFr(i + 1)} style="${spcPoz(80, 300 + i * 110, 480, 92)}"><div style="height:92px;border-radius:22px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);display:flex;align-items:center;gap:18px;padding:0 22px;color:#fff">
                <span class="spc-ic" style="width:50px;height:50px;border-radius:16px;background:${[FLV_CIAN, FLV_ZOLD, FLV_PINK][i]}">${spcIc(ik, 24)}</span><div><div style="font-size:21px;font-weight:700">${c}</div><div style="font-size:15px;opacity:.85;margin-top:2px">${s}</div></div></div></div>`).join('')}
        <div class="ab" style="left:80px;bottom:36px">${spcLogo('#fff', 46)}</div><div class="ab" style="right:60px;bottom:40px;font-size:13px;font-weight:600;color:rgba(255,255,255,.8)">Felvételi · 14 / ${FLV_DB}</div>`,
        'A következő lépés a cégbemutató, utána a Starter szeminárium – és hat hét próbaidő.')),
    // 15. Összeférhetetlenség
    flvDia(flvFej(15, 'Az OVB ötlete', 'Összeférhetetlenség') + `
        ${flvKartya(96, 190, 300, 390, 1, `<span class="spc-ic" style="background:${FLV_PINK}">${spcIc('kulcs')}</span><div style="font-size:23px;font-weight:700;color:#0e3a6b;margin-top:22px">Lakáshitel</div>
            <div class="spc-muted" style="font-size:15.5px;line-height:1.5;margin-top:10px">A bank érdeke: <b style="color:#c2185b">minél magasabb kamatot</b> fizess a hiteledre.</div>`)}
        <div ${spcFr(2, 'zoom')} style="${spcPoz(430, 190, 420, 390)}"><div class="spc-card" style="height:390px;padding:22px;display:flex;flex-direction:column;align-items:center;gap:14px">
            <div style="width:100%;height:130px;border-radius:18px;background:${FLV_PINK};color:#fff;display:grid;place-items:center;font-size:34px;font-weight:700;letter-spacing:.04em">BANK</div>
            <div style="font-size:26px;color:#c2185b;font-weight:700">⇅ érdekellentét</div>
            <div class="spc-ph" style="width:100%;flex:1;border-radius:18px;background-image:url(${FLV_K}csalad.jpg)"></div></div></div>
        ${flvKartya(884, 190, 316, 390, 3, `<span class="spc-ic" style="background:${FLV_ZOLD}">${spcIc('befektet')}</span><div style="font-size:23px;font-weight:700;color:#0e3a6b;margin-top:22px">Megtakarítás</div>
            <div class="spc-muted" style="font-size:15.5px;line-height:1.5;margin-top:10px">A bank érdeke: <b style="color:#c2185b">minél kevesebb kamatot</b> adjon a megtakarításodra.</div>
            <div style="margin-top:22px;font-size:16px;font-weight:700;color:#0f9b8e;line-height:1.4">Mi a család oldalán állunk.</div>`)}`,
        'A bank mindkét oldalon a saját érdekét nézi – a családé ezzel ellentétes. Mi az ügyfél oldalán állunk.'),
    // 16. Koncepcióterv – Best Price
    flvDia(flvFej(16, 'Az OVB ötlete', 'Koncepcióterv – ügyféligény, legjobb ár') + `
        ${flvKartya(96, 170, 760, 450, 1, `<div style="display:grid;grid-template-columns:1fr 130px 130px 150px;gap:10px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#9aa5b4;padding-bottom:8px;border-bottom:2px solid #eef0f3">
                <span>Termék (havi díj)</span><span style="text-align:right">Eddig</span><span style="text-align:right">OVB-vel</span><span style="text-align:right">Tanácsadó bevétele</span></div>
            ${[['Életbiztosítás', '22.000', '14.000', '57.000'], ['Balesetbiztosítás', '6.000', '2.700', '8.700'], ['Lakáshitel', '85.000', '46.000', '162.500'], ['Gépjármű-biztosítás', '7.000', '5.500', '2.300'], ['Lakásbiztosítás', '6.000', '6.000 ✓', '–']].map(([t, a, b, c], i) =>
                `<div style="display:grid;grid-template-columns:1fr 130px 130px 150px;gap:10px;align-items:center;height:56px;border-bottom:1px solid #eef0f3;font-size:17px">
                    <b style="color:#0e3a6b">${t}</b><span style="text-align:right;color:#9aa5b4;text-decoration:${i < 4 ? 'line-through' : 'none'}">${a} Ft</span><b style="text-align:right;color:#0f9b8e">${b}${/✓/.test(b) ? '' : ' Ft'}</b><b style="text-align:right;color:#0e3a6b">${c}${c === '–' ? '' : ' Ft'}</b></div>`).join('')}
            <div style="display:grid;grid-template-columns:1fr 130px 130px 150px;gap:10px;align-items:center;height:60px;font-size:18px;font-weight:700">
                <span style="color:#0e3a6b">Összesen</span><span style="text-align:right;color:#9aa5b4">126.000 Ft</span><span style="text-align:right;color:#0f9b8e">74.200 Ft</span><span style="text-align:right;color:#0e3a6b">230.500 Ft</span></div>`)}
        ${flvDoboz(890, 170, 310, 215, FLV_ZOLD, '51.800 Ft', 'havonta marad a családnál', 2, 48)}
        ${flvDoboz(890, 405, 310, 215, FLV_KEK, '230.500 Ft', 'a tanácsadó bevétele<br>egyetlen ügyféltől', 3, 46)}`,
        'Egy átlagos család: ugyanazt a védelmet olcsóbban kapja meg – a különbség náluk marad, a tanácsadó pedig tisztességesen keres rajta.'),
    // 17. Financial Advisor
    flvDia(flvFej(17, 'Képzés és karrier', 'Financial Advisor (fiókvezető)') + `
        ${flvKartya(96, 176, 640, 150, 1, `<div class="spc-sor" style="gap:20px;height:100%"><span class="spc-ic" style="width:70px;height:70px;border-radius:22px;background:${FLV_KEK}">${spcIc('ugyfel', 34)}</span>
            <div><div style="font-size:22px;font-weight:700;color:#0e3a6b">Te és a saját ügyfeled</div><div class="spc-muted" style="font-size:15px;margin-top:4px">egy család koncepcióterve</div></div><b style="margin-left:auto;font-size:34px;color:#0e3a6b">230.500 Ft</b></div>`)}
        ${flvKartya(176, 350, 560, 150, 2, `<div class="spc-sor" style="gap:20px;height:100%"><span class="spc-ic" style="width:60px;height:60px;border-radius:20px;background:${FLV_ZOLD}">${spcIc('csoport', 28)}</span>
            <div><div style="font-size:20px;font-weight:700;color:#0e3a6b">A munkatársad ügyfele</div><div class="spc-muted" style="font-size:15px;margin-top:4px">neki is 230.500 Ft</div></div><b style="margin-left:auto;font-size:30px;color:#0f9b8e">230.500 Ft</b></div>`)}
        ${flvDoboz(780, 176, 420, 324, FLV_CIAN, '+ 60.000 Ft', 'vezetői bevétel neked<br>minden munkatársad ügyfele után', 3, 56)}
        <div ${spcFr(4)} style="${spcPoz(176, 524, 1024, 90)}"><div class="spc-card" style="height:90px;padding:0 26px;display:flex;align-items:center;gap:14px">
            ${[1, 2, 3, 4, 5].map(() => `<span class="spc-ic" style="width:44px;height:44px;border-radius:50%;background:${FLV_ZOLD}">${spcIc('ugyfel', 20)}</span>`).join('')}
            <span style="font-size:18px;font-weight:600;color:#0e3a6b;margin-left:10px">5–10 munkatárssal a fiókvezetői szint 1,2–2 millió Ft havi bevételt jelent.</span></div></div>`,
        'Saját ügyféllel 230.500 forint. Ha munkatársaid vannak, az ő ügyfeleik után is kapsz – így épül fel a fiókvezetői jövedelem.'),
    // 18. OVB Magyarország
    flvDia(`<div class="ab spc-ph" style="${spcPoz(0, 0, 1280, 720)}background-image:url(${FLV_K}laptop.jpg)"></div>
        <div class="ab" style="${spcPoz(640, 0, 640, 720)}background:linear-gradient(270deg,rgba(14,58,107,.95) 0,rgba(14,58,107,.85) 70%,rgba(14,58,107,0) 100%)"></div>
        <div class="ab" data-a="fel" style="${spcPoz(800, 270)}font-size:14px;font-weight:600;letter-spacing:.14em;color:${FLV_P.v}">3. FEJEZET</div>
        <div class="ab" data-a="fel" style="${spcPoz(796, 298)}--d:.1s;font-size:64px;font-weight:700;color:#fff;line-height:1.02;letter-spacing:-.02em">OVB<br>Magyarország</div>
        <div class="ab" style="right:60px;bottom:40px">${spcLogo('#fff', 52)}</div>`, 'Átvezetés: most nézzük meg, hogyan működik az OVB Magyarországon.'),
    // 19. OVB Ausztria
    flvDia(flvFej(19, 'Szomszédunk', 'OVB Ausztria') + `
        ${[['29+', 'év tapasztalat'], ['45', 'iroda országszerte'], ['240 000', 'ügyfél'], ['450+', 'engedélyes tanácsadó'], ['31 000', 'új szerződés évente'], ['17 percenként', '1 új szerződés'], ['60+', 'termékpartner']].map(([sz, t], i) =>
            `<div ${spcFr(1)} style="${spcPoz(96 + (i % 4) * 278, 190 + Math.floor(i / 4) * 200, 262, 180)}--d:${(i * .05).toFixed(2)}s"><div class="spc-card" style="height:180px;padding:26px;display:flex;flex-direction:column;justify-content:center"><div style="font-size:${sz.length > 8 ? 28 : 40}px;font-weight:700;color:${i === 2 ? '#e2007a' : '#0e3a6b'};line-height:1">${sz}</div><div class="spc-muted" style="font-size:16px;margin-top:10px">${t}</div></div></div>`).join('')}`,
        'Összehasonlításként az OVB Ausztria: kisebb piac, mégis 17 percenként köt egy új szerződést.'),
];
// ===== „100 millió forintos beszélgetés – nyugdíj” (a PPT-ből, a Bedolgozás 2026 dizájnjával újraépítve) =====
const SZM_P = { f: '#d4891c', k: '#a86a2a', d: '#8a5512', v: '#f2b54a', a: 'rgba(212,137,28,' };
const SZM_DB = 6;
const szmFej = (n, eb, cim) => `<div class="ab spc-strip"></div><div class="ab spc-num">${String(n).padStart(2, '0')}</div>
    <div class="ab spc-eb" data-a="fel"><b></b>${eb}</div><div class="ab spc-tt" data-a="fel" style="--d:.08s">${cim}</div>
    <div class="ab spc-lg">${spcLogo('#0e3a6b', 46)}</div><div class="ab spc-pgn">100 millió · ${n} / ${SZM_DB}</div>`;
const szmDia = (h, j) => ({ t: 'html', j: j || '', h: `<div class="spc" style="--spc-sav:linear-gradient(180deg,#0e3a6b 0,${SZM_P.k} 55%,${SZM_P.f} 100%);--spc-szin:${SZM_P.f}">${h}</div>` });
const SZM_ARANY = `linear-gradient(135deg,${SZM_P.d},${SZM_P.v})`, SZM_KEK = 'linear-gradient(135deg,#0e3a6b,#1b6aa8)', SZM_ZOLD = 'linear-gradient(135deg,#0f9b8e,#36c2a8)', SZM_PINK = 'linear-gradient(135deg,#c2185b,#e2007a)';
const szmDoboz = (l, t, w, h, hatter, szam, al, k, meret) => `<div ${spcFr(k, 'zoom')} style="${spcPoz(l, t, w, h)}"><div style="height:${h}px;border-radius:26px;background:${hatter};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 20px;box-shadow:0 16px 34px rgba(14,58,107,.2)">
    <div style="font-size:${meret || 52}px;font-weight:700;line-height:1.05;letter-spacing:-.01em">${szam}</div>${al ? `<div style="font-size:18px;margin-top:10px;opacity:.95;line-height:1.3">${al}</div>` : ''}</div></div>`;
// a három kezdési időpont: [kezdő életkor, havi befizetés, évek, szín]
const SZM_UTAK = [[30, 25000, 35, '#0e3a6b'], [35, 40000, 30, '#0f9b8e'], [40, 75000, 25, '#e2007a']];
const szmFt = n => Math.round(n).toLocaleString('hu-HU').replace(/\s/g, ' ');
// görbe: havi befizetés kamatos kamattal; a hozamot úgy választjuk, hogy 65 éves korra 100 M legyen (szemléltetés)
function szmGorbe(kor, havi, ev, W, H, x0, y0){
    const cel = 1e8, m = ev * 12;
    let lo = 0, hi = .02; for(let k = 0; k < 60; k++){ const i = (lo + hi) / 2, fv = havi * (Math.pow(1 + i, m) - 1) / i; if(fv > cel) hi = i; else lo = i; }
    const i = (lo + hi) / 2, X = a => x0 + (a - 30) / 35 * W, Y = v => y0 + H - v / cel * H;
    const pt = []; for(let t = 0; t <= m; t += 6){ const v = havi * (Math.pow(1 + i, t) - 1) / i; pt.push(`${X(kor + t / 12).toFixed(1)},${Y(v).toFixed(1)}`); }
    return { d: 'M' + pt.join(' L'), evesHozam: (Math.pow(1 + i, 12) - 1) * 100, x: X, y: Y };
}
const SZM_DIAK = [
    // 1. Címdia
    szmDia(`<div class="ab" style="${spcPoz(0, 0, 420, 720)}background:linear-gradient(160deg,#0e3a6b 0,${SZM_P.k} 60%,${SZM_P.f} 100%)"></div>
        <div class="ab" data-a="zoom" style="${spcPoz(250, 110, 500, 500)}border-radius:50%;padding:14px;background:#f7f5f1"><div class="spc-ph" style="width:100%;height:100%;border-radius:50%;background-image:url(prezi/nyugdij/par.jpg)"></div></div>
        <div class="ab" style="${spcPoz(56, 60)}font-size:14px;font-weight:600;letter-spacing:.14em;color:rgba(255,255,255,.75)">NYUGDÍJ</div>
        <div class="ab" style="left:56px;bottom:50px">${spcLogo('#fff', 60)}</div>
        <div class="ab" data-a="fel" style="${spcPoz(810, 150)}font-size:14px;font-weight:600;letter-spacing:.14em;color:${SZM_P.f}">A 100 MILLIÓ FORINTOS</div>
        <div class="ab" data-a="fel" style="${spcPoz(806, 176, 430)}--d:.1s;font-size:62px;font-weight:700;color:#0e3a6b;line-height:1.02;letter-spacing:-.02em">beszélgetés</div>
        <div class="ab spc-muted" data-a="fel" style="${spcPoz(810, 262, 400)}--d:.2s;font-size:19px;line-height:1.45">Mennyi kell ahhoz, hogy nyugdíjasként havi félmillióból élj?</div>
        ${[['csillag', 'A cél'], ['befektet', 'Mit ad ki havonta?'], ['naptar', 'Mikor kezded?']].map(([k, t], i) =>
            `<div ${spcFr(i + 1)} style="${spcPoz(810, 380 + i * 60)}"><div class="spc-sor" style="font-size:21px;font-weight:600"><span class="spc-ic" style="width:46px;height:46px;border-radius:15px;background:${[SZM_KEK, SZM_ARANY, SZM_ZOLD][i]}">${spcIc(k, 22)}</span>${t}</div></div>`).join('')}`,
        'Egy egyszerű beszélgetés arról, mekkora vagyon kell egy nyugodt nyugdíjhoz – és mikor érdemes elkezdeni.'),
    // 2. A cél: 100 millió
    szmDia(szmFej(2, 'A cél', 'Egy szám, ami mindent megváltoztat') + `
        ${szmDoboz(96, 190, 1104, 330, SZM_ARANY, '100 000 000 Ft', 'megtakarított vagyon a nyugdíj kezdetére', 1, 108)}
        <div ${spcFr(2)} style="${spcPoz(96, 550, 1104)}"><div class="spc-muted" style="font-size:20px;text-align:center">Elérhetetlennek hangzik? Nézzük meg, mit jelent – és mennyi kell hozzá havonta.</div></div>`,
        'Kezdjük a céllal: 100 millió forint. Elsőre soknak tűnik – nézzük meg, mit ad, és hogyan lehet összegyűjteni.'),
    // 3. Mit ad ki? 6% → 500 ezer / hó
    szmDia(szmFej(3, 'Passzív jövedelem', 'Mit ad ki ez havonta?') + `
        ${szmDoboz(96, 200, 320, 300, SZM_KEK, '100 M Ft', 'megtakarított vagyon', 1, 58)}
        <div ${spcFr(2, 'zoom')} style="${spcPoz(430, 300, 70, 100)}"><div style="font-size:60px;font-weight:700;color:${SZM_P.f};text-align:center;line-height:100px">×</div></div>
        ${szmDoboz(510, 200, 240, 300, SZM_ARANY, '6%', 'éves hozam', 2, 72)}
        <div ${spcFr(3, 'zoom')} style="${spcPoz(764, 300, 70, 100)}"><div style="font-size:60px;font-weight:700;color:${SZM_P.f};text-align:center;line-height:100px">=</div></div>
        <div ${spcFr(3)} style="${spcPoz(850, 200, 350, 300)}"><div class="spc-card" style="height:300px;display:flex;flex-direction:column;justify-content:center;gap:18px;padding:0 30px">
            <div><div class="spc-muted" style="font-size:15px">évente</div><div style="font-size:44px;font-weight:700;color:#0e3a6b;line-height:1.05">6 M Ft</div></div>
            <div style="height:2px;background:#eef0f3"></div>
            <div><div class="spc-muted" style="font-size:15px">havonta</div><div style="font-size:52px;font-weight:700;color:#0f9b8e;line-height:1.05">500 e Ft</div></div></div></div>
        <div ${spcFr(4)} style="${spcPoz(96, 540, 1104)}"><div class="spc-muted" style="font-size:19px;text-align:center">…úgy, hogy a 100 millió közben megmarad.</div></div>`,
        '100 millió 6%-os hozama évi 6 millió, vagyis havi 500 ezer forint – és a tőke közben megmarad.'),
    // 4. Mikor kezded? – a görbék
    szmDia(szmFej(4, 'Mikor kezded?', 'Három út ugyanoda: 100 millió 65 évesen') + (() => {
        const W = 760, H = 380, x0 = 70, y0 = 20, g = SZM_UTAK.map(([k, h, e]) => szmGorbe(k, h, e, W, H, x0, y0));
        const tengely = `<path d="M${x0} ${y0 + H} H${x0 + W}" stroke="#c9d3df" stroke-width="2"/><path d="M${x0} ${y0} V${y0 + H}" stroke="#c9d3df" stroke-width="2"/>`
            + [30, 35, 40, 45, 50, 55, 60, 65].map(a => `<text x="${g[0].x(a)}" y="${y0 + H + 26}" font-size="14" fill="#6b7788" text-anchor="middle">${a}</text>`).join('')
            + [0, 25, 50, 75, 100].map(v => `<path d="M${x0} ${g[0].y(v * 1e6)} H${x0 + W}" stroke="#eef0f3"/><text x="${x0 - 10}" y="${g[0].y(v * 1e6) + 5}" font-size="13" fill="#9aa5b4" text-anchor="end">${v} M</text>`).join('')
            + `<text x="${x0 + W}" y="${y0 + H + 48}" font-size="13" fill="#9aa5b4" text-anchor="end">életkor</text>`;
        return `<div class="ab" data-a="fel" style="${spcPoz(96, 170, 880, 450)}"><div class="spc-card" style="height:450px;padding:10px 0 0"><svg width="880" height="440" viewBox="0 0 880 440">${tengely}</svg></div></div>`
            + SZM_UTAK.map(([k, h, e, c], i) => `<div ${spcFr(i + 1, 'wbal')} style="${spcPoz(96, 180, 880, 430)}"><svg width="880" height="430" viewBox="0 0 880 430"><path d="${g[i].d}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/><circle cx="${g[i].x(65)}" cy="${g[i].y(1e8)}" r="8" fill="${c}"/></svg></div>`).join('')
            + SZM_UTAK.map(([k, h, e, c], i) => `<div ${spcFr(i + 1)} style="${spcPoz(1000, 190 + i * 140, 200, 124)}"><div class="spc-card" style="height:124px;padding:16px 20px;border-left:6px solid ${c}">
                <div class="spc-muted" style="font-size:14px;white-space:nowrap">${k} évesen · ${e} évig</div><div style="font-size:30px;font-weight:700;color:${c};margin-top:6px;line-height:1.05">${szmFt(h)} Ft</div><div class="spc-muted" style="font-size:13px">havonta</div></div></div>`).join('');
    })(), 'Ha 30 évesen kezded, havi 25 ezer elég. 35 évesen már 40 ezer kell, 40 évesen 75 ezer – ugyanahhoz a célhoz.'),
    // 5. Összehasonlítás
    szmDia(szmFej(5, 'Mikor kezded?', 'Ki mennyit fizet be ugyanazért?') + SZM_UTAK.map(([k, h, e, c], i) => {
        const be = h * 12 * e, kamat = 1e8 - be, p = be / 1e8 * 100;
        return `<div ${spcFr(i + 1)} style="${spcPoz(96 + i * 372, 176, 356, 440)}"><div class="spc-card" style="height:440px;padding:26px 28px;display:flex;flex-direction:column">
            <div class="spc-sor" style="gap:12px"><span class="spc-ic" style="background:${c}">${spcIc('naptar', 24)}</span><div><div style="font-size:22px;font-weight:700;color:#0e3a6b">${k} évesen</div><div class="spc-muted" style="font-size:14px">${e} évig · ${szmFt(h)} Ft/hó</div></div></div>
            <div class="spc-muted" style="font-size:14px;margin-top:28px">Saját befizetés</div><div style="font-size:32px;font-weight:700;color:#0e3a6b">${(be / 1e6).toLocaleString('hu-HU', { maximumFractionDigits: 1 })} M Ft</div>
            <div class="spc-muted" style="font-size:14px;margin-top:16px">A kamatos kamat adja</div><div style="font-size:32px;font-weight:700;color:#0f9b8e">${(kamat / 1e6).toLocaleString('hu-HU', { maximumFractionDigits: 1 })} M Ft</div>
            <div style="margin-top:auto;height:16px;border-radius:8px;background:#e3f5e9;overflow:hidden;display:flex"><i style="width:${p.toFixed(1)}%;background:${c}"></i></div>
            <div class="spc-muted" style="font-size:12.5px;margin-top:8px">a 100 millió ${Math.round(p)}%-a saját pénz</div></div></div>`; }).join(''),
        'Aki 30 évesen kezd, 10,5 millió saját pénzből jut el a 100 millióig – aki 40 évesen, annak 22,5 millió kell hozzá. A különbséget az idő hozza.'),
    // 6. Összegzés
    szmDia(szmFej(6, 'Összegzés', 'Az idő a legnagyobb befektető') + `
        ${szmDoboz(96, 190, 520, 400, SZM_ZOLD, 'Minél korábban', 'kezded, annál kevesebb kell havonta – és annál többet dolgozik helyetted a kamatos kamat.', 1, 54)}
        ${[['25 000 Ft / hó', '30 évesen kezdve', '#0e3a6b'], ['40 000 Ft / hó', '35 évesen kezdve', '#0f9b8e'], ['75 000 Ft / hó', '40 évesen kezdve', '#e2007a']].map(([a, b, c], i) =>
            `<div ${spcFr(i + 2)} style="${spcPoz(660, 190 + i * 140, 540, 120)}"><div class="spc-card" style="height:120px;padding:0 28px;display:flex;align-items:center;gap:20px;border-left:6px solid ${c}"><b style="font-size:34px;color:${c}">${a}</b><span class="spc-muted" style="font-size:17px">${b}</span></div></div>`).join('')}`,
        'Ugyanaz a cél – a kérdés csak az, mikor kezdjük. A legjobb időpont: most.'),
];
// ===== „Success szeminárium 2026 – Ingatlanfinanszírozás” (Lőrinc Róbert, Visegrád; a PPT-ből, a Bedolgozás 2026 dizájnjával újraépítve) =====
const SC_K = 'prezi/success/';
const SC_P = { f: '#5b4fd1', k: '#3f4fb0', d: '#3b2fa0', v: '#8c84ef', a: 'rgba(91,79,209,' };
let SC_DB = 0;   // a diák száma (a lista végén töltjük ki)
const scFej = (eb, cim) => `<div class="ab spc-strip"></div><div class="ab spc-eb" data-a="fel"><b></b>${eb}</div><div class="ab spc-tt" data-a="fel" style="--d:.08s">${cim}</div>
    <div class="ab spc-lg">${spcLogo('#0e3a6b', 46)}</div><div class="ab spc-pgn" data-scszam></div>`;
const scDia = (h, j) => ({ t: 'html', j: j || '', h: `<div class="spc" style="--spc-sav:linear-gradient(180deg,#0e3a6b 0,${SC_P.k} 55%,${SC_P.f} 100%);--spc-szin:${SC_P.f}">${h}</div>` });
const SC_LILA = `linear-gradient(135deg,${SC_P.d},${SC_P.v})`, SC_KEK = 'linear-gradient(135deg,#0e3a6b,#1b6aa8)', SC_ZOLD = 'linear-gradient(135deg,#0f9b8e,#36c2a8)', SC_PINK = 'linear-gradient(135deg,#c2185b,#e2007a)', SC_ARANY = 'linear-gradient(135deg,#b8740f,#f2b54a)';
const SC_SZINEK = [SC_KEK, SC_LILA, SC_ZOLD, SC_PINK, SC_ARANY];
const scDoboz = (l, t, w, h, hatter, szam, al, k, meret) => `<div ${spcFr(k, 'zoom')} style="${spcPoz(l, t, w, h)}"><div style="height:${h}px;border-radius:26px;background:${hatter};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 22px;box-shadow:0 16px 34px rgba(14,58,107,.2)">
    <div style="font-size:${meret || 48}px;font-weight:700;line-height:1.08;letter-spacing:-.01em">${szam}</div>${al ? `<div style="font-size:17px;margin-top:10px;opacity:.95;line-height:1.35">${al}</div>` : ''}</div></div>`;
const scKartya = (l, t, w, h, k, belso, pad) => `<div ${spcFr(k)} style="${spcPoz(l, t, w, h)}"><div class="spc-card" style="height:${h}px;padding:${pad || '22px 24px'};overflow:hidden">${belso}</div></div>`;
const scCim = (szoveg, szin) => `<div style="font-size:20px;font-weight:700;color:${szin || '#0e3a6b'};line-height:1.25">${szoveg}</div>`;
const scPontok = (l, meret, szin) => { const m = (meret || 15) + 1.5; return `<div style="margin:14px 0 0;display:flex;flex-direction:column;gap:${m > 16 ? 11 : 8}px">${l.map(t => `<div style="display:flex;gap:11px;font-size:${m}px;line-height:1.42;color:#1d2a3a"><i style="flex:none;width:8px;height:8px;border-radius:50%;margin-top:${(m * .5).toFixed(1)}px;background:${szin || SC_P.f}"></i><div>${t}</div></div>`).join('')}</div>`; };
// kép egy kártyában (contain)
const scKep = (l, t, w, h, src, k, alairas) => `<div ${spcFr(k || 1, 'zoom')} style="${spcPoz(l, t, w, h)}"><div class="spc-card" style="height:${h}px;padding:14px;display:flex;flex-direction:column"><div class="spc-ph" style="flex:1;border-radius:12px;background-image:url(${SC_K}${src});background-size:contain;background-repeat:no-repeat;background-color:#fff"></div>${alairas ? `<div class="spc-muted" style="font-size:12px;margin-top:8px">${alairas}</div>` : ''}</div></div>`;
// fejezet-elválasztó: nagy fotó + átmenetes takarás + cím
const scFejezet = (kep, eb, cim, j) => scDia(`<div class="ab spc-ph" style="${spcPoz(0, 0, 1280, 720)}background-image:url(${SC_K}${kep})"></div>
    <div class="ab" style="${spcPoz(0, 0, 760, 720)}background:linear-gradient(90deg,rgba(26,22,84,.94) 0,rgba(40,34,120,.86) 65%,rgba(40,34,120,0) 100%)"></div>
    <div class="ab" data-a="fel" style="${spcPoz(90, 250)}font-size:14px;font-weight:600;letter-spacing:.14em;color:${SC_P.v}">${eb}</div>
    <div class="ab" data-a="fel" style="${spcPoz(86, 280, 560)}--d:.1s;font-size:52px;font-weight:700;color:#fff;line-height:1.08;letter-spacing:-.02em">${cim}</div>
    <div class="ab" style="left:90px;bottom:40px">${spcLogo('#fff', 48)}</div><div class="ab" data-scszam style="right:60px;bottom:40px;font-size:13px;font-weight:600;color:rgba(255,255,255,.8)"></div>`, j);
// nagy idézet / üzenet dia
const scUzenet = (eb, foszoveg, al, j, szin) => scDia(`<div class="ab spc-strip"></div><div class="ab spc-eb" data-a="fel" style="top:120px"><b></b>${eb}</div>
    <div class="ab" data-a="fel" style="${spcPoz(96, 160, 1100)}--d:.1s;font-size:46px;font-weight:700;color:${szin || '#0e3a6b'};line-height:1.18;letter-spacing:-.015em">${foszoveg}</div>
    ${al ? `<div ${spcFr(1)} style="${spcPoz(96, 400, 1000)}"><div class="spc-muted" style="font-size:24px;line-height:1.5">${al}</div></div>` : ''}
    <div class="ab spc-lg">${spcLogo('#0e3a6b', 46)}</div><div class="ab spc-pgn" data-scszam></div>`, j);
// időrendi folyamat: 8 lépés két sorban (felül 1,3,5,7 – alul 2,4,6,8 helyett: egyszerű 4×2 rács, számozva)
const scIdovonal = (eb, cim, lepesek, j) => scDia(scFej(eb, cim) + lepesek.map(([c, sz], i) => {
    const x = 96 + (i % 4) * 280, y = 168 + Math.floor(i / 4) * 236, szin = SC_SZINEK[i % 5], utolso = i === 7;
    return `<div ${spcFr(i + 1)} style="${spcPoz(x, y, 264, 222)}"><div class="spc-card" style="height:222px;padding:18px 20px;overflow:hidden;${utolso ? `background:${SC_LILA};color:#fff` : ''}">
        <div class="spc-sor" style="gap:10px"><span class="spc-ic" style="flex:none;width:36px;height:36px;border-radius:12px;background:${utolso ? 'rgba(255,255,255,.22)' : szin}"><b style="font-size:16px">${i + 1}</b></span><b style="font-size:16.5px;color:${utolso ? '#fff' : '#0e3a6b'};line-height:1.2">${c}</b></div>
        <div style="font-size:13px;line-height:1.48;margin-top:10px;color:${utolso ? 'rgba(255,255,255,.92)' : '#5a6678'}">${sz}</div></div></div>`; }).join(''), j);
// vonalas grafikon (SVG) – pontok sorozatából
const scVonal = (W, H, ertekek, max, szin) => { const dx = W / (ertekek.length - 1);
    return 'M' + ertekek.map((v, i) => `${(i * dx).toFixed(1)},${(H - v / max * H).toFixed(1)}`).join(' L'); };
// okoshitel: tőketartozás (piros, csökkenő) és megtakarítás (zöld, növekvő) 20 év alatt
function scOkos(valtozat){
    const W = 700, H = 330, x0 = 60, y0 = 30, X = t => x0 + t / 20 * W, Y = v => y0 + H - v / 20 * H, i = .045 / 12, n = 240;
    const tart = t => { const m = t * 12; return 20 * (Math.pow(1 + i, n) - Math.pow(1 + i, m)) / (Math.pow(1 + i, n) - 1); };
    const megt = t => 20 * Math.pow(t / 20, 1.6) * .98;
    let metsz = 0; for(let t = 0; t <= 20; t += .05) if(megt(t) >= tart(t)){ metsz = t; break; }
    const ut = (f, a, b) => { const p = []; for(let t = a; t <= b + 1e-9; t += .25) p.push(`${X(t).toFixed(1)},${Y(Math.max(0, f(t))).toFixed(1)}`); return 'M' + p.join(' L'); };
    let r = `<path d="M${x0} ${y0} V${y0 + H} H${x0 + W + 10}" fill="none" stroke="#9aa5b4" stroke-width="2"/>
        <text x="${x0 - 10}" y="${y0 + 6}" font-size="14" fill="#6b7788" text-anchor="end">20 M Ft</text><text x="${X(20)}" y="${y0 + H + 24}" font-size="14" fill="#6b7788" text-anchor="middle">20 év</text>`;
    if(valtozat === 'alap'){ r += `<path d="${ut(tart, 0, 20)}" fill="none" stroke="#e11d48" stroke-width="5" stroke-linecap="round"/><path d="${ut(megt, 0, 20)}" fill="none" stroke="#16a34a" stroke-width="5" stroke-linecap="round"/>`; }
    else if(valtozat === 'a'){ r += `<path d="${ut(tart, 0, metsz)}" fill="none" stroke="#e11d48" stroke-width="5" stroke-linecap="round"/><path d="${ut(tart, metsz, 20)}" fill="none" stroke="#e11d48" stroke-width="3" stroke-dasharray="8 8" opacity=".45"/>
        <path d="${ut(megt, 0, metsz)}" fill="none" stroke="#16a34a" stroke-width="5" stroke-linecap="round"/><path d="M${X(metsz)} ${Y(tart(metsz))} V${Y(0)}" stroke="#eab308" stroke-width="6"/>
        <text x="${X(metsz) + 12}" y="${Y(0) - 14}" font-size="15" font-weight="700" fill="#b45309">előtörlesztés · ${metsz.toFixed(0)}. év</text>`; }
    else { r += `<path d="${ut(tart, 0, metsz)}" fill="none" stroke="#e11d48" stroke-width="5" stroke-linecap="round"/><path d="${ut(megt, 0, metsz)}" fill="none" stroke="#16a34a" stroke-width="5" stroke-linecap="round"/>`;
        const ma = tart(metsz) * .45, t2 = t => ma * (1 - (t - metsz) / (20 - metsz)) ** 1.1;
        r += `<path d="M${X(metsz)} ${Y(tart(metsz))} V${Y(ma)}" stroke="#eab308" stroke-width="6"/><path d="${ut(t2, metsz, 20)}" fill="none" stroke="#e11d48" stroke-width="5" stroke-linecap="round"/>`;
        const fur = []; for(let k = 0; k < 4; k++){ const a = metsz + k * 1.3; fur.push(`M${X(a)} ${Y(.5)} L${X(a + 1.3)} ${Y(4.2)} L${X(a + 1.3)} ${Y(.5)}`); }
        r += `<path d="${fur.join(' ')}" fill="none" stroke="#16a34a" stroke-width="4" stroke-linejoin="round"/>`; }
    r += `<g font-size="14" fill="#1d2a3a"><rect x="${x0 + 20}" y="${y0 + H + 40}" width="26" height="5" fill="#e11d48"/><text x="${x0 + 54}" y="${y0 + H + 47}">tőketartozás</text>
        <rect x="${x0 + 200}" y="${y0 + H + 40}" width="26" height="5" fill="#16a34a"/><text x="${x0 + 234}" y="${y0 + H + 47}">megtakarítás</text>${valtozat !== 'alap' ? `<rect x="${x0 + 380}" y="${y0 + H + 40}" width="26" height="5" fill="#eab308"/><text x="${x0 + 414}" y="${y0 + H + 47}">előtörlesztés</text>` : ''}</g>`;
    return `<svg width="800" height="430" viewBox="0 0 800 430">${r}</svg>`;
}
const SC_LEAD_LEPES = [['A legfontosabb lépés', 'Az ügyfél a legelején leül egy olyan tanácsadóval, aki ért az adásvételhez és a hitelezéshez, hogy átlássa a folyamatot.'],
    ['Ingatlankeresés', 'Egy átlagos vevő 10–14 ingatlant néz meg, mire dönt. Van, aki az elsőbe beleszeret – a szekszárdi ügyfelem 40 körül járt, mire megtalálta.'],
    ['Hitelfedezeti megtakarítás', 'Elmondod az okoshitel-koncepciót, és elindítod. Előzetesen – a vezetőd segítségével – ellenőrzöd a hitelképességét, segítesz a számlakivonatokban.'],
    ['Lead és előzetes értékbecslés', 'Begyűjtesz minden adatot (vételár, JTM, elhelyezkedés, okmányok), és átadod a specialistának. Az előzetes értékbecslés kb. 90 napig érvényes, 55–75 ezer Ft, a díja jellemzően visszajár.'],
    ['Dokumentumok és ügyvéd', 'Amiben kell, segítesz (pl. TB-igazolás). Ha nincs ügyvédje, adsz. Ha az ingatlanos vagy az eladó miatt elkeseredett, TE beszélsz vele, nem a specialista.'],
    ['Irány a bank', 'Az ügyfél beadja a hitelt. Te nem vagy ott, de pár naponta felhívod (GST-feladat). Nem a specialistát kérdezed az állásáról – a fiókvezetőd dolga, hogy tudja.'],
    ['Folyósítás', 'Az elégedett ügyfél konstatálja: élete egyik legértékesebb vagyoneleme rajtad keresztül lett az övé.'],
    ['8. pont: szerviz!', 'Szerviztelefon és szerviztalálkozó – így lesz belőle hosszú távú ügyfél, és így jönnek az ajánlások.']];
const SC_ADASVETEL = [['A legfontosabb lépés', 'Az ügyfél a legelején leül egy olyan tanácsadóval, aki ért az adásvételhez és a hitelezéshez.'],
    ['Ingatlankeresés', 'Egy átlagos vevő 10–14 ingatlant néz meg, mire dönt.'],
    ['Megállapodás a felek között', 'Ingatlanossal vagy anélkül – a lényeg, hogy az általad ajánlott ügyvéd ellenőrzi az eladót, a tulajdoni lapot és a hiteles energetikai tanúsítványt.'],
    ['Lead és előzetes értékbecslés', 'Minden adatot begyűjtesz, és átadod a specialistának. Az előzetes értékbecslés kb. 90 napig érvényes, 55–60 ezer Ft (CSOK Plusz kivétel).'],
    ['Foglaló és adásvételi', 'Foglaló vagy előleg átadása, a szerződés véglegesítése és megkötése, a földhivatali ügyintézés elindítása.'],
    ['Irány a bank', 'Egyedi kamatkérés, szerződés, beküldés, folyósítás. Kell: munkáltatói igazolás, 3 havi számlakivonat, okmányok, adásvételi, energetikai, értékbecslés.'],
    ['Tulajdonjog megszerzése', 'Birtokbavétel, földhivatali határozat, illeték. Átírják a közműveket – és beköltözhetnek.'],
    ['8. pont: kiváltás!', 'Max. 6 hónap, de jellemzően kb. 1 hónap után jöhet a kiváltás – és a szerviz.']];
const SC_DIAK = [
    // ---------- Bevezetés ----------
    scDia(`<div class="ab" style="${spcPoz(0, 0, 420, 720)}background:linear-gradient(160deg,#0e3a6b 0,${SC_P.k} 60%,${SC_P.f} 100%)"></div>
        <div class="ab" data-a="zoom" style="${spcPoz(250, 110, 500, 500)}border-radius:50%;padding:14px;background:#f7f5f1"><div class="spc-ph" style="width:100%;height:100%;border-radius:50%;background-image:url(${SC_K}haz.jpg)"></div></div>
        <div class="ab" style="${spcPoz(56, 60, 320)}font-size:14px;font-weight:600;letter-spacing:.14em;color:rgba(255,255,255,.75);line-height:1.6">SUCCESS SZEMINÁRIUM<br>2026 · VISEGRÁD</div>
        <div class="ab" style="left:56px;bottom:50px">${spcLogo('#fff', 60)}</div>
        <div class="ab" data-a="fel" style="${spcPoz(810, 140)}font-size:14px;font-weight:600;letter-spacing:.14em;color:${SC_P.f}">INGATLANFINANSZÍROZÁS</div>
        <div class="ab" data-a="fel" style="${spcPoz(806, 168, 440)}--d:.1s;font-size:38px;font-weight:700;color:#0e3a6b;line-height:1.1;letter-spacing:-.02em">Hogyan legyen lakása az ügyfélnek?</div>
        <div class="ab spc-muted" data-a="fel" style="${spcPoz(810, 312, 410)}--d:.2s;font-size:18px;line-height:1.45">Előadás a magyar ingatlanpiac működéséről – Lőrinc Róberttől</div>
        ${[['ugyfel', 'A lead adó szerepe'], ['befektet', 'Az ingatlanpiac'], ['kulcs', 'Az okoshitel'], ['csillag', 'A leadadás a gyakorlatban']].map(([k, t], i) =>
            `<div ${spcFr(i + 1)} style="${spcPoz(810, 410 + i * 56)}"><div class="spc-sor" style="font-size:19px;font-weight:600"><span class="spc-ic" style="width:42px;height:42px;border-radius:14px;background:${SC_SZINEK[i]}">${spcIc(k, 20)}</span>${t}</div></div>`).join('')}`,
        'Ingatlanfinanszírozás – avagy hogyan legyen lakása az ügyfélnek. Lőrinc Róbert előadása, Success szeminárium 2026, Visegrád.'),
    ...[['1.', 'Nyugdíjcélú megtakarítás', 'Mit érdemes legelőször elsajátítani?', null], ['2.', 'Ingatlanfinanszírozás', 'Mit érdemes másodjára elsajátítani?', 1]].map(([n, c, k, masod]) =>
        scDia(scFej('A két legfontosabb téma', k) + `
            ${scDoboz(96, 180, 400, 420, masod ? SC_LILA : SC_KEK, n, c, 1, 120)}
            ${['Létfontosságú', 'Állami támogatás – garantált nyereség', 'Sok pénzt lehet vele keresni'].map((t, i) => scKartya(530, 180 + i * 118, 670, 102, i + 2, `<div class="spc-sor" style="gap:18px;height:100%"><span class="spc-ic" style="background:${SC_ZOLD}">${spcIc('pipa', 26)}</span><b style="font-size:24px;color:#0e3a6b">${t}</b></div>`, '0 26px')).join('')}
            ${masod ? `<div ${spcFr(5)} style="${spcPoz(530, 540, 670)}"><div style="font-size:20px;font-weight:700;color:#c2185b">✕ nincs sztornó &nbsp;·&nbsp; ✕ nincs adminisztráció</div></div>` : ''}`,
            masod ? 'Az ingatlanfinanszírozásnál ráadásul nincs sztornó, és az adminisztrációt a specialista viszi.' : 'Az első: a nyugdíjcélú megtakarítás – létfontosságú, állami támogatással, és jól lehet vele keresni.')),
    scUzenet('Tudtad?', 'Magyarországon az emberek 92%-a a saját lakásában él.', 'Európában csak Romániában (94%) és Szlovákiában (93%) magasabb a lakástulajdonosok aránya. Itt mindenki lakást akar – és ehhez finanszírozás kell.', 'A lakástulajdon aránya nálunk az egyik legmagasabb Európában – ezért van akkora piac az ingatlanfinanszírozásban.'),
    // ---------- A lead adó szerepe ----------
    scFejezet('iroda.jpg', 'A LEAD ADÓ SZEREPE', 'Mi a feladata a lead adónak?', 'Mi a lead adó dolga ebben a folyamatban?'),
    scDia(scFej('Potenciális ügyfelek', 'Kinél jöhet szóba ingatlanfinanszírozás?') + [
        ['Albérletben / szülőknél él', ['KÉSŐBB tervezi a lakás- vagy házvásárlást, építkezést', 'MOST áll lakás- vagy házvásárlás, építkezés előtt'], 'ugyfel'],
        ['Ingatlantulajdonos', ['Felújítás előtt áll', 'Befektetési céllal vásárolna', 'Meglévő hitele van', 'Továbbköltözést tervez'], 'kulcs'],
        ['Babaváró hitelben érdekelt', ['Ingatlanhoz kapcsolódó cél (vásárlás, építkezés, hitelkiváltás)', 'Egyéb felhasználás'], 'gyerek']].map(([c, l, ik], i) =>
        scKartya(96 + i * 372, 176, 356, 430, i + 1, `<span class="spc-ic" style="background:${SC_SZINEK[i]}">${spcIc(ik)}</span><div style="margin-top:18px">${scCim(c)}</div>${scPontok(l, 16)}`, '26px')).join(''),
        'Szinte mindenki potenciális ügyfél: aki albérletben lakik, aki már tulajdonos, és aki babaváró hitelt venne fel.'),
    scDia(scFej('Potenciális ügyfelek', 'És nem csak az ingatlan') + [
        ['Fogyasztási hitele van', ['Személyi kölcsön', 'Hitelkártya', 'Folyószámlahitel', 'Gépjárműhitel', '<b>→ KIVÁLTÁS</b>'], 'reteg'],
        ['Nagyobb kiadás előtt áll', ['Gépjárművásárlás', 'Személyi kölcsön nyújtotta lehetőség'], 'repulo'],
        ['Bankszámla-potenciál', ['Minden ügyfélnél van bankszámla – ez az első lépés'], 'kiert'],
        ['Ajánlás', ['Minden elégedett ügyfél után újabb nevek'], 'csoport']].map(([c, l, ik], i) =>
        scKartya(96 + (i % 2) * 552, 176 + Math.floor(i / 2) * 222, 536, 206, i + 1, `<div class="spc-sor" style="gap:14px"><span class="spc-ic" style="background:${SC_SZINEK[i]}">${spcIc(ik)}</span>${scCim(c)}</div>${scPontok(l, 15.5)}`)).join(''),
        'A fogyasztási hitelek kiváltása, a nagyobb vásárlások és a bankszámla mind belépő a hitelezéshez.'),
    scDia(scFej('Értékajánlat a lead adóknak', 'Miért velünk?') + [
        ['Gyorsaság', ['Felgyorsult ingatlanpiac – a foglaló miatt versenyelőny a rövidebb kiutalás', 'Az ügyfelek gyorsan jutnak információhoz (kalkulátorok, sajtó) – szakmai válasz kell'], 'stopper'],
        ['Szakértelem', ['Bonyolult, folyamatosan változó családtámogatási rendszer', 'A termékek szakmai összehasonlítása', 'A szakkifejezések „lefordítása”'], 'korte'],
        ['Objektivitás', ['A legnagyobb kereskedelmi bankok partnerei vagyunk – NINCS banki preferencia', 'De a bankok erősségeit és gyengeségeit ismerni kell', 'Igényfelmérés, globális pénzügyi elemzés – NEM csak hiteltanácsadás'], 'csillag']].map(([c, l, ik], i) =>
        scKartya(96 + i * 372, 176, 356, 430, i + 1, `<span class="spc-ic" style="background:${SC_SZINEK[i]}">${spcIc(ik)}</span><div style="margin-top:18px">${scCim(c)}</div>${scPontok(l, 15)}`, '26px')).join(''),
        'Gyorsaság, szakértelem és objektivitás – ezt adjuk a lead adóknak és rajtuk keresztül az ügyfeleknek.'),
    scDia(scFej('Értékajánlat az ügyfeleknek', 'Mit kap tőlünk az ügyfél?') + [
        ['Teljes körű kiszolgálás', ['Az adminisztrációt elvégezzük: dokumentumok összegyűjtése, kitöltése, bankba juttatása', 'Folyamatosan követjük az ügyletet – nem kell a fióki kapcsolattartóval egyeztetnie', 'Csak a szerződéskötéshez kell bemennie a bankfiókba'], 'pipa'],
        ['Szervizszolgáltatás', ['Folyamatos tájékoztatás a hitelét érintő változásokról → moratórium', 'Kamatkörnyezet változásakor → hitelkiváltás, kamatstop, kamatperiódus-váltás'], 'szerviz'],
        ['Kamatkedvezmények', ['Közvetítőn keresztül elérhető EGYEDI árazás, kamatkedvezmény', 'Kezdeti költségek elengedése, előtörlesztési kedvezmények'], 'befektet']].map(([c, l, ik], i) =>
        scKartya(96 + i * 372, 176, 356, 430, i + 1, `<span class="spc-ic" style="background:${SC_SZINEK[i + 1]}">${spcIc(ik)}</span><div style="margin-top:18px">${scCim(c)}</div>${scPontok(l, 15)}`, '26px')).join(''),
        'Az ügyfél teljes körű kiszolgálást, szervizt és egyedi kamatot kap – a bankba csak aláírni kell bemennie.'),
    scFejezet('kezek.jpg', 'EGYÜTTMŰKÖDÉS', 'Hogyan legyünk hatékonyak együtt?', 'Hogyan dolgozzon együtt a lead adó és a hitelspecialista?'),
    scDia(scFej('Win-win', 'A hitelközvetítés folyamata') + `
        ${scDoboz(96, 176, 330, 430, SC_LILA, 'Közös érdek', 'a lead adó és a hitelspecialista ugyanazt akarja: elégedett ügyfelet', 1, 40)}
        ${scKartya(456, 176, 360, 430, 2, `${scCim('A hitelspecialista feladata', SC_P.d)}${scPontok(['Bonyolult állami támogatási rendszer – komplex megoldások', 'Gyorsított hitelügyintézés', 'Hatékonyan működtetett fióki kapcsolatrendszer', 'A változó jogszabályok és banki feltételek ismerete', 'Kamatkedvezmények elérése', 'Teljes körű, rugalmas ügyintézés'], 14.5)}`, '26px')}
        ${scKartya(846, 176, 354, 430, 3, `${scCim('Amit a lead adó nyer', '#0f9b8e')}${scPontok(['Ügyfélbizalom kiépítése és megtartása', 'Professzionális kiszolgálás – még több ajánlás', 'Időspórolás – még több új ügyféltalálkozó', 'Hitelezés banki vizsgák és ügyintézés nélkül', 'Fókusz a kapcsolódó termékekre'], 14.5, '#0f9b8e')}`, '26px')}`,
        'Mindenki jól jár: a specialista intézi a hitelt, a lead adó időt nyer, és a kapcsolódó termékekre figyelhet.'),
    scFejezet('kezfogas.jpg', 'FOLYAMAT', 'Értékajánlat ügyfeleink részére', 'Nézzük, hogyan oszlanak meg a feladatok.'),
    scDia(scFej('Feladatok eloszlása', 'Banki termékek közvetítésének folyamata') + [
        ['Lead adó végzi', ['Elemzés, minimális igényfelmérés, a hitelspecialista „felépítése”', 'Részletes adatbekérés (opcionális), leadelés'], SC_KEK],
        ['Hitelspecialista végzi', ['Részletes adatbekérés, a konkrét hitelcél megismerése', 'Egyedi kamatkérés, előminősítés, előzetes értékbecslés, előzetes hitelbírálat', 'Hármas ajánlat, hitelképesség, finanszírozási alternatívák, egyeztetés a bankkal', 'Dokumentációs csomag, beadás, hitelbírálat, szerződéskötés, folyósítás', 'Bankszámla és lakásbiztosítás'], SC_LILA],
        ['Közösen végzik', ['Kapcsolódó termékek megkötése: pénztár, LTP, személybiztosítás'], SC_ZOLD]].map(([c, l, h], i) =>
        `<div ${spcFr(i + 1)} style="${spcPoz(96 + [0, 316, 772][i], 176, [300, 440, 332][i], 430)}"><div class="spc-card" style="height:430px;overflow:hidden"><div style="background:${h};color:#fff;padding:16px 22px;font-size:19px;font-weight:700">${c}</div><div style="padding:6px 22px 20px">${scPontok(l, 14.5)}</div></div></div>`).join(''),
        'A lead adó felméri és átadja, a specialista végigviszi a hitelt, a kapcsolódó termékeket pedig közösen kötik meg.'),
    scDia(scFej('Elemzőfüzet', 'Az elemzőfüzet képei – a beszélgetés kapui') + `
        ${scKep(96, 166, 460, 450, 'elemzofuzet.jpg', 1)}
        ${scKartya(590, 166, 610, 210, 2, `${scCim('Saját lakás vagy családi ház')}${scPontok(['Hogyan képzeli el álmai otthonát?', 'Tervez-e nagyobb, banki finanszírozást igénylő vásárlást (saját lakás, befektetési célú lakás)?', 'Mennyi időn belül szeretné megvalósítani?'], 14.5)}`)}
        ${scKartya(590, 396, 610, 220, 3, `${scCim('Adókedvezmények, állami támogatások')}${scPontok(['Segítene, ha megvizsgálnánk, mely állami támogatásokra jogosult Ön és a családja?'], 15)}`)}`,
        'Az elemzőfüzet képei – a saját otthon és az állami támogatások – nyitják meg a hitelbeszélgetést.'),
    scDia(scFej('Elemzőfüzet', 'A kitöltendő kérdések') + `
        ${scKartya(96, 166, 520, 450, 1, scPontok(['Mikorra tervezi a hitelcél megvalósítását?', 'Van-e olyan bank, amely szimpatikus, vagy amelyiknél nem venne fel hitelt?', 'Mekkora összegű hitelben gondolkodik?', 'Van-e önereje? Ha nincs, hogyan építené fel?', 'Milyen futamidőben gondolkodik, mekkora törlesztő fér bele a havi költségvetésbe?', 'Segítene, ha megnéznénk, milyen állami támogatásokra jogosult?'], 17), '26px 28px')}
        ${scKep(650, 166, 550, 450, 'urlap.jpg', 2)}`,
        'Ezeket a kérdéseket mindenképp töltsd ki – ezekből tud a specialista dolgozni.'),
    // ---------- Az ingatlanpiac ----------
    scFejezet('haz.jpg', 'AZ INGATLANPIAC', 'Hogyan működik az ingatlanpiac?', 'Hogyan működik az ingatlanpiac – és miért nem érdemes az árcsökkenésre várni?'),
    scDia(scFej('Az ingatlanpiac ciklusai', 'Expanzió, recesszió, stabilizáció') + scKep(96, 160, 1104, 470, 'ciklus.jpg', 1),
        'Expanzió = árnövekedés, recesszió = árcsökkenés, stabilizáció = normalizálódás. Az amplitúdó a legnagyobb eltérés a normál állapottól.'),
    scDia(scFej('Az ingatlanpiac ciklusai', 'Ingatlanárak az USA-ban (inflációval korrigálva)') + scKep(96, 160, 1104, 470, 'usa.jpg', 1),
        'Az USA-ban több mint 100 év adatai mutatják ugyanazt: hullámzás, de hosszú távon emelkedés.'),
    scDia(scFej('Az ingatlanpiac ciklusai', 'MNB lakáspiaci árindex (1990–2022)') + scKep(96, 160, 1104, 470, 'mnb-arindex.jpg', 1, 'Forrás: MNB, Bankmonitor'),
        'Magyarországon is ugyanez a mintázat – a válságok után mindig jött az újabb emelkedés.'),
    scDia(scFej('Az ingatlanpiac ciklusai', 'A magyar ciklusok – mi okozta őket?') + scKep(96, 160, 1104, 470, 'ciklus2.jpg', 1),
        '2008 – Lehman-csőd; 2010–14 – forintosítás és CSOK; 2020 – COVID első hulláma. Mindegyik után emelkedés jött.'),
    scDia(scFej('Az ingatlanpiac ciklusai', 'MNB lakásárindex (2015–2025)') + scKep(96, 160, 1104, 470, 'lakasarindex.jpg', 1, 'Forrás: MNB Lakásárindex 2025 Q4'),
        'Az elmúlt tíz évben Budapesten és vidéken is négy-ötszörösére nőttek az árak.'),
    scUzenet('Összefoglalva', 'Minimális az esély arra, hogy az árak csökkenjenek.', 'És mivel ilyen árak mellett szinte senki nem tud készpénzből venni: <b style="color:#0e3a6b">hitelre mindenkinek szüksége van.</b>', 'Nem érdemes árcsökkenésre várni – és hitel nélkül szinte senki nem vásárol.'),
    scDia(scFej('Gondolatkísérlet', 'Mi kellene ahhoz, hogy csökkenjenek az árak?') + [
        ['Megszűnne az összes állami támogatás', 'reteg'], ['Helyi gazdasági válság', 'kiert'], ['Egyszerre nagyon sok lakás kerülne piacra – pl. munkanélküliségi hullám', 'csoport'], ['Egyszerre nagyon sok új lakás épülne', 'kulcs']].map(([t, ik], i) =>
        scKartya(96 + (i % 2) * 552, 176 + Math.floor(i / 2) * 222, 536, 206, i + 1, `<span class="spc-ic" style="background:${SC_SZINEK[i]}">${spcIc(ik)}</span><div style="margin-top:18px;font-size:22px;font-weight:700;color:#0e3a6b;line-height:1.3">${t}</div>`, '28px')).join(''),
        'Ezek közül egyik sem valószínű a közeljövőben – vagyis az árak inkább nőni fognak.'),
    // ---------- Az okoshitel ----------
    scFejezet('csapat.jpg', 'AZ OKOSHITEL', 'Az okoshitel-konstrukció', 'Az okoshitel: hogyan dolgozik együtt a hitel és a megtakarítás.'),
    scDia(scFej('Okoshitel', 'Az alapok: 20 millió, 20 év') + `<div ${spcFr(1, 'wbal')} style="${spcPoz(96, 170, 800, 430)}">${scOkos('alap')}</div>
        ${scKartya(960, 190, 240, 260, 2, `<div style="font-size:17px;line-height:1.5;color:#1d2a3a">A <b style="color:#e11d48">tőketartozás</b> évről évre csökken, a <b style="color:#16a34a">megtakarítás</b> évről évre nő.</div>`)}`,
        'Két görbe: a hitel tartozása lefelé megy, a mellé indított megtakarítás felfelé.'),
    scDia(scFej('Okoshitel', 'A példa: betörlesztés a metszéspontban') + `<div ${spcFr(1, 'wbal')} style="${spcPoz(96, 170, 800, 430)}">${scOkos('a')}</div>
        ${scKartya(900, 170, 300, 300, 2, `<div style="font-size:15.5px;line-height:1.5;color:#1d2a3a">Ahol a két görbe metszi egymást, a megtakarítással <b>egy összegben kifizetjük a hitelt</b>. Nem marad megtakarítás – de a ki nem fizetett kamatokon <b style="color:#0f9b8e">komoly pénzt nyerünk</b>.</div>`, '24px')}
        ${scDoboz(900, 490, 300, 120, SC_ZOLD, 'Minél előbb', 'a metszéspont, annál nagyobb az előny', 3, 26)}`,
        'A megtakarítást a hitelbe törlesztjük: a hitel megszűnik, és a kamatokon nyerünk. Minél korábbra hozzuk a metszéspontot, annál jobb.'),
    scDia(scFej('Okoshitel', 'A példa – a legnagyobb előnyei') + [
        ['Nem dől be a hitel', 'Tartós munkanélküliség esetén sem kerül veszélybe az otthon.', 'pipa'], ['A bank sokkal kevesebbet nyer', 'A futamidő rövidülése miatt jóval kevesebb kamatot fizet az ügyfél.', 'befektet']].map(([c, s, ik], i) =>
        scKartya(96 + i * 552, 200, 536, 380, i + 1, `<span class="spc-ic" style="width:64px;height:64px;border-radius:20px;background:${[SC_ZOLD, SC_LILA][i]}">${spcIc(ik, 30)}</span><div style="font-size:30px;font-weight:700;color:#0e3a6b;margin-top:26px;line-height:1.2">${c}</div><div class="spc-muted" style="font-size:19px;line-height:1.5;margin-top:12px">${s}</div>`, '34px')).join(''),
        'Biztonság és megtakarítás egyszerre: nem dől be a hitel, és a bank kevesebbet keres rajtunk.'),
    scDia(scFej('Okoshitel', 'B példa: megtakarítás és hitel kombinálva') + `<div ${spcFr(1, 'wbal')} style="${spcPoz(96, 170, 800, 430)}">${scOkos('b')}</div>
        ${scKartya(900, 170, 300, 300, 2, `<div style="font-size:15.5px;line-height:1.5;color:#1d2a3a">Részben törlesztünk, és a megtakarítás <b>újraindul</b>. Összetettebb, de <b style="color:#0f9b8e">nagyobb hasznot hozó</b> megoldás.</div>`, '24px')}
        ${scDoboz(900, 490, 300, 120, SC_LILA, 'Minél előbb', 'ez a pont, annál nagyobb a nyereség', 3, 26)}`,
        'A B változatban részben törlesztünk, és újra elindul a megtakarítás – így még nagyobb a nyereség.'),
    scDia(scFej('Okoshitel', 'Egy valós ügyfél-levél') + scKep(96, 160, 1104, 470, 'email.jpg', 1),
        'Így néz ki a gyakorlatban – egy ügyfél levele a kiszámolt előnyről.'),
    scDia(scFej('Okoshitel', 'Hogyan számolod ki az ügyfélnek a hitele előnyét?') + ['Kalkuláció a hitel.csuzdi.hu oldalon', 'Felírod a TELJES KAMAT összegét', 'Az ügyfél igényeinek megfelelő megtakarítási kalkuláció', 'Megnézed, hol metszi egymást a két kalkuláció', 'A hitelkalkulációba a kívánt időpontban beírod előtörlesztésként', 'Felgörgetsz, és megnézed az új TELJES KAMATOT', 'Kivonod a két teljes kamatot – és megmutatod az ügyfélnek 😉', 'Megkötöd a kívánt összegű megtakarítást'].map((t, i) =>
        `<div ${spcFr(Math.floor(i / 2) + 1)} style="${spcPoz(96 + (i % 2) * 552, 166 + Math.floor(i / 2) * 112, 536, 96)}"><div class="spc-card" style="height:96px;padding:0 22px;display:flex;align-items:center;gap:16px"><span class="spc-ic" style="width:42px;height:42px;border-radius:14px;background:${SC_SZINEK[i % 5]}"><b style="font-size:18px">${i + 1}</b></span><span style="font-size:17px;font-weight:600;color:#0e3a6b;line-height:1.3">${t}</span></div></div>`).join(''),
        'Nyolc lépés, és az ügyfél forintra látja, mennyit nyer az okoshitellel.'),
    scDia(scFej('Okoshitel', 'Kiegészítheted ezekkel is') + [['Egészség- és önsegélyező pénztári adókedvezmény – jelzáloghitelre', 'reteg'], ['Évi 1 milliós támogatás a költségvetési dolgozóknak', 'befektet'], ['Államkincstári támogatás a 2. vagy 3. gyermekre', 'gyerek'], ['Eseti számlával kombinált megtakarítási koncepció', 'kulcs'], ['Személybiztosítás', 'pipa']].map(([t, ik], i) =>
        scKartya(96 + (i % 3) * 372, 176 + Math.floor(i / 3) * 222, 356, 206, i + 1, `<span class="spc-ic" style="background:${SC_SZINEK[i]}">${spcIc(ik)}</span><div style="margin-top:18px;font-size:19px;font-weight:700;color:#0e3a6b;line-height:1.3">${t}</div>`, '26px')).join(''),
        'Ezekkel az ajánlat még erősebb – és még több terméket köthetsz.'),
    // ---------- A leadadás a gyakorlatban ----------
    scFejezet('iroda.jpg', 'A GYAKORLATBAN', 'Miket kell tudnotok ma egy leadadáshoz?', 'Mi kell ma egy jó leadadáshoz?'),
    scDia(scFej('Leadadás', 'Mit kell tudnod egy leadadáshoz?') + ['Tudd a legalapvetőbb információkat a termékről', 'Ha nem tudsz leadet adni, hogyan hidalod át? – Tudj leadet adni 😉', 'Kérd be az ügyfél személyes okmányait', 'Kérd el az elmúlt három hónap bankszámlakivonatát', 'Töltsd ki a termék adatbekérőjét (személyi kölcsön, OSP, BV, jelzálog)', 'Ha nem tudod, hogyan csináld – van, aki segít 😉', 'Ajánlj ügyvédet, energetikust, műszaki ellenőrt, ha kell – figyelmeztess a részletekre (villamosbiztonsági felülvizsgálat, energetika)'].map((t, i) =>
        `<div ${spcFr(i < 4 ? 1 : 2)} style="${spcPoz(96 + (i % 2) * 552, 166 + Math.floor(i / 2) * 104, 536, 90)}--d:${(i * .05).toFixed(2)}s"><div class="spc-card" style="height:90px;padding:0 20px;display:flex;align-items:center;gap:14px"><span class="spc-ic" style="width:38px;height:38px;border-radius:12px;background:${SC_SZINEK[i % 5]}"><b style="font-size:16px">${i + 1}</b></span><span style="font-size:15px;font-weight:600;color:#0e3a6b;line-height:1.3">${t}</span></div></div>`).join('')
        + `<div ${spcFr(3)} style="${spcPoz(648, 478, 552, 90)}"><div style="height:90px;border-radius:20px;background:${SC_LILA};color:#fff;display:flex;align-items:center;padding:0 24px;font-size:17px;font-weight:700">Esettanulmány: M. Zoltán (Szekszárd)</div></div>`,
        'Hét dolog, amit egy leadadáshoz tudnod kell – a többit a specialista intézi.'),
    scIdovonal('Leadadás', 'A leadadás menete – időrendben', SC_LEAD_LEPES, 'A leadadás nyolc lépése – a 8. a legfontosabb: a szerviz.'),
    scUzenet('A 8. pont', 'Szerviztelefon és szerviztalálkozó!', 'A folyósítással nem ér véget a munka – a szerviz teszi az ügyfelet hosszú távú ügyféllé, és hozza az ajánlásokat.', 'A 8. pont: szerviz. Ettől lesz az ügyfélből tartós kapcsolat.', SC_P.d),
    scFejezet('csapat.jpg', 'MIÉRT?', 'Miért kell, hogy ilyen aktívan vedd ki a részed a munkából?', 'Miért éri meg aktívan részt venni a folyamatban?'),
    scDia(scFej('Ki keresi a több pénzt?', 'A specialista vagy te?') + `
        ${scKartya(96, 166, 500, 450, 1, `${scCim('A specialista keres', '#6b7788')}<div class="spc-muted" style="font-size:16px;line-height:1.5;margin-top:10px">a hitel és a bankszámla közvetítésén (néha lakásbiztosításon).</div>`, '30px')}
        ${scKartya(626, 166, 574, 450, 2, `${scCim('TE keresel', '#0f9b8e')}${scPontok(['a hitelfedezeti megtakarításon', 'a személybiztosításon', 'a lakás-, élet-, KGFB-kombón', 'a nyugdíjcélú megtakarításon', 'a szolgáltatásban rejlő ajánlásokon', 'ha az ügyfél vállalkozást indít, és…'], 17, '#0f9b8e')}`, '30px')}`,
        'A specialista a hitelen keres – te minden máson: megtakarítás, biztosítás, nyugdíj, ajánlás.'),
    scDia(scFej('Figyelj az ügyfélre!', 'Ha te keresel vele többet – figyelj rá!') + ['3+3=7 milliós felújítási támogatás?', '15 milliós felújítási támogatás?', 'Hogyan jutok el a társasház-biztosításhoz?', 'BNO-kódos adókedvezmények?', 'Glamour-napok és EP (beiskolázás) kombinálása?', 'Pénz a hitelkártya-használatból?', 'Kinek kérhető 36 hónapra a vagyonszerzési illeték?', 'Hogyan veszek kedvezőbben autót?', 'Milyen egyéb kedvezmények vannak?'].map((t, i) =>
        `<div ${spcFr(Math.floor(i / 3) + 1)} style="${spcPoz(96 + (i % 3) * 372, 176 + Math.floor(i / 3) * 146, 356, 130)}"><div class="spc-card" style="height:130px;padding:0 24px;display:flex;align-items:center;gap:14px;border-left:6px solid ${['#0e3a6b', SC_P.f, '#0f9b8e', '#e2007a', '#d4891c'][i % 5]}"><span style="font-size:17px;font-weight:600;color:#0e3a6b;line-height:1.35">${t}</span></div></div>`).join(''),
        'Ezek mind olyan kérdések, amikkel értéket adhatsz – és amiből neked is bevétel lesz.'),
    scDia(scFej('Csoportosítsunk', 'Milyen lead adó vagy?') + [
        ['Junior lead adó', ['Ki tud tölteni adatlapokat', 'Aktívan tartja a kapcsolatot az ügyfelekkel', 'Azt csinálja, amit a specialista mond'], SC_KEK],
        ['Medior lead adó', ['Bonyolultabb folyamatokat is ért (adásvétel, hitelfolyamat)', 'Nem kell neki adatlap – tudja, mi kell az ügyféltől, és meg is szerzi', 'Közösen dolgozik és riportol a specialistával'], SC_LILA],
        ['PRO lead adó', ['Úgy dolgozik a specialistával, ahogy akar', 'Profi a teljes folyamatban – a specialista szinte csak adminisztrál', 'Azért ad leadet, hogy időt nyerjen magának'], SC_ZOLD]].map(([c, l, h], i) =>
        `<div ${spcFr(i + 1)} style="${spcPoz(96 + i * 372, 176, 356, 430)}"><div class="spc-card" style="height:430px;overflow:hidden"><div style="background:${h};color:#fff;padding:20px 24px;font-size:22px;font-weight:700">${c}</div><div style="padding:8px 24px 20px">${scPontok(l, 16)}</div></div></div>`).join(''),
        'Junior, medior, pro – a cél, hogy mindenki eljusson a pro szintre.'),
    scUzenet('Walk-in ügyfél', 'Kicsoda a walk-in ügyfél?', 'Aki magától sétál be az ingatlanoshoz vagy a bankba – és ott kap hitelt. Nézzük, ki mit ad neki!', 'Ki a walk-in ügyfél, és mit kap az ingatlanostól, a banktól – és tőlünk?'),
    scDia(scFej('Összehasonlítás', 'Ki mit ad az ügyfélnek?') + `<div ${spcFr(1)} style="${spcPoz(96, 160, 1104, 470)}"><div class="spc-card" style="height:470px;padding:8px 0;overflow:hidden">
        <div style="display:grid;grid-template-columns:200px 1fr 1fr 1fr;font-size:14px;font-weight:700;color:#fff">${['', 'OVB-s tanácsadó', 'Ingatlanos hitelügyintéző', 'Banki ügyintéző'].map((t, i) => `<div style="padding:10px 14px;${i ? `background:${['', SC_ZOLD, SC_ARANY, 'linear-gradient(135deg,#5b6675,#8b98a8)'][i]}` : ''}">${t}</div>`).join('')}</div>
        ${[['Találkozás', 'Hónapokkal a lakásvásárlás előtt', 'A lakásvásárlás során', 'A lakásvásárlás során'], ['Tevékenység', 'Komplex pénzügyi igényfelmérés és tanácsadás', 'Hitelügyintézés', 'Hitelügyintézés'], ['Függetlenség', 'A legjelentősebb bankok termékeinek ismerete', 'A legjelentősebb bankok termékeinek ismerete', 'Csak a saját bank terméke'],
           ['Árazás', 'Egyedi kamat', 'Egyedi kamat', 'Hirdetményi kamat, max. bankon belüli egyedi'], ['Kapcsolódó termékek', 'Kiemelt biztosítási és bankszámla-portfólió', 'Nincs fókusz rajta', '1 biztosító terméke + bankszámla'], ['Szerviz', 'Ügyfélportál, munkamódszer, meglévő ügyfelek kiszolgálása', 'Új ügyfélszerzés a fókusz, nincs munkamódszer', 'A hitelkiváltás nem érdeke']].map(([c, a, b, d], i) =>
            `<div style="display:grid;grid-template-columns:200px 1fr 1fr 1fr;border-bottom:${i < 5 ? '1px solid #eef0f3' : 0};font-size:13.5px;line-height:1.35;min-height:68px;align-items:center"><b style="padding:0 14px;color:#0e3a6b">${c}</b><span style="padding:0 14px;color:#0f6b62;font-weight:600">${a}</span><span style="padding:0 14px;color:#4a5668">${b}</span><span style="padding:0 14px;color:#4a5668">${d}</span></div>`).join('')}</div></div>`,
        'Mi hónapokkal korábban találkozunk az ügyféllel, mindent átlátunk, és utána is ott vagyunk – ez a különbség.'),
    scDia(scFej('Előny és hátrány', 'Az előnyöd – és a hátrányod') + `
        ${scKartya(96, 166, 540, 450, 1, `${scCim('Hamarabb találkozol az ügyféllel, mint amikor ingatlant vesz')}<div class="spc-muted" style="font-size:16.5px;line-height:1.55;margin-top:14px">Előny, mert nálad a labda. Hátrány, mert pont akkor, amikor vásárol, nem vagy ott.</div>`, '30px')}
        ${[['„Nem adom el a lakást, ha nem rajtam keresztül intézed a hitelt!”'], ['„10% foglalót kell adni minden esetben!”']].map(([t], i) => scKartya(670, 166 + i * 232, 530, 218, i + 2, `<div class="spc-muted" style="font-size:14px">Az ingatlanos szerint:</div><div style="font-size:21px;font-weight:700;color:#0e3a6b;margin-top:8px;line-height:1.35">${t}</div><div style="margin-top:12px;font-size:20px;font-weight:800;color:#c2185b">KAMU!</div>`, '26px')).join('')}`,
        'Készítsd fel az ügyfelet: amit az ingatlanos mond, az sokszor nem igaz.'),
    scDia(scFej('Előny', 'Használd ki az előnyöd!') + `
        ${scKartya(96, 176, 530, 200, 1, `${scCim('Készítsd fel az adásvételre')}<div class="spc-muted" style="font-size:16px;line-height:1.5;margin-top:10px">…és hozd el a bankszámláját, hogy lássa: a banki témában is járatos vagy.</div>`)}
        ${scKartya(96, 396, 530, 200, 2, `${scCim('Mondd el, mi az előnye, ha te vagy a tanácsadója')}`)}
        ${scDoboz(660, 176, 540, 420, SC_LILA, '„', 'Komplex szolgáltatást adunk, egyedi kamatokkal és további előnyökkel a többi terméknél. Az ingatlanos csak a hitelt akarja, minél gyorsabban – nem a legjobbat. Mert nem a TE érdekedet nézi.”', 3, 70)}`,
        'Mondd el az ügyfélnek, miért jobb neki, ha te intézed – és miért nem az ingatlanosé a legjobb ajánlat.'),
    scDia(scFej('Feladat', 'Használd a feladatmenedzsmentet!') + `${scKep(96, 166, 640, 450, 'feladat.jpg', 1)}
        ${scDoboz(770, 166, 430, 450, SC_PINK, 'A te bajod!', 'Ha nem használod a feladatmenedzsmentet, nem fogsz plusz pénzhez jutni. A használatáról kérdezd a vezetődet!', 2, 46)}`,
        'Feladatmenedzsment nélkül elvesznek a lehetőségek – kérdezd a vezetődet, hogyan használd.'),
    scDia(scFej('Prémium partnerség', 'Mi az, hogy prémium partnerség?') + `
        ${scDoboz(96, 176, 420, 420, SC_ARANY, 'Prémium', 'partnerség a bankokkal', 1, 56)}
        ${scKartya(550, 176, 650, 420, 2, `<div style="font-size:20px;line-height:1.55;color:#1d2a3a">Magyarországon az OVB a banki partnereivel <b style="color:#0e3a6b">prémium partnerséget</b> alakított ki. Ez azt jelenti, hogy <b style="color:#0f9b8e">egyedi kamatokat</b> tudunk kiharcolni – ennél nincs feljebb.</div>
            <div class="spc-muted" style="font-size:17px;line-height:1.55;margin-top:18px">Ha más szolgáltató is eléri ezt a szintet, akkor sem kaphat máshol jobb kamatkedvezményt az ügyfél.</div>`, '34px')}`,
        'A prémium partnerség miatt nálunk a legjobb a kamat – ennél jobbat máshol sem kap az ügyfél.'),
    scDia(scFej('FPKOSZ', 'Független Pénzügyi Közvetítők Országos Szövetsége') + `
        ${scDoboz(96, 176, 420, 420, SC_KEK, '2022', 'megalakult az FPKOSZ', 1, 90)}
        ${scKartya(550, 176, 650, 420, 2, `<div style="font-size:20px;line-height:1.55;color:#1d2a3a">Az OVB <b style="color:#0e3a6b">alapító tag</b> – az ötletet az Otthon Centrum, a DH és az OVB álmodta meg, ehhez csatlakoztak a többi közvetítők.</div>
            <div style="margin-top:22px;font-size:18px;font-weight:700;color:#0f9b8e;line-height:1.5">Cél: megvédeni a tanácsadókat, és javaslatokkal segíteni az MNB-t, hogy az ügyfelek jobban járjanak.</div>`, '34px')}`,
        'Az OVB alapító tagja a független közvetítők szövetségének.'),
    scDia(scFej('A jövő', 'A jövő tanácsadója most születik!') + `
        ${scKartya(96, 166, 500, 260, 1, `<div style="font-size:16px;line-height:1.55;color:#1d2a3a">Sorra zárnak be a vidéki bankfiókok, mert drága fenntartani őket. Az ott dolgozók jellemzően egy témához értenek – ha szabadságon vannak, nincs ügyintézés. <b style="color:#0e3a6b">A jövő a ti kezetekben van</b>: országosan, bárhonnan dolgozhattok.</div>`, '26px')}
        ${[['Az ügyfélazonosítást és a felmérést te végzed', 'ugyfel'], ['A specialista végigviszi – bankba csak a végén kell menni', 'repulo'], ['Online, ingyen tanítunk meg egy sokat hozó szakmára', 'korte'], ['AVDH-val lassan minden intézhető – nem kell személyesen találkozni a szerződéskötéshez', 'telefon']].map(([t, ik], i) =>
            scKartya(626 + (i % 2) * 290, 166 + Math.floor(i / 2) * 140, 274, 124, i + 2, `<div class="spc-sor" style="gap:12px;align-items:flex-start"><span class="spc-ic" style="width:40px;height:40px;border-radius:13px;background:${SC_SZINEK[i]}">${spcIc(ik, 20)}</span><span style="font-size:14px;font-weight:600;color:#0e3a6b;line-height:1.35">${t}</span></div>`, '18px')).join('')}
        ${scDoboz(96, 450, 1104, 166, SC_ZOLD, 'Tiéd a 75% – a specialistáé a 25%', 'Ha a munkádért te kapod a fizetés 75%-át, legalább a munka 25%-át végezd el rendesen.', 6, 34)}`,
        'A bankfiókok zárnak, a közvetítők szerepe nő. A bevétel 75%-a a tiéd – ennyi munkát tegyél is bele.'),
    scUzenet('Mondd el!', 'Ha nem mondod el a jövendő ügyfeleidnek, a tréning semmit nem ér.', 'Nem kell a kocsmában ezzel kezdeni – de ha a családi ebédnél szóba kerül, hogy Bandika ingatlant vett: <b style="color:#0e3a6b">HAJRÁ – telefonálj rá!</b>', 'A tudás csak akkor ér valamit, ha elmondod – a családban, a barátoknak, mindenkinek.'),
    scUzenet('Lőrinc Róbert', 'Az ügyfeleim tudják: ha ingatlan-adásvétel, akkor Lőrinc Róbertet kell hívni.', '<b style="color:#0e3a6b">A tieid kit hívnak fel?</b>', 'Építsd fel, hogy az ügyfeleid téged hívjanak, ha ingatlan és hitel a téma.', SC_P.d),
    scDia(scFej('Lépésről lépésre', 'Először a bankszámla – majd jöhet a hitel is') + `
        ${scDoboz(96, 176, 540, 420, SC_KEK, 'Fél év', 'alatt szépen felhúzod a bankszámla-témakört a saját ügyfeleidnél', 1, 80)}
        ${[['Majd jöhet a hitel is!', SC_LILA], ['Közben is kiközvetíted a hitelt, ha beakad egy-egy', SC_ZOLD], ['Agilitás kell hozzá – és tudom, hogy ez a nehéz', SC_ARANY], ['Bankszámlát jövőre is lehet cserélni', SC_PINK]].map(([t, h], i) =>
            `<div ${spcFr(i + 2)} style="${spcPoz(670, 176 + i * 108, 530, 96)}"><div style="height:96px;border-radius:20px;background:${h};color:#fff;display:flex;align-items:center;padding:0 26px;font-size:19px;font-weight:700;line-height:1.3">${t}</div></div>`).join('')}`,
        'Ha azon gondolkodsz, hogy Robinak könnyű: fél év alatt felépíthető a bankszámla-témakör, utána jön a hitel.'),
    scDia(scFej('Számok · Lőrinc Róbert', 'Egyéni ES a banki üzletágban') + (() => {
        const A = [['2021', 990], ['2022', 1241], ['2023', 3526], ['2024', 6367], ['2025', 7862], ['2026 (cél)', 8000]], max = 8000, H = 340;
        return `<div ${spcFr(1)} style="${spcPoz(96, 166, 1104, 450)}"><div class="spc-card" style="height:450px;padding:26px 40px 20px;display:flex;align-items:flex-end;gap:34px">${A.map(([e, v], i) =>
            `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%"><b style="font-size:24px;color:${i === 5 ? '#e11d48' : '#0e3a6b'}">${v.toLocaleString('hu-HU')}</b><div style="width:100%;height:${Math.round(v / max * H)}px;margin-top:8px;border-radius:14px 14px 4px 4px;background:${i === 5 ? SC_PINK : [SC_ZOLD, SC_ZOLD, 'linear-gradient(135deg,#1b6aa8,#5cc8ef)', SC_KEK, SC_LILA][i]}"></div><div class="spc-muted" style="font-size:15px;margin-top:10px;font-weight:600">${e}</div></div>`).join('')}</div></div>`; })(),
        'Négy év alatt nyolcszorosára nőtt az egyéni ES a banki üzletágban.'),
    scDia(scFej('Számok · milliárd Ft', 'A jelzáloghitel-piac havi volumene') + (() => {
        const V = [70, 72, 83, 85, 97, 101, 137, 99, 109, 115, 113, 117, 113, 127, 133, 134, 137, 153, 143, 132, 218, 295, 288, 258, 253, 221, 281], W = 980, H = 330;
        const d = scVonal(W, H, V, 350), grid = [0, 100, 200, 300].map(v => `<path d="M0 ${H - v / 350 * H} H${W}" stroke="#eef0f3"/><text x="-10" y="${H - v / 350 * H + 5}" font-size="13" fill="#9aa5b4" text-anchor="end">${v}</text>`).join('');
        const ho = ['2024. jan.', '2024. júl.', '2025. jan.', '2025. júl.', '2026. jan.'].map((t, i) => `<text x="${[0, 6, 12, 18, 24][i] / 26 * W}" y="${H + 26}" font-size="13" fill="#6b7788" text-anchor="middle">${t}</text>`).join('');
        return `<div ${spcFr(1, 'wbal')} style="${spcPoz(96, 166, 1104, 450)}"><div class="spc-card" style="height:450px;padding:24px 30px 0 70px"><svg width="1000" height="380" viewBox="-10 0 1000 380" style="overflow:visible">${grid}${ho}<path d="${d} L${W},${H} L0,${H} Z" fill="${SC_P.a}.12)"/><path d="${d}" fill="none" stroke="${SC_P.f}" stroke-width="4" stroke-linejoin="round"/></svg></div></div>
            <div class="ab spc-muted" style="${spcPoz(96, 625)}font-size:12.5px">Forrás: statisztika.mnb.hu</div>`; })(),
        'A jelzáloghitel-piac két év alatt a négyszeresére nőtt – havi 70 milliárdról közel 300 milliárd forintra.'),
    scDia(scFej('Számok', 'Mit jelent ez egységekben?') + `
        ${scKartya(96, 176, 520, 420, 1, `<div class="spc-muted" style="font-size:15px">2026. március</div><div style="font-size:56px;font-weight:700;color:#0e3a6b;line-height:1.1;margin-top:6px">281 milliárd Ft</div>
            <div class="spc-muted" style="font-size:16px;line-height:1.5;margin-top:18px">Leegyszerűsítve: a jelzáloghiteleknél milliónként kb. <b style="color:#0e3a6b">6,6 ES</b>.</div>`, '34px')}
        ${scDoboz(650, 176, 550, 200, SC_LILA, '1 854 600 ES', 'egyetlen hónap piaca egységekben', 2, 54)}
        ${scDoboz(650, 396, 550, 200, SC_ZOLD, '1 251 855 000 Ft', 'forintban, R3-as szorzóval számolva', 3, 48)}`,
        'Egyetlen hónap jelzáloghitel-piaca közel 1,9 millió ES – R3-as szorzóval 1,25 milliárd forint.'),
    scDia(scFej('Számok', 'Átlagos jelzáloghitel 2025-ben, régiónként') + `${scKartya(96, 160, 640, 470, 1, `<div style="display:grid;grid-template-columns:1fr 150px 160px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#9aa5b4;padding-bottom:6px;border-bottom:2px solid #eef0f3"><span>Régió</span><span style="text-align:right">Átlagos hitel</span><span style="text-align:right">ES = jutalék</span></div>`
            + [['Budapest', '30 480 806', '209 ES = 141 075 Ft'], ['Pest megye', '27 328 427', '187 ES = 126 225 Ft'], ['Dél-Dunántúl', '24 711 585', '170 ES = 114 750 Ft'], ['Közép-Dunántúl', '23 053 196', '157 ES = 105 975 Ft'], ['Dél-Alföld', '22 112 940', '150 ES = 101 250 Ft'], ['Nyugat-Dunántúl', '21 680 585', '148 ES = 99 900 Ft'], ['Észak-Alföld', '20 883 848', '141 ES = 95 175 Ft'], ['Észak-Magyarország', '19 405 162', '132 ES = 89 100 Ft']].map(([r, a, e], i) =>
            `<div style="display:grid;grid-template-columns:1fr 150px 160px;align-items:center;height:46px;border-bottom:${i < 7 ? '1px solid #eef0f3' : 0};font-size:15px"><b style="color:#0e3a6b">${r}</b><span style="text-align:right;color:#4a5668">${a} Ft</span><b style="text-align:right;color:#0f9b8e;font-size:14px">${e}</b></div>`).join(''), '18px 24px')}
        ${scKep(770, 160, 430, 330, 'terkep.jpg', 2)}
        <div ${spcFr(3)} style="${spcPoz(770, 510, 430)}"><div class="spc-muted" style="font-size:12.5px;line-height:1.5">Az OVB saját mérése szerint. Jutalék: R3-as, 1. éves, azonnali szorzóval. A bankszámlák nincsenek benne.</div></div>`,
        'Egy átlagos jelzáloghitel régiótól függően 90–140 ezer forint jutalékot jelent – a bankszámla nélkül.'),
    scUzenet('Összefoglalva', '2008-ig az OVB a hitelezésből nagyon sok bevételt termelt. Most reneszánsza van!', 'És sokkal könnyebb, mint régen.', 'A hitelezés újra az egyik legnagyobb bevételi forrás – és ma sokkal könnyebb, mint régen.'),
    scDia(scFej('Mit csinálok én?', 'Három dolog, amit minden nap csinálok') + [['Gyorsan tanácsot adok', 'Aki ingatlanvásárláson töri a fejét, annak gyorsan tanácsot adok, hogy lássa az összefüggéseket.', 'tanacs'], ['Mindig újabb embert vonok be', 'Ajánlások – minden beszélgetésből.', 'csoport'], ['Képzem magam', 'Szakmailag folyamatosan fejlődöm.', 'korte']].map(([c, s, ik], i) =>
        scKartya(96 + i * 372, 190, 356, 400, i + 1, `<span class="spc-ic" style="width:64px;height:64px;border-radius:20px;background:${SC_SZINEK[i]}">${spcIc(ik, 30)}</span><div style="font-size:26px;font-weight:700;color:#0e3a6b;margin-top:26px;line-height:1.2">${c}</div><div class="spc-muted" style="font-size:17px;line-height:1.55;margin-top:12px">${s}</div>`, '32px')).join(''),
        'Gyors tanács, folyamatos ajánláskérés és szakmai fejlődés – ez a recept.'),
    scDia(`<div class="ab" style="${spcPoz(0, 0, 1280, 720)}background:linear-gradient(135deg,#0e3a6b 0,${SC_P.k} 55%,${SC_P.f} 100%)"></div>
        <div class="ab" data-a="zoom" style="${spcPoz(0, 250, 1280)}text-align:center;font-size:80px;font-weight:700;color:#fff;letter-spacing:-.02em">Köszönöm a figyelmet!</div>
        <div class="ab" data-a="fel" style="${spcPoz(0, 370, 1280)}--d:.2s;text-align:center;font-size:22px;color:rgba(255,255,255,.85)">Lőrinc Róbert · Success szeminárium 2026, Visegrád</div>
        <div class="ab" style="left:50%;bottom:50px;margin-left:-30px">${spcLogo('#fff', 60)}</div>`, 'Köszönöm a figyelmet!'),
    // ---------- Melléklet ----------
    scIdovonal('Melléklet', 'Az ingatlan-adásvétel menete – velem', SC_ADASVETEL, 'Az adásvétel nyolc lépése – a végén a kiváltás, jellemzően kb. egy hónap után.'),
];
SC_DB = SC_DIAK.length;
SC_DIAK.forEach((d, i) => { d.h = d.h.replace(/<div class="ab spc-pgn" data-scszam><\/div>/g, `<div class="ab spc-pgn">Success · ${i + 1} / ${SC_DB}</div>`).replace(/(<div class="ab" data-scszam style="[^"]*">)<\/div>/g, `$1Success · ${i + 1} / ${SC_DB}</div>`); });
// ===== „Kifizetési terv – Financial Education 2026” (Szécsi Márk; a PDF-ből, a Bedolgozás 2026 dizájnjával újraépítve) =====
const KF_K = 'prezi/kifizeto/';
const KF_P = { f: '#0f8f86', d: '#0b5f63', v: '#5cc8bd' };
const KF_TEAL = `linear-gradient(135deg,${KF_P.d},#14a39a)`, KF_ZOLD = 'linear-gradient(135deg,#15803d,#4ade80)', KF_PIROS = 'linear-gradient(135deg,#b91c1c,#f87171)';
const kfDia = (h, j) => ({ t: 'html', j: j || '', h: `<div class="spc" style="--spc-sav:linear-gradient(180deg,#0e3a6b 0,${KF_P.d} 55%,${KF_P.f} 100%);--spc-szin:${KF_P.f}">${h}</div>` });
const kfFej = scFej;
const kfKep = (l, t, w, h, src, k, alairas, kitolt) => `<div ${spcFr(k || 1, 'zoom')} style="${spcPoz(l, t, w, h)}"><div class="spc-card" style="height:${h}px;padding:${kitolt ? 0 : 14}px;display:flex;flex-direction:column;overflow:hidden"><div class="spc-ph" style="flex:1;border-radius:${kitolt ? 0 : 12}px;background-image:url(${KF_K}${src});background-size:${kitolt ? 'cover' : 'contain'};background-repeat:no-repeat;background-position:center;background-color:#fff"></div>${alairas ? `<div class="spc-muted" style="font-size:12px;margin-top:8px">${alairas}</div>` : ''}</div></div>`;
const kfNagyKep = (eb, cim, src, j, alairas) => kfDia(kfFej(eb, cim) + kfKep(96, 160, 1104, 470, src, 1, alairas), j);
// fejezet-elválasztó: balra a cím a sötét sávon, jobbra a fotó
const kfFejezet = (kep, eb, cim, al, j) => kfDia(`<div class="ab" style="${spcPoz(0, 0, 1280, 720)}background:linear-gradient(160deg,#0e3a6b 0,${KF_P.d} 60%,${KF_P.f} 100%)"></div>
    <div class="ab spc-ph" data-a="zoom" style="${spcPoz(640, 0, 640, 720)}background-image:url(${KF_K}${kep});background-position:center"></div>
    <div class="ab" style="${spcPoz(600, 0, 120, 720)}background:linear-gradient(90deg,${KF_P.f},rgba(15,143,134,0))"></div>
    <div class="ab" data-a="fel" style="${spcPoz(90, 250)}font-size:14px;font-weight:600;letter-spacing:.14em;color:${KF_P.v}">${eb}</div>
    <div class="ab" data-a="fel" style="${spcPoz(86, 280, 500)}--d:.1s;font-size:50px;font-weight:700;color:#fff;line-height:1.08;letter-spacing:-.02em">${cim}</div>
    ${al ? `<div class="ab" data-a="fel" style="${spcPoz(90, 420, 460)}--d:.2s;font-size:19px;color:rgba(255,255,255,.85);line-height:1.45">${al}</div>` : ''}
    <div class="ab" style="left:90px;bottom:40px">${spcLogo('#fff', 48)}</div><div class="ab" data-scszam style="left:560px;bottom:40px;font-size:13px;font-weight:600;color:rgba(255,255,255,.8)"></div>`, j);
const kfUzenet = (eb, fo, al, j, szin) => kfDia(`<div class="ab spc-strip"></div><div class="ab spc-eb" data-a="fel" style="top:120px"><b></b>${eb}</div>
    <div class="ab" data-a="fel" style="${spcPoz(96, 160, 1100)}--d:.1s;font-size:46px;font-weight:700;color:${szin || '#0e3a6b'};line-height:1.18;letter-spacing:-.015em">${fo}</div>
    ${al ? `<div ${spcFr(1)} style="${spcPoz(96, 440, 1050)}"><div class="spc-muted" style="font-size:22px;line-height:1.5">${al}</div></div>` : ''}
    <div class="ab spc-lg">${spcLogo('#0e3a6b', 46)}</div><div class="ab spc-pgn" data-scszam></div>`, j);
const kfIdezet = (eb, cim, idezet, szerzo, kep, j) => kfDia(kfFej(eb, cim) + `${kep ? kfKep(96, 166, 380, 450, kep, 1, '', true) : ''}
    <div ${spcFr(2)} style="${spcPoz(kep ? 520 : 140, 196, kep ? 680 : 1000)}"><div style="font-size:${kep ? 34 : 40}px;font-weight:700;color:#0e3a6b;line-height:1.3;letter-spacing:-.01em">„${idezet}”</div>
    <div style="margin-top:24px;font-size:18px;font-weight:600;color:${KF_P.f}">— ${szerzo}</div></div>`, j);
// a pénzkezelés 7 aranyszabálya – az épp tárgyalt szabály kiemelve
const KF_7 = [['Kezdje el megtölteni pénztárcáját', 'Takarítsa meg jövedelmének 10%-át'], ['Ellenőrizze a költségeit', 'Minél többet keres, annál többet költ – ez az emberi természet'],
    ['Tegyen valamit a pénz növelése érdekében', 'Fektesse be, hogy Önnek dolgozzon'], ['Védje kincseit a veszteségektől', ''], ['Tegye otthonát befektetéssé', 'Értéket teremt, ezzel csökkenti megélhetési költségeit'],
    ['Biztosítson jövedelmet a jövőjére', 'Ha már nem tud dolgozni, akkor is legyen elegendő pénze'], ['Javítsa kereseti lehetőségeit', 'Képezze magát tovább']];
const kf7 = (ki, j) => kfDia(kfFej('A pénzkezelés 7 aranyszabálya', ki ? `${ki}. ${KF_7[ki - 1][0]}` : 'Babilon leggazdagabb embere szerint') + KF_7.map(([c, s], i) => { const on = i + 1 === ki;
    return `<div class="ab" style="${spcPoz(96, 168 + i * 66, 1104, 56)}"><div style="height:56px;display:flex;align-items:center;gap:18px;padding:0 22px;border-radius:16px;${on ? `background:${KF_TEAL};color:#fff;box-shadow:0 12px 26px rgba(11,95,99,.28)` : `background:#fff;box-shadow:0 1px 3px rgba(14,58,107,.08);opacity:${ki ? .55 : 1}`}">
        <b style="font-size:22px;width:28px;color:${on ? '#fff' : KF_P.f}">${i + 1}.</b><b style="font-size:${on ? 21 : 18}px;color:${on ? '#fff' : '#0e3a6b'}">${c}</b>${s ? `<span style="font-size:15px;opacity:.8;margin-left:auto">${s}</span>` : ''}</div></div>`; }).join(''), j);
// megtakarítói „fűrész”: pozitív (zöld), negatív (piros) és optimális
function kfFuresz(tip, w, h, cimkek){
    w = w || 980; h = h || 380; const x = v => 40 + v / 100 * (w - 80), y = v => h - 50 - v / 100 * (h - 110);
    const poz = [[0, 0], [12, 14], [12, 6], [30, 26], [30, 12], [50, 40], [50, 22], [72, 54], [72, 34], [92, 78], [92, 0]];
    const neg = [[0, 92], [10, 92], [10, 80], [30, 92], [30, 68], [52, 92], [52, 60], [74, 92], [74, 52], [96, 92]];
    const opt = [[0, 0], [14, 20], [14, 10], [34, 34], [34, 20], [56, 52], [56, 34], [78, 70], [78, 52], [94, 92], [94, 0]];
    const p = tip === 'neg' ? neg : tip === 'opt' ? opt : poz, szin = tip === 'neg' ? '#dc2626' : '#16a34a';
    const ut = 'M' + p.map(([a, b]) => `${x(a).toFixed(1)},${y(b).toFixed(1)}`).join(' L');
    const tengely = tip === 'neg' ? y(92) : y(0);
    const cimk = (cimkek || []).map(([a, b, t]) => `<text x="${x(a)}" y="${y(b) - 14}" font-size="16" font-weight="700" fill="#0e3a6b" text-anchor="middle">${t}</text>`).join('');
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="M${x(0)} ${tengely} H${x(100)}" stroke="#0e3a6b" stroke-width="3"/><path d="M${x(100) - 12} ${tengely - 8} L${x(100)} ${tengely} L${x(100) - 12} ${tengely + 8}" fill="none" stroke="#0e3a6b" stroke-width="3"/>
        <text x="${x(94)}" y="${tengely + 28}" font-size="17" font-weight="700" fill="#0e3a6b" text-anchor="middle">65</text>
        <path d="${ut}" fill="none" stroke="${szin}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" class="spc-rajz"/>${cimk}</svg>`;
}
const KF_POZ_C = [[12, 14, 'Autó'], [30, 26, 'Lakás'], [50, 40, 'Autó'], [72, 54, 'Gyerekek, nyaralás'], [92, 78, 'Nyugdíj']];
const KF_NEG_C = [[10, 80, 'Autó'], [30, 68, 'Lakás'], [52, 60, 'Autó'], [74, 52, 'Gyerekek, nyaralás']];
// görbék: idő + hozam, életbiztosítás, halogatás
function kfIdoHozam(){
    const W = 760, H = 380, x = e => 50 + (e - 23) / 42 * (W - 80), r = .1 / 12, fv = n => 20000 * (Math.pow(1 + r, n) - 1) / r, max = fv(42 * 12) * 1.08, y = v => H - 40 - v / max * (H - 70);
    const pts = []; for(let e = 23; e <= 65.01; e += .5) pts.push(`${x(e).toFixed(1)},${y(fv((e - 23) * 12)).toFixed(1)}`);
    const pts2 = []; for(let e = 53; e <= 65.01; e += .5) pts2.push(`${x(e).toFixed(1)},${y(fv((e - 23) * 12)).toFixed(1)}`);
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path d="M${pts.join(' L')} L${x(65)},${y(0)} L${x(23)},${y(0)} Z" fill="rgba(15,143,134,.18)"/>
        <path d="M${pts2.join(' L')} L${x(65)},${y(0)} L${x(53)},${y(0)} Z" fill="rgba(15,143,134,.35)"/><path d="M${pts.join(' L')}" fill="none" stroke="${KF_P.f}" stroke-width="4"/>
        <path d="M${x(23)} ${y(0)} H${x(65) + 10}" stroke="#0e3a6b" stroke-width="2.5"/>
        ${[23, 35, 53, 65].map(e => `<text x="${x(e)}" y="${H - 14}" font-size="15" font-weight="700" fill="${e === 35 ? '#dc2626' : '#0e3a6b'}" text-anchor="middle">${e}</text>`).join('')}
        <path d="M${x(35)} ${y(0)} V${y(fv(12 * 12)) - 40}" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="6 5"/>
        <text x="${x(38)}" y="${y(fv(30 * 12)) - 10}" font-size="15" font-weight="700" fill="#0e3a6b" text-anchor="middle">első 30 év: ~40 millió</text>
        <text x="${x(59)}" y="${y(fv(42 * 12)) + 20}" font-size="15" font-weight="700" fill="${KF_P.d}" text-anchor="end">utolsó 12 év: ~100 millió</text></svg>`;
}
function kfEletbizt(){
    const W = 900, H = 400, x = e => 60 + e / 36 * (W - 110), y = v => H - 50 - v * (H - 90), f = e => (Math.exp(e / 11) - 1) / (Math.exp(35 / 11) - 1);
    const pts = []; for(let e = 0; e <= 35.01; e += .5) pts.push(`${x(e).toFixed(1)},${y(f(e)).toFixed(1)}`);
    const jel = (e, szin, t1, t2, ty) => `<path d="M${x(e)} ${ty + 12} V${y(0) - 6}" stroke="${szin}" stroke-width="3"/><path d="M${x(e) - 7} ${y(0) - 16} L${x(e)} ${y(0) - 4} L${x(e) + 7} ${y(0) - 16}" fill="none" stroke="${szin}" stroke-width="3"/>
        <text x="${x(e)}" y="${ty - 22}" font-size="16" fill="#6b7788" text-anchor="middle">${t1}</text><text x="${x(e)}" y="${ty}" font-size="18" font-weight="700" fill="${szin}" text-anchor="middle">${t2}</text>`;
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path d="M${x(0)} ${y(0)} H${x(36)}" stroke="#0e3a6b" stroke-width="2.5"/><path d="M${pts.join(' L')}" fill="none" stroke="#0e3a6b" stroke-width="4"/>
        ${jel(5, '#dc2626', 'visszavásárlási érték', 'kamatadó-köteles', 230)}${jel(14, '#16a34a', 'visszavásárlási érték', 'kamatadó-mentes', 130)}
        <path d="M${x(35)} ${y(1)} V${y(0) - 6}" stroke="#16a34a" stroke-width="3" stroke-dasharray="6 5"/>
        ${[[5, '5', '#dc2626'], [10, '10 év', '#dc2626'], [35, '20–35', '#0e3a6b']].map(([e, t, c]) => `<text x="${x(e)}" y="${H - 18}" font-size="17" font-weight="700" fill="${c}" text-anchor="middle">${t}</text>`).join('')}</svg>`;
}
function kfHalogatas(){
    const W = 760, H = 380, x = t => 70 + t / 20 * (W - 110), max = 20e6, y = v => H - 40 - v / max * (H - 70);
    const g = (t, csuszas) => { if(t <= csuszas) return 0; const n = t - csuszas, N = 20 - csuszas; return (csuszas ? 13489849 : 18930471) * (Math.pow(1.12, n) - 1) / (Math.pow(1.12, N) - 1); };
    const a = [], b = []; for(let t = 0; t <= 20.01; t += .25){ a.push(`${x(t).toFixed(1)},${y(g(t, 0)).toFixed(1)}`); b.push(`${x(t).toFixed(1)},${y(g(t, 3)).toFixed(1)}`); }
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path d="M${a.join(' L')} L${b.slice().reverse().join(' L')} Z" fill="rgba(220,38,38,.75)"/>
        <path d="M${a.join(' L')}" fill="none" stroke="#7f1d1d" stroke-width="2"/><path d="M${b.join(' L')}" fill="none" stroke="#475569" stroke-width="2"/><path d="M${x(0)} ${y(0)} H${x(20) + 10}" stroke="#0e3a6b" stroke-width="2.5"/>
        ${[3, 6, 9, 12, 15, 18].map(t => `<text x="${x(t)}" y="${H - 14}" font-size="14" fill="#6b7788" text-anchor="middle">${t} év</text>`).join('')}
        ${[5, 10, 15].map(m => `<text x="${x(0) - 10}" y="${y(m * 1e6) + 5}" font-size="14" fill="#6b7788" text-anchor="end">${m} M</text>`).join('')}</svg>`;
}
const kfPipa = v => v === 2 ? `<span style="width:40px;height:40px;border-radius:50%;background:#16a34a;color:#fff;display:grid;place-items:center;font-size:26px;font-weight:800">+</span>`
    : v === 1 ? `<span style="width:40px;height:40px;border-radius:50%;background:#f59e0b;color:#fff;display:grid;place-items:center;font-size:20px;font-weight:800" title="feltételesen">±</span>`
    : `<span style="width:40px;height:40px;border-radius:50%;background:#dc2626;color:#fff;display:grid;place-items:center;font-size:30px;font-weight:800;line-height:1">−</span>`;
const KF_OPT = [['Magas hozam', 0, 2, 2], ['Hozzáférhetőség', 0, 1, 2], ['Biztonság', 2, 2, 2], ['Rugalmasság', 2, 2, 2], ['Nyugdíj', 0, 2, 2], ['Kamatadó-mentes', 2, 2, 2]];
const kfOptTabla = (j) => kfDia(kfFej('Optimális megtakarítás', 'Mit tud az LTP, az életbiztosítás és a kifizetési terv?') + `<div ${spcFr(1)} style="${spcPoz(150, 166, 980, 460)}"><div class="spc-card" style="height:460px;padding:10px 30px">
    <div style="display:grid;grid-template-columns:1fr 200px 200px 200px;align-items:center;height:64px;border-bottom:2px solid #e3e8f0;font-size:19px;font-weight:700;color:#0e3a6b;text-align:center"><span></span><span>LTP</span><span>Életbiztosítás</span><span style="color:${KF_P.f}">Kifizetési terv</span></div>
    ${KF_OPT.map(([n, ...v]) => `<div style="display:grid;grid-template-columns:1fr 200px 200px 200px;align-items:center;height:62px;border-bottom:1px solid #eef1f6"><b style="font-size:19px;color:#1d2a3a">${n}</b>${v.map((z, i) => `<span class="fr" data-a="zoom" data-k="${i + 2}" style="display:grid;place-items:center">${kfPipa(z)}</span>`).join('')}</div>`).join('')}
    </div></div>`, j || 'Oszloponként: az LTP-nek nincs magas hozama és nem nyugdíjcélú, az életbiztosítás jobb – a kifizetési terv mindenben megfelel.');
const KF_DIAK = [
    // ---------- Nyitás ----------
    kfDia(`<div class="ab" style="${spcPoz(0, 0, 420, 720)}background:linear-gradient(160deg,#0e3a6b 0,${KF_P.d} 60%,${KF_P.f} 100%)"></div>
        <div class="ab" data-a="zoom" style="${spcPoz(250, 110, 500, 500)}border-radius:50%;padding:14px;background:#f7f5f1"><div class="spc-ph" style="width:100%;height:100%;border-radius:50%;background-image:url(${KF_K}f-ul.jpg)"></div></div>
        <div class="ab" style="${spcPoz(56, 60, 320)}font-size:14px;font-weight:600;letter-spacing:.14em;color:rgba(255,255,255,.75);line-height:1.6">FINANCIAL EDUCATION<br>2026</div>
        <div class="ab" style="left:56px;bottom:50px">${spcLogo('#fff', 60)}</div>
        <div class="ab" data-a="fel" style="${spcPoz(810, 150)}font-size:14px;font-weight:600;letter-spacing:.14em;color:${KF_P.f}">TANÁCSADÁS</div>
        <div class="ab" data-a="fel" style="${spcPoz(806, 178, 430)}--d:.1s;font-size:46px;font-weight:700;color:#0e3a6b;line-height:1.08;letter-spacing:-.02em">Kifizetési terv</div>
        <div class="ab spc-muted" data-a="fel" style="${spcPoz(810, 252, 410)}--d:.2s;font-size:18px;line-height:1.45">A pénzkezelés aranyszabályaitól a lezárásig – Szécsi Márk</div>
        ${[['korte', 'Financial Education'], ['befektet', 'Optimális megtakarítás'], ['kulcs', 'Unit-linked előnyei'], ['pipa', 'Lezárás és szerviz']].map(([k, t], i) =>
            `<div ${spcFr(i + 1)} style="${spcPoz(810, 340 + i * 56)}"><div class="spc-sor" style="font-size:19px;font-weight:600"><span class="spc-ic" style="width:42px;height:42px;border-radius:14px;background:${SC_SZINEK[i]}">${spcIc(k, 20)}</span>${t}</div></div>`).join('')}`,
        'Kifizetési terv – a Financial Education tanácsadás menete.'),
    kfDia(kfFej('Mielőtt elkezdjük', 'Hamarosan kezdünk – addig készülj fel!') + [['Kapcsold be a kamerát', 'és tartsd végig bekapcsolva – ebből tudjuk, hogy jelen vagy.', 'ugyfel'], ['Némítsd le a mikrofonod', 'és akkor kapcsold be, ha mondani szeretnél valamit.', 'telefon'], ['Teremts nyugodt környezetet', 'zavartalan helyen, ahol tudsz figyelni.', 'csillag']].map(([c, s, ik], i) =>
        scKartya(96 + i * 372, 190, 356, 380, i + 1, `<span class="spc-ic" style="width:60px;height:60px;border-radius:20px;background:${SC_SZINEK[i]}">${spcIc(ik, 28)}</span><div style="font-size:15px;font-weight:700;color:${KF_P.f};margin-top:24px">${i + 1}.</div><div style="font-size:25px;font-weight:700;color:#0e3a6b;line-height:1.2;margin-top:4px">${c}</div><div class="spc-muted" style="font-size:17px;line-height:1.5;margin-top:10px">${s}</div>`, '32px')).join(''),
        'Kamera be, mikrofon némítva, nyugodt környezet.'),
    kfDia(kfFej('Jegyzetelj!', '„A szó elszáll, az írás megmarad”') + kfKep(96, 170, 520, 440, 'jegyzet.jpg', 1, '', true)
        + [['Látom', '10%', SC_KEK], ['Hallom', '30%', SC_LILA], ['Írom', '50%', KF_TEAL]].map(([c, v, h], i) => scDoboz(660 + i * 184, 250, 168, 260, h, v, c, i + 2, 50)).join(''),
        'Amit látunk, abból 10%, amit hallunk, 30%, amit leírunk, abból 50% marad meg.'),
    kfDia(kfFej('Bemutatkozás', 'Szécsi Márk') + kfKep(96, 166, 380, 450, 'marci.jpg', 1, '', true) + `
        ${[['Születési dátum', '1995. 09. 15.', '#6b7788'], ['OVB kezdés', '2019. 08. 01.', '#16a34a'], ['Fiókvezető', '2020. 10. 01.', '#16a34a'], ['Területi vezető (cél)', '2027. 04. 01.', '#dc2626'], ['Területi igazgató (cél)', '2028. 07. 01.', '#dc2626']].map(([c, d, sz], i) =>
            `<div ${spcFr(2)} style="${spcPoz(520, 170 + i * 70, 680, 58)}--d:${(i * .06).toFixed(2)}s"><div class="spc-card" style="height:58px;padding:0 22px;display:flex;align-items:center;justify-content:space-between"><b style="font-size:18px;color:#0e3a6b">${c}</b><b style="font-size:19px;color:${sz}">${d}</b></div></div>`).join('')}
        ${scKartya(520, 530, 680, 86, 3, `<div class="spc-sor" style="height:100%;gap:16px"><span class="spc-ic" style="background:${KF_TEAL}">${spcIc('stopper')}</span><b style="font-size:18px;color:#0e3a6b">Hobbik:</b><span style="font-size:18px;color:#1d2a3a">futás, úszás, bicikli, snowboard</span></div>`, '0 22px')}`,
        'Pár szó magamról: mikor kezdtem, hol tartok, és mik a következő céljaim.'),
    kfDia(kfFej('Követelmények', 'Mi kell a továbblépéshez?') + scDoboz(160, 200, 440, 380, KF_TEAL, '6 db', 'elemzés', 1, 96) + scDoboz(680, 200, 440, 380, SC_KEK, '100%', 'szóbeli vizsga', 2, 96),
        'Hat elemzés és egy 100%-os szóbeli vizsga.'),
    kfDia(kfFej('Bevezetés', 'Takaríts meg a váratlanra') + `
        ${scKartya(96, 166, 540, 300, 1, `<div style="font-size:21px;font-weight:700;color:#0e3a6b;line-height:1.35">„Ha valaki egy fa árnyékában ül ma, az azért lehetséges, mert valaki más azt a fát sok-sok évvel ezelőtt elültette.”</div><div style="margin-top:12px;font-size:16px;font-weight:600;color:${KF_P.f}">— Warren Buffett</div>
            <div class="spc-muted" style="font-size:15px;line-height:1.5;margin-top:16px">Mindannyian tudjuk, hogy a megtakarítás fontos. Riasztó azonban, hogy sokan nem tesznek félre eleget egy vészhelyzetre – ez a rövidlátó pénzügyi szemlélet miatt van.</div>`, '28px')}
        ${scKartya(96, 486, 540, 130, 2, `<div style="font-size:16px;line-height:1.5;color:#1d2a3a">Kövesd a <b>„magadat fizesd ki először”</b> elvet: amint megkapod a fizetésed, rakj félre a céljaidra. Kérj szakértőt, hogy tudd, hol és mennyit kell befektetned.</div>`, '22px 28px')}
        ${scDoboz(670, 166, 530, 450, KF_TEAL, '„', 'Ne azt takarítsd meg, ami megmarad a kiadásaid után – hanem azt költsd el, ami megmarad a megtakarításaid után.<br><b style="font-size:20px">Először fizess magadnak!</b>', 3, 80)}`,
        'Buffett gondolata: először magadat fizesd ki, és csak a maradékot költsd el.'),
    kfDia(kfFej('Allfinanz szemlélet', 'Az életszínvonal megőrzése a középpontban') + `
        ${scDoboz(470, 290, 340, 200, KF_PIROS, 'Életszínvonal', 'megőrzése', 1, 36)}
        ${[[96, 166, 'Meglévő vagyon optimális befektetése', 'adókedvezmények, TBSZ, egyszeri díjas befektetések, pénztárak', '…azáltal, hogy segítünk eligazodni a pénzügyi termékek és szolgáltatások útvesztőjében.', 'befektet'],
           [96, 430, 'Védelem a kockázatok ellen', 'baleset, betegség, ingatlan, ingóság, gépjármű', '…azáltal, hogy bebiztosítjuk őket a váratlan események negatív anyagi következményei ellen.', 'kulcs'],
           [846, 300, 'Szükséges tőke felépítése', 'nyugdíj-előtakarékosság, gyerekprogram, lakás-előtakarékosság', '…azáltal, hogy időben felkészítjük őket a jövőben várható anyagi kiadásokra.', 'lepcso']].map(([l, t, c, a, s, ik], i) =>
            scKartya(l, t, 354, i === 2 ? 300 : 230, i + 2, `<div class="spc-sor" style="gap:12px;align-items:flex-start"><span class="spc-ic" style="background:${SC_SZINEK[i]}">${spcIc(ik)}</span>${scCim(c)}</div><div class="spc-muted" style="font-size:13.5px;margin-top:8px">${a}</div><div style="font-size:14.5px;line-height:1.45;color:#1d2a3a;margin-top:8px">${s}</div>`, '20px 22px')).join('')}`,
        'Három terület – befektetés, védelem, tőkeépítés – és középen az ügyfél életszínvonalának megőrzése.'),
    kfDia(kfFej('Financial Education', 'Melyikről akar inkább az ügyfél beszélgetni?') + `<div ${spcFr(1, 'zoom')} style="${spcPoz(96, 180, 560, 430)}"><svg width="560" height="430" viewBox="0 0 560 430">
        <path d="M280 10 L370 140 L190 140 Z" fill="#1b6aa8"/><path d="M190 146 L370 146 L455 268 L105 268 Z" fill="${KF_P.f}"/><path d="M100 274 L460 274 L550 410 L10 410 Z" fill="#9ccfe8"/>
        <text x="280" y="124" font-size="14" font-weight="700" fill="#fff" text-anchor="middle">Vagyon kiépítés</text><text x="280" y="215" font-size="22" font-weight="700" fill="#fff" text-anchor="middle">Vagyon felépítés</text><text x="280" y="350" font-size="20" font-weight="700" fill="#0e3a6b" text-anchor="middle">Vagyon biztosítás</text>
        <ellipse cx="280" cy="207" rx="215" ry="58" fill="none" stroke="#dc2626" stroke-width="6"/></svg></div>
        ${scKartya(700, 220, 500, 130, 2, `<div style="font-size:15px;color:#6b7788">Erről nem szívesen beszél…</div><div style="font-size:24px;font-weight:700;color:#dc2626;margin-top:6px">Halál, lakástűz, betegség</div>`, '24px 28px')}
        <div ${spcFr(3)} style="${spcPoz(700, 372, 500)}"><div style="text-align:center;font-size:18px;font-weight:700;color:#6b7788">vagy</div></div>
        ${scKartya(700, 410, 500, 130, 4, `<div style="font-size:15px;color:#6b7788">…erről viszont igen:</div><div style="font-size:24px;font-weight:700;color:#16a34a;margin-top:6px">Cél, ház, autó</div>`, '24px 28px')}`,
        'Az ügyfél a céljairól szeret beszélni, nem a kockázatokról – ezért a vagyon felépítéséből indulunk.'),
    kfDia(kfFej('Financial Education', 'Mire gyűjtünk, és milyen időtávra?') + [['„Napi” tartalék', 'min. 3 havi fizetés', '#e8edf3', '#0e3a6b'], ['Rövid táv', '5 évig', '#9ccfe8', '#0e3a6b'], ['Közép táv', '5–15 év', '#3f9bd6', '#fff'], ['Hosszú táv', '15 év felett', '#1b6aa8', '#fff']].map(([c, s, h, sz], i) =>
        `<div ${spcFr(i + 1)} style="${spcPoz(180, 176 + i * 108, 460, 96)}"><div style="height:96px;border-radius:18px;background:${h};color:${sz};display:flex;align-items:center;justify-content:space-between;padding:0 30px"><b style="font-size:24px">${c}</b><span style="font-size:20px;font-weight:600">${s}</span></div></div>`).join('')
        + `<div ${spcFr(5, 'wbal')} style="${spcPoz(660, 284, 80, 312)}"><svg width="80" height="312" viewBox="0 0 80 312"><path d="M6 4 C40 4 40 20 40 60 V136 C40 150 50 156 74 156 C50 156 40 162 40 176 V252 C40 292 40 308 6 308" fill="none" stroke="#0e3a6b" stroke-width="4"/></svg></div>
        ${scDoboz(770, 360, 400, 150, KF_TEAL, 'Kifizetési terv', 'a rövid, közép és hosszú távú célokra', 5, 40)}`,
        'A napi tartalék mellé a rövid, közép és hosszú távú célokra egyetlen megoldás: a kifizetési terv.'),
    // ---------- Helyes prezentáció ----------
    kfFejezet('f-warmup.jpg', 'HELYES PREZENTÁCIÓ', 'Hogyan prezentáljunk?', 'Jegyzetlap, nagybetűk, egy oldal – egy téma.', 'Néhány szabály, hogy a tanácsadás érthető és követhető legyen.'),
    kfDia(kfFej('Prezentáció', 'A helyes prezentáció szabályai') + ['Minden beszélgetőpartner kapjon 2–3 oldal jegyzetlapot és tollat', 'Látható, nagy betűkkel írjunk', 'Beszéljünk szépen, érthetően', 'Lehetőleg kék és piros színt használjunk az ábrázoláshoz', 'Egy oldalra csak egy téma kerüljön', 'Mindig mondjuk, amit csinálunk: „Most ezt felírom…”, „Ezt a kört szimbolikusan ennek rajzolom…”'].map((t, i) =>
        `<div ${spcFr(Math.floor(i / 2) + 1)} style="${spcPoz(96 + (i % 2) * 552, 176 + Math.floor(i / 2) * 146, 536, 130)}"><div class="spc-card" style="height:130px;padding:0 24px;display:flex;align-items:center;gap:18px"><span class="spc-ic" style="width:46px;height:46px;border-radius:15px;background:${SC_SZINEK[i % 5]}"><b style="font-size:19px">${i + 1}</b></span><span style="font-size:18px;font-weight:600;color:#0e3a6b;line-height:1.35">${t}</span></div></div>`).join(''),
        'Hat egyszerű szabály a jó prezentációhoz.'),
    // ---------- A pénzkezelés 7 aranyszabálya ----------
    kfFejezet('f-lezaras.jpg', 'FINANCIAL EDUCATION', 'A pénzkezelés 7 aranyszabálya', 'George S. Clason: Babilon leggazdagabb embere', 'A pénzkezelés hét aranyszabálya – Babilon leggazdagabb embere nyomán.'),
    kfDia(kfFej('Financial Education', 'Babilon leggazdagabb embere') + kfKep(96, 166, 380, 450, 'babilon.jpg', 1) + `
        ${scKartya(520, 200, 680, 170, 2, `<div style="font-size:16px;color:#6b7788">Több mint 3 millió példányban világszerte</div><div style="font-size:28px;font-weight:700;color:#0e3a6b;margin-top:8px">George S. Clason</div>`, '30px')}
        ${scDoboz(520, 400, 680, 200, KF_TEAL, 'Tanulság', 'A jólét nem a szerencsén, hanem az önfegyelmen, a pénzügyi szabályok követésén és a hosszú távú gondolkodáson múlik.', 3, 34)}`,
        'A jólét nem szerencse kérdése: önfegyelem, szabályok és hosszú távú gondolkodás.'),
    kf7(1, '1. szabály: takarítsa meg jövedelmének 10%-át.'), kf7(2, '2. szabály: ellenőrizze a költségeit.'), kf7(3, '3. szabály: fektesse be, hogy a pénz dolgozzon.'),
    kfDia(kfFej('Financial Education', 'Ön dolgozik a pénzért – vagy a pénz Önért?') + kfKep(96, 160, 1104, 470, 'baruch.jpg', 1, 'Bernard Mannes Baruch (1870–1965)'),
        '„Ezerféleképpen lehet megszabadulni a pénztől, de csak két módon lehet hozzájutni: vagy pénzért dolgozunk, vagy a pénz nekünk dolgozik.”'),
    kfDia(kfFej('Financial Education', 'A sikeres befektetés időt és türelmet igényel') + kfKep(96, 160, 1104, 470, 'buffett.jpg', 1, 'Warren Buffett'),
        '„Nem lehet gyereket egy hónap alatt azzal, hogy 9 nő teherbe esik.” – néhány dolog csak időt vesz igénybe.'),
    kfIdezet('Kamatos kamat csodája', 'A világ nyolcadik csodája', 'A kamatos kamat a világ nyolcadik csodája. Aki megérti, kapja… aki nem, az megfizeti.', 'Albert Einstein', 'einstein.jpg', 'Einstein szerint a kamatos kamat a világ nyolcadik csodája.'),
    kfDia(kfFej('Nyugdíj-megtakarítási formák', 'Hogyan lehet elérni 25 000 000 Ft-ot?') + [['35 év', [['3%', '34 000'], ['6%', '18 250'], ['9%', '9 250']]], ['45 év', [['3%', '22 250'], ['6%', '9 500'], ['9%', '1 500']]]].map(([ev, l], i) =>
        `<div ${spcFr(i + 1)} style="${spcPoz(96 + i * 560, 176, 544, 430)}"><div class="spc-card" style="height:430px;overflow:hidden"><div style="background:${i ? KF_TEAL : SC_KEK};color:#fff;padding:18px 28px;font-size:24px;font-weight:700">${ev} megtakarítási idő</div>
            ${l.map(([h, o], k) => `<div style="display:flex;align-items:center;justify-content:space-between;height:120px;padding:0 30px;border-bottom:${k < 2 ? '1px solid #eef1f6' : 0}"><span style="font-size:22px;color:#6b7788">${h} hozam</span><span><b style="font-size:36px;color:${k === 2 ? '#dc2626' : '#0e3a6b'}">${o} Ft</b><span class="spc-muted" style="font-size:16px"> / hó</span></span></div>`).join('')}</div></div>`).join(''),
        'Minél hosszabb az idő és magasabb a hozam, annál kevesebb havi befizetés kell ugyanahhoz a célhoz.'),
    kf7(4, '4. szabály: védje kincseit a veszteségektől.'),
    kfDia(kfFej('Befektetési egységhez kötött életbiztosítás', 'Mi az a unit-linked?') + `${scDoboz(96, 176, 1104, 200, KF_TEAL, 'Unit-linked', 'más néven befektetési egységekhez kötött életbiztosítás', 1, 56)}
        ${scKartya(96, 400, 540, 216, 2, `${scCim('Hogyan működik?')}<div style="font-size:17px;line-height:1.55;color:#1d2a3a;margin-top:10px">A szerződő által befizetett díjakat a biztosító a szerződő által kiválasztott befektetési alapokba fekteti – a lejáratkori kifizetést ezen alapok hozama határozza meg.</div>`, '28px')}
        ${scKartya(660, 400, 540, 216, 3, `${scCim('Miért jó?')}<div style="font-size:17px;line-height:1.55;color:#1d2a3a;margin-top:10px">Rugalmasság, és a klasszikus életbiztosításokénál magasabb hozam.</div>`, '28px')}`,
        'A unit-linked befektetési egységekhez kötött életbiztosítás: a hozamot a választott alapok adják.'),
    kf7(5, '5. szabály: tegye otthonát befektetéssé.'), kf7(6, '6. szabály: biztosítson jövedelmet a jövőjére.'),
    kfDia(kfFej('Financial Education', 'A pénz két legjobb barátja: az idő és a hozam') + `
        ${scKartya(96, 166, 330, 450, 1, `${scCim('Tételezzük fel:')}${scPontok(['23-tól 65 éves korig', 'havi 20 000 Ft', '10% éves hozam'], 17)}
            <div style="margin-top:22px;font-size:15px;font-weight:700;color:#dc2626">Ha csak 35 évesen kezdi:</div><div style="font-size:15px;line-height:1.5;color:#1d2a3a;margin-top:4px">12 évvel kevesebb áll rendelkezésére. Minél korábbi a kezdőpont, annál értékesebb egy év.</div>`, '26px')}
        <div ${spcFr(2, 'wbal')} style="${spcPoz(450, 166, 760, 380)}">${kfIdoHozam()}</div>
        ${scDoboz(450, 540, 750, 76, KF_TEAL, '≈ 135 000 000 Ft 65 éves korra', '', 3, 30)}`,
        'Az első 30 év kb. 40 milliót hoz, az utolsó 12 év már kb. 100 milliót – ezért számít minden korábbi év.'),
    kf7(7, '7. szabály: javítsa kereseti lehetőségeit.'),
    // ---------- Warm up ----------
    kfFejezet('f-ul.jpg', 'WARM UP', 'Letisztázó kérdések', 'Meglepetés, ajándék – és a célok újbóli átbeszélése.', 'A második találkozó eleje: ráhangolódás és a célok tisztázása.'),
    kfNagyKep('Warm up', 'Meglepetés – ajándék', 'warmup.jpg', 'Egy apró ajándék, egy kávé – jó hangulatban indul a beszélgetés.'),
    kfDia(kfFej('Letisztázó kérdések', 'Mielőtt a megoldást megmutatjuk') + ['A céljai változtak-e az elemzésünk óta? Még mindig ezek a céljai, vágyai?', 'Ezeknek a céloknak az elérésére havi szinten 20–30 000 Ft-ot félretenni – rendelkezésére áll-e az összeg, amiről szó volt?', 'Most aktuális? (az elemzőfüzet 2. oldalán megjelölt témák)', 'Egyedül dönt, vagy jelen van az a személy, aki segíti Önt?'].map((t, i) =>
        `<div ${spcFr(i + 1)} style="${spcPoz(96, 170 + i * 112, 1104, 98)}"><div class="spc-card" style="height:98px;padding:0 28px;display:flex;align-items:center;gap:20px"><span class="spc-ic" style="width:48px;height:48px;border-radius:16px;background:${SC_SZINEK[i]}"><b style="font-size:20px">${i + 1}</b></span><span style="font-size:20px;font-weight:600;color:#0e3a6b;line-height:1.35">${t}</span></div></div>`).join(''),
        'Négy kérdés: változtak-e a célok, megvan-e az összeg, aktuális-e, és egyedül dönt-e.'),
    kfNagyKep('Te mire vágysz?', 'Miről álmodsz?', 'almok.jpg', 'Mire vágyik az ügyfél? Utazás, autó, otthon, család…'),
    kfNagyKep('Te mire vágysz?', 'A célokból valóság lesz', 'almok2.jpg', 'A célokból – ha jól tervezünk – valóság lesz.'),
    // ---------- Pozitív / negatív megtakarító ----------
    kfDia(kfFej('Pozitív megtakarító', 'Előbb gyűjt, aztán költ') + `<div ${spcFr(1, 'wbal')} style="${spcPoz(110, 170, 980, 380)}">${kfFuresz('poz', 980, 380, KF_POZ_C)}</div>
        ${scDoboz(820, 540, 380, 80, KF_ZOLD, '+1% – +11%', '', 2, 32)}`,
        'A pozitív megtakarító előbb gyűjt, és a megtakarításából vásárol – a pénze közben kamatozik: +1% és +11% között.'),
    kfDia(kfFej('Hitelek', 'Mik lehetnek a következmények?') + kfKep(820, 166, 380, 450, 'zseb.jpg', 1) + ['Egzisztenciák mennek tönkre', 'Totális eladósodás', 'A fiatalok nem jönnek ki a káoszból', 'Függőség a bankoktól', 'Elvész az átláthatóság', 'Sokszor már a családalapítás előtt eladósodottság'].map((t, i) =>
        `<div ${spcFr(2)} style="${spcPoz(96, 166 + i * 76, 690, 64)}--d:${(i * .06).toFixed(2)}s"><div class="spc-card" style="height:64px;padding:0 22px;display:flex;align-items:center;gap:14px;border-left:6px solid #dc2626"><span style="font-size:19px;font-weight:600;color:#0e3a6b">${t}</span></div></div>`).join(''),
        'A hitelek következményei: eladósodás, függőség, átláthatatlanság.'),
    kfUzenet('Hitelek', 'A hitel célja, hogy segítsen – átmenetileg megoldja a dolgokat.', 'Nem pedig az, hogy <b style="color:#dc2626">abból éljenek az emberek!</b>', 'A hitel átmeneti segítség, nem életforma.'),
    kfDia(kfFej('Hitelek', 'Milyen hitelekkel találkozunk?') + [['Diákhitel', 'korte'], ['Folyószámlahitel', 'kiert'], ['Személyi kölcsön', 'ugyfel'], ['Hitelkártya', 'kulcs'], ['Részletfizetés', 'reteg']].map(([t, ik], i) =>
        scKartya(96 + (i % 3) * 372, 190 + Math.floor(i / 3) * 210, 356, 190, i + 1, `<span class="spc-ic" style="width:56px;height:56px;border-radius:18px;background:${KF_PIROS}">${spcIc(ik, 26)}</span><div style="font-size:24px;font-weight:700;color:#0e3a6b;margin-top:22px">${t}</div>`, '30px')).join(''),
        'Diákhitel, folyószámla, személyi kölcsön, hitelkártya, részletfizetés.'),
    kfDia(kfFej('Negatív megtakarító', 'Előbb költ, aztán törleszt') + `<div ${spcFr(1, 'wbal')} style="${spcPoz(110, 170, 980, 380)}">${kfFuresz('neg', 980, 380, KF_NEG_C)}</div>
        <div ${spcFr(1)} style="${spcPoz(130, 160)}"><b style="font-size:16px;color:#dc2626">Gondtalan élet</b></div>
        ${scDoboz(820, 540, 380, 80, KF_PIROS, '−5% – −30%', '', 2, 32)}`,
        'A negatív megtakarító előbb vásárol hitelből, aztán törleszt – a kamatot ő fizeti: −5% és −30% között.'),
    kfDia(kfFej('Pozitív / negatív megtakarító', 'Mekkora a különbség?') + `
        ${scKartya(96, 176, 440, 200, 1, `<div style="font-size:16px;color:#6b7788">Pozitív megtakarító</div><div style="font-size:44px;font-weight:700;color:#16a34a;margin-top:6px">+1% – +11%</div>`, '30px')}
        ${scKartya(96, 410, 440, 200, 2, `<div style="font-size:16px;color:#6b7788">Negatív megtakarító</div><div style="font-size:44px;font-weight:700;color:#dc2626;margin-top:6px">−5% – −30%</div>`, '30px')}
        ${scDoboz(580, 176, 620, 434, KF_TEAL, '41%', 'akár ekkora is lehet a különbség a két életút között – ugyanazokkal a célokkal', 3, 150)}`,
        'Ugyanazok a célok, mégis akár 41% különbség – attól függően, hogy előbb gyűjtünk vagy előbb költünk.'),
    // ---------- Optimális megtakarítás ----------
    kfOptTabla(),
    kfDia(kfFej('Lakástakarékpénztárak', 'Az LTP feltételei (2018. 10. 26-tól)') + [['Havi befizetés', '10 000 – 100 000 Ft'], ['Betéti kamat', '0,1%'], ['Kamatbónusz', '5–30%'], ['EBKM', '−1,74% – +5,09%']].map(([c, v], i) =>
        scKartya(96 + (i % 2) * 280, 176 + Math.floor(i / 2) * 150, 264, 134, i + 1, `<div style="font-size:15px;color:#6b7788">${c}</div><div style="font-size:26px;font-weight:700;color:#0e3a6b;margin-top:8px">${v}</div>`, '24px')).join('')
        + scKartya(660, 176, 540, 284, 5, `${scCim('Lakáskölcsön a végén')}<div style="font-size:16.5px;line-height:1.55;color:#1d2a3a;margin-top:10px">A megtakarítási idő végén 6,9%-os kamattal (<b>THM: 8,42%</b>) igényelheti a lakáskölcsönt, amivel kiegészítheti az addig gyűjtött megtakarításait. Ha előbb kellene a szerződéses összeg, az áthidaló szakaszban jóval magasabb kamattal igényelheti a hitelt.</div><div class="spc-muted" style="font-size:13px;margin-top:10px">Fundamenta esetén</div>`, '28px')
        + scKartya(96, 490, 1104, 126, 6, `${scCim('Kinek ajánljuk?')}<div style="font-size:15px;line-height:1.5;color:#1d2a3a;margin-top:8px">Aki lakást, házat vásárolna vagy cserélne · felújítást, bővítést tervez · telket vásárolna · lakáscélú hitelét kiváltaná · gyermekei jövőjéről gondoskodna · társasházaknak, lakásszövetkezeteknek</div>`, '22px 28px'),
        'Az LTP biztos, de alacsony hozamú, és csak lakáscélra jó.'),
    kfDia(kfFej('Életbiztosítás', 'Mikor válik adómentessé a megtakarítás?') + `<div ${spcFr(1, 'wbal')} style="${spcPoz(96, 176, 900, 400)}">${kfEletbizt()}</div>
        ${scKartya(960, 176, 240, 240, 2, `<div style="font-size:14px;color:#6b7788">Hazai piacon befektető pénzintézetnél</div><div style="font-size:30px;font-weight:700;color:#0e3a6b;margin-top:4px">3–5%</div><div style="font-size:14px;color:#6b7788;margin-top:14px">Nemzetközi piacon</div><div style="font-size:30px;font-weight:700;color:${KF_P.f};margin-top:4px">5–10%</div>`, '22px')}
        ${scDoboz(960, 440, 240, 160, KF_TEAL, '10 év', 'után adómentes – előtte 15% kamatadó', 3, 40)}`,
        '10 év után a megtakarítás kamatadó-mentes; előtte 15% kamatadót kell fizetni.'),
    kfDia(kfFej('Optimális megtakarítás', 'Célok egymás után – a megtakarításból') + `<div ${spcFr(1, 'wbal')} style="${spcPoz(110, 170, 980, 420)}">${kfFuresz('opt', 980, 420, [[14, 20, 'Autó'], [34, 34, 'Lakás'], [56, 52, 'Kert, otthon'], [78, 70, 'Felújítás'], [94, 92, 'Nyugdíj']])}</div>`,
        'Egy jól felépített megtakarításból a célok egymás után valósulnak meg, és a végén ott a nyugdíj.'),
    // ---------- A megoldás ----------
    kfDia(kfFej('A megoldás', 'Megtakarítási kalkuláció – példa') + `${scDoboz(96, 176, 400, 430, KF_TEAL, '55,8 M Ft', '20 év után felvehető összeg', 1, 58)}
        <div ${spcFr(2)} style="${spcPoz(530, 176, 670, 430)}"><div class="spc-card" style="height:430px;padding:14px 30px">${[['Kezdő díj és gyakoriság', '75 000 Ft / hó'], ['Díjfizetési mód', 'átutalás'], ['Éves díjemelés', '5,00% / év'], ['Kezdő éves díj', '900 000 Ft'], ['Megtakarítási időtáv', '20 év'], ['Hozam', '9,00% / év'], ['Összes befizetés', '29 759 172 Ft']].map(([c, v], i) =>
            `<div style="display:flex;justify-content:space-between;align-items:center;height:57px;border-bottom:${i < 6 ? '1px solid #eef1f6' : 0}"><span style="font-size:17px;color:#6b7788">${c}</span><b style="font-size:19px;color:#0e3a6b">${v}</b></div>`).join('')}</div></div>`,
        'Egy valós kalkuláció: havi 75 000 Ft, évi 5% díjemeléssel, 20 évre, 9%-os hozammal – a végén 55,8 millió.'),
    kfNagyKep('A megoldás', 'Összefoglaló – így nő a megtakarítás', 'kalk-grafikon.jpg', 'A 20. év végén a kifizetési megtakarítás 55 783 248 Ft.'),
    kfNagyKep('A megoldás', 'A számlák alakulása évről évre', 'kalk-tabla.jpg', 'Évről évre látszik a befizetés és a felvehető összeg.'),
    kfDia(kfFej('A megoldás', 'Mit jelent ez a gyakorlatban?') + `
        ${scKartya(96, 176, 540, 430, 1, `${scCim('Lejárati összeg folyamatos felhasználása')}<div style="font-size:17px;line-height:1.6;color:#1d2a3a;margin-top:12px">A megjelölt havi összeg (<b>200 000 Ft mai vásárlóértéken</b>) a lejárati értékből (45 661 163 Ft) összesen <b>8 évig és 10 hónapig</b> biztosítható, évi 7,00% hozam és 1% költség mellett.</div><div class="spc-muted" style="font-size:13.5px;line-height:1.5;margin-top:12px">A számítás során a havi szolgáltatás vásárlóértéke (3,00% inflációval) mindvégig állandó; szemléltető jellegű.</div>`, '30px')}
        ${scKartya(664, 176, 536, 260, 2, `${scCim('Ha később indítja', '#dc2626')}<div style="font-size:17px;line-height:1.6;color:#1d2a3a;margin-top:12px">Ha <b>12 hónappal később</b> indítja a megtakarítását, a lejárati összeg <b style="color:#dc2626">3 902 047 Ft-tal, 9%-kal kevesebb</b>.</div>`, '30px')}
        ${scDoboz(664, 460, 536, 146, KF_PIROS, '−3,9 M Ft', 'egyetlen év halogatás ára', 3, 44)}`,
        'A lejárati összegből közel 9 évig fizethető havi 200 ezer forint – és már egy év halogatás is 3,9 millióba kerül.'),
    kfDia(kfFej('UL rendszeres díjas megtakarítás', 'Ne hagyjuk, hogy az ügyfél halogassa!') + `<div ${spcFr(1, 'wbal')} style="${spcPoz(96, 176, 760, 380)}">${kfHalogatas()}</div>
        ${scKartya(880, 176, 320, 120, 2, `<div style="font-size:14px;color:#6b7788">Halogatás nélkül</div><div style="font-size:26px;font-weight:700;color:#0e3a6b;margin-top:4px">18 930 471 Ft</div>`, '22px')}
        ${scKartya(880, 310, 320, 120, 3, `<div style="font-size:14px;color:#6b7788">36 hónap halogatással</div><div style="font-size:26px;font-weight:700;color:#475569;margin-top:4px">13 489 849 Ft</div>`, '22px')}
        ${scDoboz(880, 446, 320, 160, KF_PIROS, '−5 440 622 Ft', 'különbség: −29%', 4, 30)}
        <div class="ab spc-muted" style="${spcPoz(96, 580, 760)}font-size:13px">20 év, havi 25 000 Ft, 7% hozam, 5% index · Forrás: Koncepciókészítő</div>`,
        'Három év halogatás 5,4 millió forintba – a végösszeg 29%-ába – kerül.'),
    // ---------- Befektetési alapok ----------
    kfNagyKep('Eszközalapok teljesítménye', '2015. 08. 01-től', 'alapok2015.jpg', 'Az eszközalapok teljesítménye 2015-től.'),
    kfNagyKep('Eszközalapok teljesítménye', '2020. 08. 01-től', 'alapok2020.jpg', 'Az eszközalapok teljesítménye 2020-tól.'),
    kfNagyKep('Partnereink alapjai', 'Generali alapok teljesítménye', 'generali.jpg', 'A Generali alapjai.'),
    kfNagyKep('Partnereink alapjai', 'Uniqa alapok teljesítménye', 'uniqa.jpg', 'Az Uniqa alapjai.'),
    kfDia(kfFej('A pénz útja', 'Ki keres a pénzünkön?') + [['Bankbetét', 'A bank 1–1,5%-ot ad a pénzünkért…', '1–1,5%', SC_KEK, 'kiert'], ['A bank kihelyezi', '…és a vállalatoknak 5–10%-ért adja tovább.', '5–10%', SC_LILA, 'befektet'], ['Befektetési alap', 'Közvetlenül a vállalatokba fektetve a hozam a miénk.', '5–10%', KF_TEAL, 'lepcso']].map(([c, s, v, h, ik], i) =>
        scKartya(96 + i * 372, 190, 356, 400, i + 1, `<span class="spc-ic" style="background:${h}">${spcIc(ik)}</span><div style="font-size:24px;font-weight:700;color:#0e3a6b;margin-top:20px">${c}</div><div class="spc-muted" style="font-size:16px;line-height:1.5;margin-top:10px">${s}</div><div style="font-size:46px;font-weight:700;color:${i === 2 ? KF_P.f : '#0e3a6b'};margin-top:28px">${v}</div>`, '30px')).join(''),
        'A bank 1–1,5%-ot ad, és 5–10%-ot keres a pénzünkön – befektetési alappal ez a hozam a miénk.'),
    kfNagyKep('Befektetési alap', 'Sok befektető – közös vagyonkezelés', 'befalap.jpg', 'Sok kis befektető pénzét a vagyonkezelő nagy, erős vállalatokba fekteti.'),
    kfNagyKep('Diverzifikáció', 'Gazdasági területek', 'gazdasag.jpg', 'Sokféle iparágba fektetve kisebb a kockázat.'),
    kfNagyKep('Diverzifikáció', 'Világszerte', 'vilag.jpg', 'A világ minden fontos tőzsdéjén jelen vannak az alapok.'),
    kfNagyKep('Befektetési alapok', 'Portfólió befektetési alapokból', 'portfolio.jpg', 'Kockázatcsökkentés és nyereség-optimalizálás: portfólió több alapból.'),
    kfNagyKep('Iparágak', 'Amire mindig szükség lesz', 'iparagak.jpg', 'Energia, nyersanyag, élelmiszer, gépjármű – ezekre mindig lesz kereslet.'),
    kfNagyKep('Alapok nettó teljesítménye', '2017. 12. 01. – 2024. 03. 08.', 'alapok-uj.jpg', 'A partnerek alapjainak nettó teljesítménye forintban.'),
    kfNagyKep('Alapok nettó teljesítménye', '2023. 03. 02. – 2024. 03. 08.', 'alapok-uj2.jpg', 'Az elmúlt egy év teljesítménye.'),
    // ---------- Unit-linked előnyei ----------
    kfFejezet('f-vege.jpg', 'KIFIZETÉSI TERV', 'A unit-linked előnyei', '', 'A kifizetési terv (unit-linked) hat legfontosabb előnye.'),
    kfDia(kfFej('Unit-linked előnyei', 'Miért a kifizetési terv?') + [['Hosszú távon magas hozamokat eredményez', 'befektet'], ['Magas hozam mellett biztosítási védelmet is nyújt', 'kulcs'], ['A kezdeti évek után rugalmasan módosítható, ha változik az élethelyzet', 'eszkoz'], ['Hozzáférhetőség', 'kiert'], ['Adókedvezmény', 'csillag'], ['Akár nyugdíjcélra is', 'nyugdij']].map(([t, ik], i) =>
        scKartya(96 + (i % 3) * 372, 176 + Math.floor(i / 3) * 222, 356, 206, i + 1, `<span class="spc-ic" style="background:${SC_SZINEK[i % 5]}">${spcIc(ik)}</span><div style="margin-top:18px;font-size:20px;font-weight:700;color:#0e3a6b;line-height:1.3">${t}</div>`, '26px')).join(''),
        'Hozam, védelem, rugalmasság, hozzáférés, adókedvezmény – és nyugdíjcélra is jó.'),
    // ---------- Lezárás ----------
    kfFejezet('f-lezaras.jpg', 'TANÁCSADÁS LEZÁRÁSA', 'Lezárás és kifogáskezelés', '', 'A tanácsadás lezárása és a kifogások kezelése.'),
    kfNagyKep('Prémium partneri termékeink', 'Generali, Uniqa, Signal', 'premium.jpg', 'Prémium partneri termékeink.'),
    kfDia(kfFej('Lezárás', 'Hogyan zárjuk le a tanácsadást?') + `
        ${['A nyomtatott anyagokat egymás mellé téve összefoglaljuk még egyszer a lényeget', 'Röviden kiemeljük és felsoroljuk az előnyöket', '„Van-e ezekhez valamilyen kérdése?”', '„Hogy tetszik Önnek a személyre szabott pénzügyi koncepciója?”'].map((t, i) =>
            `<div ${spcFr(1)} style="${spcPoz(96, 170 + i * 82, 560, 70)}--d:${(i * .06).toFixed(2)}s"><div class="spc-card" style="height:70px;padding:0 22px;display:flex;align-items:center;gap:14px"><span class="spc-ic" style="width:36px;height:36px;border-radius:12px;background:${SC_SZINEK[i]}"><b style="font-size:15px">${i + 1}</b></span><span style="font-size:16px;font-weight:600;color:#0e3a6b;line-height:1.35">${t}</span></div></div>`).join('')}
        ${scDoboz(690, 170, 510, 440, KF_TEAL, 'A legfontosabb', '„Ezt a megtakarítást jövő hónap elsejétől tudjuk elindítani! Ehhez most lenne szükségünk személyire, lakcímkártyára, adókártyára.”<br><br>„Van-e valami akadálya, hogy most kitöltsük az ajánlatokat?”', 2, 36)}`,
        'Összefoglalás, előnyök, kérdések – és a legfontosabb: a konkrét indulás és az ajánlat kitöltése.'),
    kfUzenet('Lezárás', 'Mindig ott lesz gyorsabb eladás, ahol jó a hangulat.', '', 'A jó hangulat a legjobb lezárás.'),
    kfDia(kfFej('Hibák a tanácsadás során', 'Hard selling helyett heart selling') + `
        ${scKartya(96, 170, 360, 150, 1, `<div style="font-size:15px;color:#6b7788">Ne így…</div><div style="font-size:32px;font-weight:700;color:#dc2626;margin-top:6px">Hard selling</div>`, '28px')}
        ${scKartya(480, 170, 360, 150, 2, `<div style="font-size:15px;color:#6b7788">…hanem így</div><div style="font-size:32px;font-weight:700;color:#16a34a;margin-top:6px">Heart selling</div><div class="spc-muted" style="font-size:13px">az ügyfél hangulata a legfontosabb</div>`, '28px')}
        ${scDoboz(864, 170, 336, 150, KF_TEAL, 'Bizalom', '= szimpátia × idő', 3, 36)}
        ${scKartya(96, 344, 1104, 272, 4, `${scPontok(['Mindig figyelni kell, hogy legyen elegendő szünet a beszélgetés alatt!', 'Hagyni kell időt, hogy átgondolja az ügyfél! (ásott kút)'], 17)}
            <div style="margin-top:18px;font-size:17px;line-height:1.55;color:#1d2a3a"><b>Ügyfél:</b> „Ezen még gondolkoznom kell!”<br><b style="color:${KF_P.f}">Tanácsadó:</b> „Természetesen! Én is pontosan ebből indultam ki! Akkor gondoljuk végig együtt, mert amíg itt vagyok, könnyen tudok válaszolni a felmerülő kérdéseire.”</div>`, '28px')}`,
        'Heart selling: türelem, szünet, és a „gondolkoznom kell” helyett közös végiggondolás.'),
    kfDia(kfFej('Lezárás', 'A bizalom egy híd') + kfKep(96, 166, 640, 450, 'hid.jpg', 1, '', true) + `<div ${spcFr(2)} style="${spcPoz(780, 230, 420)}"><div style="font-size:36px;font-weight:700;color:#0e3a6b;line-height:1.3">„A bizalom egy híd az információhiány és a pozitív döntés között!”</div></div>`,
        'A bizalom köti össze az információhiányt és a döntést.'),
    // ---------- UL rendszeres díjas ----------
    kfFejezet('f-zaro.jpg', 'TERMÉK', 'UL rendszeres díjas megtakarítás', 'Hosszú távú megtakarítási program, rugalmassági elemekkel.', 'A rendszeres díjas unit-linked megtakarítás felépítése.'),
    kfDia(kfFej('UL rendszeres díjas megtakarítás', 'Két rész: rendszeres és eseti') + [['Rendszeres megtakarítási rész', 'Folyamatos, akár kisebb összegű – „kényszer” – befizetések, hogy hosszú távon egy nagyobb tőke épüljön fel.', SC_KEK], ['Eseti megtakarítási rész', 'Kiegészítő megtakarítási-befektetési lehetőség a rendszeres felett, kisebb vagy nagyobb összegekkel (likviditás, hozam, középtávú célok, adóoptimalizálás).', KF_TEAL]].map(([c, s, h], i) =>
        `<div ${spcFr(i + 1)} style="${spcPoz(96 + i * 560, 190, 544, 400)}"><div class="spc-card" style="height:400px;overflow:hidden"><div style="background:${h};color:#fff;padding:22px 30px;font-size:24px;font-weight:700">${c}</div><div style="padding:28px 30px;font-size:19px;line-height:1.6;color:#1d2a3a">${s}</div></div></div>`).join(''),
        'Rendszeres rész a hosszú távú tőkeépítésre, eseti rész a rugalmas, kiegészítő befektetésre.'),
    kfDia(kfFej('UL rendszeres díjas megtakarítás', 'A „főszámla”: rendszeres díjak') + `${scKartya(96, 170, 1104, 120, 1, `<div style="font-size:19px;line-height:1.5;color:#1d2a3a"><b>A hosszú távú tőkefelépítést szolgálja.</b> A korlátozott hozzáférés „kényszer”-megtakarításra ösztönzi a kevésbé tudatos, a pénzügyekben nem fegyelmezett ügyfeleket.</div>`, '26px 30px')}
        <div ${spcFr(2, 'wbal')} style="${spcPoz(96, 320, 1104, 290)}"><svg width="1104" height="290" viewBox="0 0 1104 290">${(() => { const x = e => 60 + e / 20 * 980;
            return [[0, 3, '#0b5f63', 'Nem hozzáférhető'], [3, 10, '#5cc8bd', 'Korlátozottan hozzáférhető'], [10, 20, '#1b3f73', 'Rugalmasan hozzáférhető']].map(([a, b, c, t]) => `<rect x="${x(a)}" y="70" width="${x(b) - x(a) - 4}" height="34" rx="8" fill="${c}"/><text x="${(x(a) + x(b)) / 2}" y="50" font-size="17" font-weight="700" fill="#0e3a6b" text-anchor="middle">${t}</text>`).join('')
            + Array.from({ length: 20 }, (_, i) => `<rect x="${x(i) + 6}" y="130" width="${980 / 20 - 12}" height="70" rx="10" fill="none" stroke="#1b3f73" stroke-width="3"/>`).join('')
            + `<path d="M${x(0)} 236 H${x(20) + 20}" stroke="#1b3f73" stroke-width="3"/>` + [0, 5, 10, 15, 20].map(e => `<text x="${x(e)}" y="268" font-size="17" font-weight="700" fill="#1b3f73" text-anchor="middle">${e}.</text>`).join('')
            + `<text x="${x(20) + 20}" y="226" font-size="14" fill="#6b7788" text-anchor="end">eltelt évek</text>`; })()}</svg></div>`,
        'A rendszeres befizetésekből épül a főszámla: az elején nem, később korlátozottan, végül rugalmasan hozzáférhető.'),
    kfDia(kfFej('UL rendszeres díjas megtakarítás', 'Rugalmassági elemek') + `
        <div ${spcFr(1)} style="${spcPoz(96, 170, 544, 340)}"><div class="spc-card" style="height:340px;overflow:hidden"><div style="background:${SC_KEK};color:#fff;padding:18px 28px;font-size:22px;font-weight:700">Tudatos tervezés</div><div style="padding:10px 28px">${scPontok(['Megfelelő időtáv', 'Rendszeres megtakarításból részleges pénzkivonás', 'Eseti megtakarításból részleges visszavásárlás'], 17)}</div></div></div>
        <div ${spcFr(2)} style="${spcPoz(656, 170, 544, 340)}"><div class="spc-card" style="height:340px;overflow:hidden"><div style="background:${KF_ZOLD};color:#fff;padding:18px 28px;font-size:22px;font-weight:700">Váratlan élethelyzet(ek)</div><div style="padding:10px 28px">${scPontok(['Esetiből részleges pénzkivonás', '3 év eltelte után: díjcsökkentés', 'Rendszeres megtakarításból részleges pénzkivonás', 'Díjfizetés átmeneti szüneteltetése'], 17, '#16a34a')}</div></div></div>
        ${scDoboz(96, 530, 1104, 86, 'linear-gradient(135deg,#b8740f,#f2b54a)', 'Bónusz-jóváírásokkal optimalizált termékek', 'ez nagyban segíti a hosszú távú megtartást', 3, 24)}`,
        'Tervezett és váratlan helyzetekre is van rugalmassági elem – és a bónuszok segítik a megtartást.'),
    kfDia(kfFej('UL rendszeres díjas megtakarítás', 'Befektetési egységekhez kötött…') + `
        ${scKartya(96, 170, 1104, 110, 1, `<div style="font-size:19px;line-height:1.5;color:#1d2a3a">A befizetett díjak <b>befektetési (eszköz)alapokba</b> kerülnek: különböző értékpapírok összessége, amelyeket portfóliómenedzserek kezelnek.</div>`, '24px 30px')}
        ${scKartya(96, 300, 1104, 100, 2, `<div style="font-size:19px;line-height:1.5;color:#1d2a3a;font-weight:600">Nem kell befektetési ismeret ahhoz, hogy az ügyfél részesüljön a globális pénzpiacok előnyeiből!</div>`, '24px 30px')}
        ${scDoboz(96, 420, 1104, 196, KF_TEAL, '5 alapkezelő · 50+ alap', 'Az OVB semleges, független biztosításközvetítő – a prémium partneri termékekhez több mint 50 befektetési alap és számos „kész” portfólió érhető el.', 3, 40)}`,
        'A díjak profi kezelésű alapokba kerülnek – 5 alapkezelő több mint 50 alapjából lehet választani.'),
    // ---------- Piaci helyzet ----------
    kfFejezet('f-piac.jpg', 'PIACI HELYZET', 'Hol tart most a piac?', '', 'A jelenlegi piaci helyzet – miért most érdemes kezdeni.'),
    kfDia(kfFej('Piaci helyzet', '2022 és 2024 – az MNB adatai') + [['Euro-árfolyam', '389,48 Ft', '394,96 Ft'], ['Jegybanki alapkamat', '13,00%', '9,00%'], ['Infláció', '24,5%', '3,8%']].map(([c, a, b], i) =>
        `<div ${spcFr(i + 1)} style="${spcPoz(96 + i * 372, 190, 356, 400)}"><div class="spc-card" style="height:400px;padding:30px"><div style="font-size:20px;font-weight:700;color:#0e3a6b">${c}</div>
            <div style="margin-top:26px;font-size:15px;color:#6b7788">2022</div><div style="font-size:40px;font-weight:700;color:#dc2626">${a}</div>
            <div style="margin-top:22px;font-size:15px;color:#6b7788">2024</div><div style="font-size:40px;font-weight:700;color:#16a34a">${b}</div></div></div>`).join('')
        + `<div class="ab spc-muted" style="${spcPoz(96, 606)}font-size:13px">Forrás: Magyar Nemzeti Bank (2022. dec. KSH-infláció, 2024. márc. adatok)</div>`,
        '2022-höz képest az infláció és a kamatok jelentősen csökkentek – ez kedvez a befektetéseknek.'),
    kfDia(kfFej('Legjobb időpont', 'A legjobb időpont: MOST') + kfKep(96, 166, 640, 450, 'ora.jpg', 1, '', true) + `<div ${spcFr(2)} style="${spcPoz(780, 260, 420)}"><div style="font-size:44px;font-weight:700;color:#0e3a6b;line-height:1.2">Nem az számít, mikor van jó időpont – hanem hogy <span style="color:${KF_P.f}">mennyi időt</span> töltünk a piacon.</div></div>`,
        'A legjobb időpont a kezdésre: most.'),
    kfNagyKep('Legjobb időpont', 'Érzelmek a piacon: ELAD vagy VESZ?', 'eladvesz.jpg', 'Amikor mindenki pánikol és elad, akkor érdemes venni – és fordítva.'),
    kfNagyKep('Legjobb időpont', 'Havi 100 euró 10 éven át – melyik árfolyam jobb?', 'arfolyam.jpg', 'A hullámzó árfolyam végül többet hozott: 17 948 € a 15 299 € helyett.'),
    kfDia(kfFej('Legjobb időpont', 'A cost average hatás') + kfKep(96, 166, 540, 300, 'cost2.jpg', 1) + kfKep(660, 166, 540, 300, 'cost3.jpg', 2)
        + scDoboz(96, 490, 1104, 126, KF_TEAL, 'Rendszeres befektetéssel egyenletesebb eredmény', 'Ha nem egyszerre fekteti be a pénzét, hanem rendszeresen (hetente, havonta, negyedévente), a befektetése eredménye sokkal egyenletesebbé válik.', 3, 26),
        'Ugyanaz a 100 euró: egyszerre befektetve 100, rendszeresen, ingadozó áron 113 lett belőle.'),
    // ---------- Szerviz ----------
    kfFejezet('f-zaro.jpg', 'SZERVIZ', 'Szerviz és ajánlás', '', 'A szerviz: elemzés, nyilvántartás, feladatlista és ajánlás.'),
    kfNagyKep('Szerviz', 'Szervizelemzés', 'szerviz.jpg', 'A szervizelemzés lapjai.'),
    kfNagyKep('Szerviz', 'Ügyfélnyilvántartó – minden akciót rögzíteni!', 'nyilvantarto.jpg', 'Minden akciót rögzíteni, elemzőfüzeteket és dokumentumokat feltölteni!'),
    kfNagyKep('Szerviz', 'A feladatlista folyamatos vezetése', 'feladatlista.jpg', 'A feladatlistát folyamatosan vezetni kell.'),
    kfIdezet('Szervizszolgáltatás menete', 'Helyesen – és elég gyakran', 'Helyes dolgokat tenni! Helyes dolgokat helyesen tenni! Helyes dolgokat helyesen tenni és elég gyakran!', 'Klaus Gunkel', 'gunkel.jpg', 'Helyes dolgokat helyesen és elég gyakran.'),
    kfNagyKep('Ajánlás', 'Ajánlás – tanulj a legjobbaktól', 'ajanlas.jpg', 'Ajánlás.'),
    kfDia(`<div class="ab" style="${spcPoz(0, 0, 1280, 720)}background:linear-gradient(135deg,#0e3a6b 0,${KF_P.d} 55%,${KF_P.f} 100%)"></div>
        <div class="ab" data-a="zoom" style="${spcPoz(0, 250, 1280)}text-align:center;font-size:80px;font-weight:700;color:#fff;letter-spacing:-.02em">Köszönöm a figyelmet!</div>
        <div class="ab" data-a="fel" style="${spcPoz(0, 370, 1280)}--d:.2s;text-align:center;font-size:22px;color:rgba(255,255,255,.85)">Szécsi Márk · Kifizetési terv – Financial Education</div>
        <div class="ab" style="left:50%;bottom:50px;margin-left:-30px">${spcLogo('#fff', 60)}</div>`, 'Köszönöm a figyelmet!'),
];
KF_DIAK.forEach((d, i) => { const db = KF_DIAK.length; d.h = d.h.replace(/<div class="ab spc-pgn" data-scszam><\/div>/g, `<div class="ab spc-pgn">Kifizetési terv · ${i + 1} / ${db}</div>`).replace(/(<div class="ab" data-scszam style="[^"]*">)<\/div>/g, `$1Kifizetési terv · ${i + 1} / ${db}</div>`); });
// fejezetenként külön prezentáció is (a teljes anyag mellett)
const BED_FEJEZET = [['felveteli', 'Felvételi', 2, 14], ['starter', 'Starter PG', 15, 21], ['relikvia', 'Relikvia', 22, 25], ['pg1', 'PG 1', 26, 27], ['pg2', 'PG 2 – Karrierbeszélgetés', 28, 36], ['pg3', 'PG 3', 37, 42], ['pg4', 'PG 4', 43, 46]];
// megszűnt beépített sablonok: egy korábbi módosításuk se jelenjen meg saját sablonként
const PZI_MEGSZUNT = ['tpl-bedolgozas'];
const PZI_SABLONOK = [
    ...BED_FEJEZET.map(([id, n, a, b], i) => ({ id: 'tpl-bed-' + id, sablon: 1, n: `Bedolgozás 2026 · ${i + 1}. ${n}`, tema: 'vilagos', diak: BED_DIAK.slice(a - 1, b) })),
    { id: 'tpl-kifizeto-2026', sablon: 1, n: 'Kifizetési terv – Financial Education 2026 (Szécsi Márk)', tema: 'vilagos', diak: KF_DIAK },
    { id: 'tpl-success-2026', sablon: 1, n: 'Success szeminárium 2026 – Ingatlanfinanszírozás (Lőrinc Róbert)', tema: 'vilagos', diak: SC_DIAK },
    { id: 'tpl-100-millio', sablon: 1, n: '100 millió forintos beszélgetés – nyugdíj', tema: 'vilagos', diak: SZM_DIAK },
    { id: 'tpl-felveteli-2026', sablon: 1, n: 'Felvételi 2026 – vállalati működés bemutató', tema: 'vilagos', diak: FLV_DIAK },
    { id: 'tpl-gyermekjovo', sablon: 1, n: 'Gyermekjövő – gyermek-megtakarítás', tema: 'vilagos', diak: GYJ_DIAK },
    { id: 'tpl-cegbemutato', sablon: 1, n: 'Cégbemutató 2024 – OVB (elemzés előtt és után)', tema: 'vilagos', diak: CEG_DIAK },
    { id: 'tpl-gondtalan-nyugdij', sablon: 1, n: 'Gondtalan nyugdíjas élet – nyugdíj-előtakarékosság', tema: 'kek', diak: NYD_DIAK },
    { id: 'tpl-elemzes', sablon: 1, n: 'Pénzügyi elemzés – ügyféltalálkozó', tema: 'kek', diak: [
        { t: 'cim', c: 'Pénzügyi helyzetelemzés', s: '{ügyfél neve} részére · {dátum}', j: 'Köszönd meg az időt, mondd el, meddig tart a beszélgetés (kb. 60 perc).' },
        { t: 'lista', c: 'Miről lesz szó ma?', s: 'Megismerjük egymást\nÁtnézzük a jelenlegi helyzetet\nMegfogalmazzuk a céljaidat\nMegbeszéljük a következő lépéseket', j: 'Kérdezz rá: van-e valami, amiről mindenképp beszélni szeretne?' },
        { t: 'lista', c: 'Kik vagyunk?', s: 'Független pénzügyi tanácsadás\nTöbb szolgáltató termékei közül választunk\nHosszú távú kapcsolat, rendszeres felülvizsgálat\nAz ügyfél céljai az elsők', j: 'Röviden, max. 2 perc – a hangsúly az ügyfélen legyen.' },
        { t: 'lepesek', c: 'Hogyan dolgozunk?', s: 'Elemzés\nTanácsadás\nMegvalósítás\nSzerviz', j: 'Minden lépésnél hangsúlyozd: az ügyfél dönt, mi segítünk.' },
        { t: 'lista', c: 'A pénzügyi piramis', s: 'Védelem – kockázatok fedezése\nTartalék – 3–6 havi kiadás\nMegtakarítás – rövid- és középtávú célok\nBefektetés – hosszú távú vagyonépítés\nNyugdíj – öngondoskodás', j: 'Alulról építkezünk: előbb a biztonság, aztán a hozam.' },
        { t: 'lista', c: 'A te céljaid', s: 'Rövid táv (1–3 év): {rövid cél}\nKözéptáv (3–10 év): {középtávú cél}\nHosszú táv (10+ év): {hosszú cél}', j: 'Itt hallgass: a célokat ő mondja, te csak rögzítsd.' },
        { t: 'szam', c: '{havi összeg} Ft', s: 'ennyit tudsz havonta a céljaidra fordítani', j: 'A számot az elemzés során közösen határozzátok meg.' },
        { t: 'lista', c: 'Következő lépések', s: 'Összeállítom a javaslatot\nTanácsadási időpont: {következő időpont}\nAddig: a szükséges dokumentumok összegyűjtése', j: 'Rögzítsd az időpontot még a találkozón.' },
        { t: 'idezet', c: 'Kit ismersz még, akinek hasznos lenne egy ilyen beszélgetés?', s: 'Köszönöm a bizalmat!', j: 'Ajánláskérés: kérj 3 nevet, és kérdezd meg, mennyire közeli az ismeretség.' }
    ] },
    { id: 'tpl-karrier', sablon: 1, n: 'Karrierlehetőség – 2 órás bemutató', tema: 'sotet', diak: [
        { t: 'cim', c: 'Karrierlehetőség a pénzügyi tanácsadásban', s: 'Bemutató {jelölt neve} részére', j: 'Kezdd azzal, miért gondoltál rá.' },
        { t: 'lista', c: 'Miért érdemes?', s: 'Saját időbeosztás\nTeljesítményalapú jövedelem\nFolyamatos képzés és fejlődés\nCsapat és közösség\nValódi segítség az embereknek', j: 'Kérdezd meg: ezek közül mi a legfontosabb neked?' },
        { t: 'lista', c: 'Kinek való?', s: 'Szeret emberekkel foglalkozni\nNyitott a tanulásra\nCélja van, és tenni is akar érte\nKitartó, nem adja fel az első nemnél', j: 'Hagyd, hogy ő mondja: melyik igaz rá.' },
        { t: 'lepesek', c: 'Hogyan épül fel a karrier?', s: 'Alapképzés\nVizsga és regisztráció\nElső ügyfelek mentorral\nÖnálló tanácsadó\nCsapatépítés', j: 'A karrier-létra lépcsőit a Struktúra oldalon is megmutathatod.' },
        { t: 'lista', c: 'Képzés és támogatás', s: 'Strukturált alapképzés\nGyakorlati tréningek\nMentor az első hónapokban\nKész eszközök, sablonok, prezentációk', j: '' },
        { t: 'lista', c: 'Egy átlagos hét', s: 'Ügyféltalálkozók\nTelefonos időpont-egyeztetés\nKépzés, csapatmegbeszélés\nAdminisztráció, felkészülés', j: 'Legyél őszinte: ez munka, de a beosztás a tiéd.' },
        { t: 'idezet', c: 'A következő lépés: egy felvételi beszélgetés.', s: 'Mikor lenne jó neked? {időpont}', j: 'Egyeztess időpontot még most.' }
    ] },
    { id: 'tpl-nyugdij', sablon: 1, n: 'Nyugdíj-előtakarékosság', tema: 'vilagos', diak: [
        { t: 'cim', c: 'Mennyi lesz a nyugdíjad?', s: 'Öngondoskodás – időben elkezdve', j: '' },
        { t: 'lista', c: 'A helyzet', s: 'Egyre több nyugdíjas jut egy aktív dolgozóra\nAz állami nyugdíj jellemzően kevesebb, mint az utolsó fizetés\nMinél később kezded, annál többet kell félretenni', j: 'Ne ijesztgess – tényeket mondj, és mutasd meg a megoldást.' },
        { t: 'szam', c: '{évek száma} év', s: 'van még a nyugdíjig – ennyi idő dolgozik a megtakarításodért', j: 'Számold ki együtt az ügyféllel.' },
        { t: 'lista', c: 'Az öngondoskodás eszközei', s: 'Önkéntes nyugdíjpénztár\nNyugdíjbiztosítás\nNyugdíj-előtakarékossági számla (NYESZ)\nMindháromnál állami támogatás (adójóváírás) igényelhető', j: 'Az aktuális támogatási összegeket mindig a hatályos szabályok szerint add meg.' },
        { t: 'lepesek', c: 'Hogyan induljunk el?', s: 'Cél: mennyi havi jövedelem kell?\nMennyi idő van hátra?\nHavi összeg meghatározása\nTermékválasztás', j: '' },
        { t: 'idezet', c: 'A legjobb időpont a kezdésre tegnap volt. A második legjobb: ma.', s: '', j: '' }
    ] },
    { id: 'tpl-csapat', sablon: 1, n: 'Heti csapatmegbeszélés', tema: 'zold', diak: [
        { t: 'cim', c: 'Heti csapatmegbeszélés', s: '{dátum}', j: '' },
        { t: 'szam', c: '{heti egység} EH', s: 'a csapat eredménye a héten', j: 'Ünnepeld meg – akkor is, ha kevés.' },
        { t: 'lista', c: 'Elismerések', s: '{név 1} – {eredmény 1}\n{név 2} – {eredmény 2}\n{név 3} – {eredmény 3}', j: 'Név szerint, konkrétan.' },
        { t: 'lista', c: 'Fókusz a következő hétre', s: 'Időpont-egyeztetések: {cél darab}\nElemzések: {elemzés cél}\nToborzás: 2 órás füzet bővítése', j: '' },
        { t: 'idezet', c: 'Kérdések, ötletek?', s: 'Jó hetet mindenkinek!', j: '' }
    ] }
];
let pziSzerk = null, pziDia = 0;
async function pziAdat(){
    const d = await prvBetolt('prezik');
    if(!Array.isArray(d.lista)) d.lista = [];
    await pziKozosBetolt(d);
    return d;
}
// A sablonok (a beépítettek módosításai, a saját sablonok, a törölt beépítettek) közösek: a
// config/prezi_sablonok dokumentumban élnek, mindenki ugyanazt látja, módosítani az admin tud.
// A sablonok képei a config/pzikep_{id} dokumentumokba másolódnak, hogy mindenki betölthesse.
let pziKozos = null, pziKozosJson = '', pziKozosKer = null;
const pziKozosAdat = d => ({ sablonok: d.sablonok || {}, rejtettSablonok: d.rejtettSablonok || [] });
function pziKozosBetolt(d){
    if(!pziKozosKer) pziKozosKer = (async () => {
        let v = null, ok = false;
        try { if(typeof window.sfGetConfigDoc === 'function'){ v = await window.sfGetConfigDoc('prezi_sablonok'); ok = true; } } catch(e){ console.warn('A közös sablonok nem töltődtek be:', e); }
        if(!v){ v = store.load('sf_kozos_prezi_sablonok', null);
            // első alkalom: az admin eddigi saját sablonjai lesznek a közösek
            if(ok && !v && window.sfIsAdmin){ const sajat = pziKozosAdat(d); if(Object.keys(sajat.sablonok).length || sajat.rejtettSablonok.length){ v = JSON.parse(JSON.stringify(sajat)); pziKozosKiad(v); } } }
        pziKozos = { sablonok: (v && v.sablonok) || {}, rejtettSablonok: (v && v.rejtettSablonok) || [] };
        pziKozosJson = JSON.stringify(pziKozos); store.save('sf_kozos_prezi_sablonok', pziKozos);
    })();
    return pziKozosKer.then(() => {
        // aki nem admin, és voltak saját sablonjai: azok a saját prezentációi közé kerülnek (nem vesznek el)
        if(!window.sfIsAdmin && d.sablonok && !d._kozosAtk){ const sajat = Object.values(d.sablonok).filter(t => !PZI_SABLONOK.some(b => b.id === t.id));
            sajat.forEach(t => { const c = JSON.parse(JSON.stringify(t)); c.id = pziId(); delete c.sablon; delete c.sajatSablon; d.lista.push(c); });
            d._kozosAtk = 1; delete d.sablonok; delete d.rejtettSablonok; prvMent('prezik'); }
        d.sablonok = pziKozos.sablonok; d.rejtettSablonok = pziKozos.rejtettSablonok;
    });
}
// a közös sablonok kiadása (csak admin): a képek a közös helyre másolódnak
async function pziKozosKiad(v){
    if(!window.sfIsAdmin || typeof window.sfSaveConfigDoc !== 'function') return;
    try {
        const kepek = [...new Set(Object.values(v.sablonok || {}).flatMap(t => (t.diak || []).flatMap(pziDiaKepek)))];
        for(const id of kepek){
            if(pziKozosKepek.has(id)) continue;
            const k = window.sfNlKep ? await window.sfNlKep.get(id).catch(() => null) : null;
            if(k && k.data){ await window.sfSaveConfigDoc('pzikep_' + id, { mime: k.mime || 'image/jpeg', data: k.data }); pziKozosKepek.add(id); }
        }
        await window.sfSaveConfigDoc('prezi_sablonok', JSON.parse(JSON.stringify(v)));
    } catch(e){ pzHibaJelzes('A közös sablonok mentése nem sikerült', e); }
}
const pziKozosKepek = new Set();
// minden prezentáció-mentéskor: ha a sablonok változtak, az admin kiadja őket
function pziKozosFigyel(){
    const d = PRV.prezik; if(!d || !pziKozos) return;
    d.sablonok = d.sablonok || pziKozos.sablonok; d.rejtettSablonok = d.rejtettSablonok || [];
    const most = JSON.stringify(pziKozosAdat(d)); if(most === pziKozosJson) return;
    pziKozos = JSON.parse(most); pziKozosJson = most; store.save('sf_kozos_prezi_sablonok', pziKozos);
    d.sablonok = pziKozos.sablonok; d.rejtettSablonok = pziKozos.rejtettSablonok;
    pziKozosKiad(pziKozos);
}
// A sablonok: a beépítettek (ha „Mentés sablonként” felülírtad, a mentett változat) + a saját sablonjaid.
// Sablon-hozzáférés (Admin → Hozzáférés → Prezentációk): a letiltott sablon „pzi:<id>” kulccsal
// a munkatárs tiltott-listájában (pageAccess) áll – nála nem látszik, nem vetíthető, nem szerkeszthető.
const pziTiltott = id => !!(window.sfBlockedPages && window.sfBlockedPages.has('pzi:' + id));
const pziSablonok = d => pziSablonokMind(d).filter(t => !pziTiltott(t.id));
const pziSablonokMind = d => { const ov = (d && d.sablonok) || {};
    const rejt = new Set((d && d.rejtettSablonok) || []);
    return [...PZI_SABLONOK.filter(t => !rejt.has(t.id)).map(t => ov[t.id] ? { ...t, ...ov[t.id], id: t.id, sablon: 1, modositott: 1 } : t),
        ...Object.values(ov).filter(t => !PZI_SABLONOK.some(b => b.id === t.id) && !PZI_MEGSZUNT.includes(t.id)).map(t => ({ ...t, sablon: 1, sajatSablon: 1 }))]; };
const pziMind = d => [...pziSablonok(d), ...d.lista];
const pziDiaKepek = x => [x.kepId, ...[...String(x.h || '').matchAll(/data-pzikep="([^"]+)"/g)].map(m => m[1])].filter(Boolean);
const pziId = () => 'pz' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
// Egy dia HTML-je – ugyanaz a vetítésben és a kártyák kis előnézetében.
function pziDiaHtml(x, kit){
    const k = v => String(v || '').replace(PZI_HELY_RE, (m, b) => { const [n, alap] = pziHelyBont(b); return ((kit && kit[n]) || '').trim() || alap || (alap === '' && b.includes('|') ? '' : m); });
    const sorok = k(x.s).split('\n').map(s => s.trim()).filter(Boolean);
    const c = esc(k(x.c));
    let bel;
    if(x.t === 'html') return `<div class="pzi-dia pzi-t-html">${cegSzov(k(x.h))}</div>`;
    if(x.t === 'cim') bel = `<h1>${c}</h1>${sorok.length ? `<p>${sorok.map(esc).join('<br>')}</p>` : ''}`;
    else if(x.t === 'lepesek') bel = `<h2>${c}</h2><ol class="pzi-lep">${sorok.map((s, i) => `<li><b>${i + 1}</b><span>${esc(s)}</span></li>`).join('')}</ol>`;
    else if(x.t === 'szam') bel = `<div class="pzi-szam${k(x.c).length > 9 ? ' hosszu' : ''}">${c}</div>${sorok.length ? `<p>${sorok.map(esc).join('<br>')}</p>` : ''}`;
    else if(x.t === 'kep') bel = `<img class="pzi-kep" data-pzikep="${esc(x.kepId || '')}"${pziKepCache.has(x.kepId) ? ` src="${pziKepCache.get(x.kepId)}"` : ''} alt="">${x.c ? `<div class="pzi-kep-cim">${c}</div>` : ''}`;
    else if(x.t === 'idezet') bel = `<blockquote>${c}</blockquote>${sorok.length ? `<p>${sorok.map(esc).join('<br>')}</p>` : ''}`;
    else bel = `<div class="pzi-lista-k${x.kep ? ' kepes' : ''}"><div><h2>${c}</h2><ul>${sorok.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>${x.kep ? `<img src="${esc(x.kep)}" alt="" loading="lazy">` : ''}</div>`;
    return `<div class="pzi-dia pzi-t-${esc(x.t || 'lista')}">${bel}</div>`;
}
// [[név, alapérték], …] – az összes kitölthető mező a prezentációban, első előfordulás szerint
const pziHelyek = p => { const m = new Map();
    p.diak.forEach(x => (String(x.c || '') + '\n' + String(x.s || '') + '\n' + String(x.h || '')).replace(PZI_HELY_RE, (_, b) => { const [n, a] = pziHelyBont(b); if(!m.has(n)) m.set(n, a); return ''; }));
    return [...m]; };
function pziKartya(p){
    const elso = p.diak[0] || { t: 'cim', c: p.n };
    return `<div class="pzi-kartya">
        <button type="button" class="pzi-elo pzi-tema-${PZI_TEMA}" data-pziindit="${esc(p.id)}" title="Vetítés indítása"><div class="pzi-elo-bel">${pziDiaHtml(elso)}</div><span class="pzi-play">▶</span></button>
        <div class="pzi-k-info"><b>${esc(p.n || 'Névtelen prezentáció')}</b><em>${p.diak.length} dia${p.feltoltott ? ' · feltöltött' : ''}${p.regi ? ' · csak te látod' : ''}</em></div>
        <div class="pzi-k-gombok">
            <button type="button" class="btn primary" data-pziindit="${esc(p.id)}">▶ Indítás</button>
            ${window.sfIsAdmin ? `${p.regi ? `<button type="button" class="btn" data-pzikozze="${esc(p.id)}" title="Mindenki számára elérhető lesz a Prezentációk között">Közzététel</button>` : ''}
            <button type="button" class="btn" data-pziszerk="${esc(p.id)}">Szerkesztés</button>
            <button type="button" class="btn pzi-tor" data-pzitorol="${esc(p.id)}" title="Törlés">✕</button>` : ''}
        </div></div>`;
}
async function renderPrezik(){
    const host = document.getElementById('prezikBody'); if(!host) return;
    if(!host.firstChild) host.innerHTML = sfVaz();
    const d = await pziAdat();
    if(!prvLap('prezik')) return;
    if(pziSzerk){ pziEdSel = []; pziEdSzoveg = null; pziEdTx = null;
        const x = pziSzerk.diak[pziDia];
        if(x && x.t !== 'html'){ pziSzerk.diak[pziDia] = { ...pziAtalakit(x, PZI_TEMA), ...(x.o != null ? { o: x.o } : {}), ...(x.rejt ? { rejt: 1 } : {}) }; pziMent(); }
        // diaváltáskor / mentéskor ne ugorjon el se az oldal, se a dialista
        const lst = host.querySelector('.pzi-sz-lista'), lPoz = lst ? lst.scrollTop : 0, aPoz = window.scrollY, volt = !!lst;
        host.innerHTML = pziSzerkHtml();
        if(volt){ const l2 = host.querySelector('.pzi-sz-lista'); if(l2) l2.scrollTop = lPoz; if(Math.abs(window.scrollY - aPoz) > 1) window.scrollTo(0, aPoz);
            requestAnimationFrame(() => { if(Math.abs(window.scrollY - aPoz) > 1) window.scrollTo(0, aPoz); }); } pziSkala(); pziKepekBetolt(host); pziEdKeret(); return; }
    // Egyetlen közös lista: mindenki ugyanazokat a prezentációkat használja, feltölteni / szerkeszteni csak az admin tud.
    // (A régi saját prezentációk csak az adminnak látszanak, „Közzététel” gombbal – a többieknél rejtve maradnak.)
    const admin = !!window.sfIsAdmin, kozos = pziSablonok(d), regi = admin ? d.lista.map(p => ({ ...p, regi: 1 })) : [];
    host.innerHTML = `<div class="sb-fej pzi-lista-fej"><div><h2>Prezentációk</h2><p>Indítsd el egy kattintással teljes képernyőn – ügyféltalálkozón, bemutatón, csapatmegbeszélésen.</p></div>
            ${admin ? `<span class="pzi-sz-fg"><label class="btn" title="PDF vagy képek (a PowerPointot előbb mentsd PDF-ként)">⤒ Feltöltés<input type="file" accept="application/pdf,.pdf,image/*,.pptx,.ppt,.key" multiple hidden data-pzifajl></label>
            <button type="button" class="btn primary" data-pziuj>+ Új prezentáció</button></span>` : ''}</div>
        ${admin ? `<div class="pzi-drop" data-pzidrop>Húzd ide a prezentációt (PDF vagy képek) – vagy használd a <b>Feltöltés</b> gombot. Feltöltés után mindenkinél megjelenik. PowerPointból: <i>Fájl → Mentés másként → PDF</i>.</div>` : ''}
        ${kozos.length ? `<div class="pzi-racs">${kozos.map(pziKartya).join('')}</div>` : '<p class="pzi-ures">Még nincs elérhető prezentáció.</p>'}
        ${regi.length ? `<div class="pzi-cim">Korábbi saját prezentációid</div><p class="pzi-ures" style="margin:-4px 0 10px">Ezeket csak te látod. A <b>Közzététel</b> gombbal mindenki számára elérhetővé teheted őket.</p><div class="pzi-racs">${regi.map(pziKartya).join('')}</div>` : ''}
        ${admin && (d.rejtettSablonok || []).length ? `<p class="pzi-ures" style="margin-top:12px;"><button type="button" class="pz-link" data-pzisablonvissza>Törölt beépített prezentációk visszaállítása (${d.rejtettSablonok.length})</button></p>` : ''}`;
    pziSkala(); pziKepekBetolt(host); pziFejHatter(host);
}
// A rögzített fejléc háttere = az oldal tényleges háttere (téma, Lebegő mód szerint), hogy ne látsszon külön sávnak
function pziFejHatter(host){ const f = host.querySelector('.pzi-lista-fej'); if(!f) return; let e = f.parentElement;
    while(e){ const c = getComputedStyle(e).backgroundColor; if(c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)){ f.style.setProperty('--pzi-fej-bg', c); return; } e = e.parentElement; } }
// A kis előnézetek 1280×720-as diát kicsinyítenek a dobozuk szélességére.
function pziSkala(){ document.querySelectorAll('#page-prezik .pzi-elo-bel').forEach(b => { const w = b.parentElement.clientWidth; if(w) b.style.setProperty('--sk', w / 1280); }); }
addEventListener('resize', () => { if(prvLap('prezik')){ pziSkala(); pziEdKeret(); } });
// ---- szerkesztő ----
function pziSzerkHtml(){
    const p = pziSzerk, x = p.diak[pziDia] || p.diak[0];
    const lista = p.diak.map((y, i) => `<div class="pzi-sz-li${i === pziDia ? ' on' : ''}${y.rejt ? ' rejtett' : ''}" data-pzidia="${i}" draggable="true" title="Húzd a sorrend módosításához">
        <span class="pzi-sz-n">${i + 1}</span><div class="pzi-sz-mini pzi-tema-${PZI_TEMA}"><div class="pzi-elo-bel">${pziDiaHtml(y)}</div>${y.rejt ? '<span class="pzi-sz-rejt">elrejtve</span>' : ''}</div>
        <span class="pzi-sz-mg"><button type="button" data-pzidupl="${i}" title="Dia duplikálása">⧉</button><button type="button" data-pzirejt="${i}" title="${y.rejt ? 'Megjelenítés vetítéskor' : 'Elrejtés – vetítéskor kimarad'}">${y.rejt ? '◌' : '◉'}</button><button type="button" data-pzidel="${i}" title="Dia törlése"${p.diak.length > 1 ? '' : ' disabled'}>✕</button></span></div>`).join('');
    const sz = x.t === 'cim' ? 'Alcím' : x.t === 'szam' ? 'Magyarázat' : x.t === 'idezet' ? 'Aláírás / kiegészítés' : x.t === 'lepesek' ? 'Lépések (soronként egy)' : 'Pontok (soronként egy)';
    const tpl = (p.forras || p._tpl) && x.o != null ? PZI_SABLONOK.find(z => z.id === (p.forras || p._tpl)) : null;
    const vissza = '';   // „gyári” dia-visszaállítás nincs: mindig az admin utoljára mentett változata az érvényes
    const ed = x.t === 'html';
    const g = ed ? (() => { const m = String(x.h || '').match(/^\s*<div[^>]*style="[^"]*background:\s*(#[0-9a-f]{3,8})/i); return m ? m[1] : '#ffffff'; })() : '';
    const szerkeszto = ed ? `
                <div class="card pzi-ed-sav">
                    <span class="pzi-ed-cs"><button type="button" data-pzied="ujszoveg" title="Új szövegdoboz">＋ Szöveg</button>
                    <label class="pzi-ed-gomb" title="Kép beszúrása">＋ Kép<input type="file" accept="image/*" hidden data-pziedkep></label>
                    <button type="button" data-pzied="ujforma" title="Színes téglalap / kiemelés">＋ Forma</button>
                    <button type="button" data-pzielemek title="Logók, ikonok, kiemelések a sablonokból">＋ Elem</button></span>
                    <label class="pzi-ed-szin" title="A dia háttérszíne"><span class="tolt" style="background:${esc(g)}"></span><input type="color" data-pziedhatter value="${esc(g.length === 4 ? '#' + g.slice(1).split('').map(c => c + c).join('') : g.slice(0, 7))}"> háttér</label>
                    <button type="button" data-pziedvissza title="Visszavonás (Ctrl+Z)"${pziEdVissza.length ? '' : ' disabled'}>↶ Vissza</button>
                    ${vissza}
                    <div class="pzi-ed-kij"></div>
                </div>
                <div class="pzi-sz-nagy pzi-ed-vaszon pzi-tema-${PZI_TEMA}" data-pzinagy><div class="pzi-elo-bel pzi-ed-bel"><div class="pzi-dia pzi-t-html">${x.h || ''}</div></div><div class="pzi-ed-keret"></div></div>` : '';
    return `<div class="sb-fej"><div><h2>${esc(p.n || 'Új prezentáció')}</h2><p>${p._tpl ? '<b>Szerkesztés</b> – a <b>Mentés</b> után mindenkinél ez a változat jelenik meg; az <b>Elvetés</b> kilép mentés nélkül.' : 'Korábbi saját prezentáció – minden változás automatikusan mentődik (csak te látod, amíg közzé nem teszed).'} Kapcsos zárójelbe írt szó – pl. <b>{ügyfél neve}</b> – vetítéskor kitölthető.</p></div>
            <span class="pzi-sz-fg"><button type="button" class="btn" data-pzivetitvazlat>▶ Vetítés</button>
                ${p._tpl ? `<button type="button" class="btn" data-pzielvet title="Kilépés mentés nélkül">Elvetés</button><button type="button" class="btn primary" data-pzimentsablon title="Mentés – mindenkinél ez a változat jelenik meg">Mentés</button>`
                : `<button type="button" class="btn primary" data-pzikesz>Kész</button>`}</span></div>
        <div class="pzi-sz">
            <div class="card pzi-sz-bal">
                <label class="sb-mezo"><span>Megnevezés</span><input class="sb-in" data-pzip="n" value="${esc(p.n || '')}" maxlength="80"></label>
                <div class="pzi-sz-lista">${lista}</div>
                <span class="pzi-ujdia-g"><button type="button" class="btn primary" data-pziujgaleria>+ Új dia</button></span>
            </div>
            <div class="pzi-sz-jobb">
                ${ed ? szerkeszto : `<div class="pzi-sz-nagy pzi-tema-${PZI_TEMA}" data-pzinagy><div class="pzi-elo-bel">${pziDiaHtml(x)}</div></div>
                <div class="pzi-atalakit"><span>${x.t === 'kep' ? 'Feltöltött kép-dia: szöveget, képet tehetsz rá, ha szabadon szerkeszthetővé alakítod.' : 'Az elemeket (cím, pontok) szabadon mozgatnád, átméreteznéd?'}</span><button type="button" class="btn" data-pziatalakit>Szabad szerkesztés ›</button>${vissza}</div>`}
                <div class="card pzi-sz-urlap">${x.t === 'kep' || x.t === 'html' ? `
                    <p class="pzi-sz-kepinfo">${x.t === 'html' ? 'Kattints egy elemre: húzással mozgatod, a sarkoknál átméretezed, dupla kattintással átírod. A kapcsos zárójeles mezőket – pl. {ügyfél neve} – vetítéskor töltheted ki.' : 'Feltöltött dia – a tartalma kép, itt csak az előadói jegyzet írható hozzá.'}</p>
                    <label class="sb-mezo"><span>Előadói jegyzet (csak te látod vetítés közben)</span><textarea class="sb-in" data-pzid="j" rows="3" maxlength="1000">${esc(x.j || '')}</textarea></label>` : `
                    <label class="sb-mezo"><span>Dia típusa</span><select class="sb-in" data-pzid="t">${PZI_TIPUSOK.map(([k, n]) => `<option value="${k}"${x.t === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
                    <label class="sb-mezo"><span>${x.t === 'szam' ? 'Kiemelt szám / szöveg' : x.t === 'idezet' ? 'Idézet / üzenet' : 'Cím'}</span><input class="sb-in" data-pzid="c" value="${esc(x.c || '')}" maxlength="160"></label>
                    <label class="sb-mezo"><span>${sz}</span><textarea class="sb-in" data-pzid="s" rows="5" maxlength="2000">${esc(x.s || '')}</textarea></label>
                    ${x.t === 'lista' ? `<label class="sb-mezo"><span>Kép (webcím, nem kötelező)</span><input class="sb-in" data-pzid="kep" value="${esc(x.kep || '')}" placeholder="https://…" maxlength="500"></label>` : ''}
                    <label class="sb-mezo"><span>Előadói jegyzet (csak te látod vetítés közben)</span><textarea class="sb-in" data-pzid="j" rows="2" maxlength="1000">${esc(x.j || '')}</textarea></label>`}
                </div>
            </div>
        </div>`;
}
// ===== Vizuális diaszerkesztő (szabad diák: t:'html') =====
// A dia 1280×720-as vászon, rajta abszolút pozicionált elemek (.ab). A szerkesztőben
// az elemek kijelölhetők (Shift: több), húzással mozgathatók, a fogantyúkkal
// átméretezhetők, dupla kattintással a szövegük átírható. Minden módosítás után a
// dia HTML-je (x.h) visszaíródik és mentődik; a {mező} helyek érintetlenek maradnak.
const PZI_ANIM = [['', 'Nincs'], ['fel', 'Beúszik alulról'], ['le', 'Beúszik felülről'], ['bal', 'Beúszik balról'], ['jobb', 'Beúszik jobbról'], ['fade', 'Elhalványul'], ['zoom', 'Nagyítás'], ['wbal', 'Kitörlés balról']];
let pziEdSel = [], pziEdVissza = [], pziEdSzoveg = null;
// Kattintási sorrend: a .fr elemek data-k értéke szerinti lépések (azonos érték = egyszerre jelennek meg).
// A data-k nélküliek a végére kerülnek, a dián elfoglalt sorrendjükben – ahogy a vetítő is mutatja.
function pziEdLepesek(g){
    const csop = new Map();
    [...g.querySelectorAll('.fr')].forEach((f, n) => { const k = f.dataset.k != null && f.dataset.k !== '' && !isNaN(+f.dataset.k) ? +f.dataset.k : 1e6 + n;
        if(!csop.has(k)) csop.set(k, []); csop.get(k).push(f); });
    return [...csop.keys()].sort((a, b) => a - b).map(k => csop.get(k));
}
// a lépések újraszámozása 1, 2, 3 … -ra (a sorrend marad)
function pziEdSorszamoz(g){ pziEdLepesek(g).forEach((l, i) => l.forEach(f => { f.dataset.k = i + 1; })); }
const pziEdBel = () => document.querySelector('#page-prezik .pzi-ed-bel');
const pziEdGyoker = () => { const d = document.querySelector('#page-prezik .pzi-ed-bel .pzi-dia'); return d && (d.firstElementChild || d); };
const pziEdSk = () => { const b = pziEdBel(); return b ? (parseFloat(getComputedStyle(b).getPropertyValue('--sk')) || b.parentElement.clientWidth / 1280) : 1; };
const pziEdHatter = el => el.offsetWidth >= 1270 && el.offsetHeight >= 710 && el.offsetLeft <= 5 && el.offsetTop <= 5;
const pziEdSzovegEl = el => el.querySelector('.ce-tx') || el;
const pziEdVanSzoveg = el => !!(el.textContent || '').trim() && !el.querySelector('img, svg:not(.ce-g)');
// Az elem szövegei: azok a (nem SVG-n belüli) elemek, amelyekben közvetlenül szöveg áll. Ikont, képet is tartalmazó
// összetett elemeknél (kártya: ikon + cím + szám) is ezekre hat a betűméret / szín / vastagság.
const pziEdSzovegLevelek = el => { const t = pziEdSzovegEl(el);
    return [t, ...t.querySelectorAll('*')].filter(x => !x.closest('svg') && [...x.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())); };
// melyik szöveg a dupla kattintás helyén: a kattintott pont legközelebbi, ikont/képet nem tartalmazó szöveges őse az elemen belül
function pziEdSzovegCel(el, target){
    if(pziEdVanSzoveg(el)) return pziEdSzovegEl(el);
    for(let x = target; x && x !== el.parentElement; x = x.parentElement){
        if(x.closest && x.closest('svg')) continue;
        if((x.textContent || '').trim() && !x.querySelector('img, svg')) return x;
        if(x === el) break; }
    return null;
}
let pziEdTx = null;   // a szerkesztés alatt álló szöveg (az elem egésze vagy egy szövege)
const pziEdTxEl = () => pziEdTx || (pziEdSzoveg && pziEdSzovegEl(pziEdSzoveg));
// a dia HTML-je mentésre: szerkesztő-jelölések, betöltött képadatok nélkül
function pziEdSorosit(){
    const g = pziEdGyoker(); if(!g) return null;
    const c = g.parentElement.cloneNode(true);
    c.querySelectorAll('.pzi-ed-sel').forEach(e => e.classList.remove('pzi-ed-sel'));
    c.querySelectorAll('[contenteditable]').forEach(e => { e.removeAttribute('contenteditable'); e.removeAttribute('spellcheck'); });
    c.querySelectorAll('img[data-pzikep]').forEach(e => e.removeAttribute('src'));
    c.querySelectorAll('[class=""]').forEach(e => e.removeAttribute('class'));
    return c.innerHTML;
}
function pziEdElott(){
    const x = pziSzerk && pziSzerk.diak[pziDia]; if(!x) return;
    pziEdVissza.push({ i: pziDia, x: JSON.stringify(x) }); if(pziEdVissza.length > 60) pziEdVissza.shift();
}
function pziEdMentes(){
    const x = pziSzerk && pziSzerk.diak[pziDia]; if(!x || x.t !== 'html') return;
    const h = pziEdSorosit(); if(h == null) return;
    x.h = h; pziMent();
    const mini = document.querySelector(`#page-prezik [data-pzidia="${pziDia}"] .pzi-elo-bel`);
    if(mini){ mini.innerHTML = pziDiaHtml(x); pziKepekBetolt(mini); }
}
function pziEdVisszavon(){
    const u = pziEdVissza.pop(); if(!u || !pziSzerk) return;
    pziSzerk.diak[u.i] = JSON.parse(u.x); pziDia = u.i; pziEdSel = []; pziMent(); renderPrezik();
}
// kijelölés-keret és fogantyúk a vászon fölött (képernyő-pixelben, így mindig jól foghatók)
function pziEdKeret(){
    const k = document.querySelector('#page-prezik .pzi-ed-keret'), v = document.querySelector('#page-prezik .pzi-ed-vaszon'); if(!k || !v) return;
    pziEdSel = pziEdSel.filter(e => e.isConnected);
    const vr = v.getBoundingClientRect();
    k.innerHTML = pziEdSel.map((el, n) => { const r = el.getBoundingClientRect();
        return `<div class="pzi-ed-doboz" style="left:${r.left - vr.left}px;top:${r.top - vr.top}px;width:${r.width}px;height:${r.height}px;">${pziEdSel.length === 1 && pziEdSzoveg !== el
            ? ['nw','n','ne','e','se','s','sw','w'].map(h => `<i class="pzi-ed-h h-${h}" data-pziedh="${h}"></i>`).join('') : ''}</div>`; }).join('');
    // Egy kijelölt elemnél: melyik másik elemmel (vagy a dia közepével) van egy vonalban, és a pontos helye.
    const el = pziEdSel.length === 1 && !pziEdHuz && pziEdSel[0];
    if(el){
        const g = pziEdGyoker(), sk = pziEdSk(), br = pziEdBel().getBoundingClientRect(), r = el.getBoundingClientRect();
        const l = el.offsetLeft, t = el.offsetTop, w = el.offsetWidth, h = el.offsetHeight;
        const xs = [l, l + w / 2, l + w], ys = [t, t + h / 2, t + h];
        const tobbi = g ? [...g.querySelectorAll('.ab')].filter(a => a !== el && !pziEdHatter(a) && a.offsetWidth && !el.contains(a) && !a.contains(el)) : [];
        const vx = new Set(), vy = new Set();
        for(const x of xs){ if(Math.abs(x - 640) < 1.5) vx.add(640); for(const a of tobbi) for(const c of [a.offsetLeft, a.offsetLeft + a.offsetWidth / 2, a.offsetLeft + a.offsetWidth]) if(Math.abs(x - c) < 1.5) vx.add(Math.round(c)); }
        for(const y of ys){ if(Math.abs(y - 360) < 1.5) vy.add(360); for(const a of tobbi) for(const c of [a.offsetTop, a.offsetTop + a.offsetHeight / 2, a.offsetTop + a.offsetHeight]) if(Math.abs(y - c) < 1.5) vy.add(Math.round(c)); }
        const ox = br.left - vr.left, oy = br.top - vr.top;
        k.insertAdjacentHTML('beforeend', [...vx].map(x => `<i class="pzi-ed-vonal x halk" style="left:${ox + x * sk}px"></i>`).join('') + [...vy].map(y => `<i class="pzi-ed-vonal y halk" style="top:${oy + y * sk}px"></i>`).join('')
            + `<span class="pzi-ed-poz" style="left:${r.left - vr.left}px;top:${r.bottom - vr.top + 6}px">X ${Math.round(l)} · Y ${Math.round(t)} · ${Math.round(w)}×${Math.round(h)}${vx.size || vy.size ? ' · <b>egy vonalban</b>' : ''}</span>`);
    }
    // a kattintásra előjövő elemek sorszáma (hányadik kattintásra jelennek meg)
    const gy = pziEdGyoker();
    if(gy && !pziEdHuz){ const frs = [...gy.querySelectorAll('.fr')];
        k.insertAdjacentHTML('beforeend', pziEdLepesek(gy).map((l, i) => l.map(f => { const r = f.getBoundingClientRect();
            return `<span class="pzi-ed-sorsz${pziEdSel.includes(f) ? ' on' : ''}" data-pziedsorsz="${frs.indexOf(f)}" style="left:${Math.max(r.left - vr.left, 12)}px;top:${Math.max(r.top - vr.top, 12)}px" title="${i + 1}. kattintásra jelenik meg – kattints a kijelöléshez">${i + 1}</span>`; }).join('')).join('')); }
    pziEdSavRajz();
}
function pziEdSavRajz(){
    const s = document.querySelector('#page-prezik .pzi-ed-kij'); if(!s) return;
    const el = pziEdSel[0];
    if(!el){ s.innerHTML = '<span class="pzi-ed-tipp">Kattints egy elemre a kijelöléshez · dupla kattintás: szöveg átírása · Shift: több elem · nyilak: finom mozgatás</span>'; return; }
    const tx0 = pziEdSzovegEl(el), szov = pziEdSel.some(e => pziEdSzovegLevelek(e).length), cs = getComputedStyle(tx0.querySelector('span') || tx0.querySelector('p, li, b') || pziEdSzovegLevelek(el)[0] || el);
    const rgb2hex = c => { const m = String(c).match(/\d+/g); return m ? '#' + m.slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join('') : '#000000'; };
    const kitolt = el.querySelector(':scope > .ce-in');
    s.innerHTML = `${szov ? `<span class="pzi-ed-cs"><button type="button" data-pzied="kis" title="Kisebb betű">A−</button><b>${Math.round(parseFloat(cs.fontSize) || 0)}</b><button type="button" data-pzied="nagy" title="Nagyobb betű">A+</button></span>
        <button type="button" data-pzied="felk" title="Félkövér" class="${(+cs.fontWeight || 400) >= 600 ? 'on' : ''}"><b>B</b></button>
        <span class="pzi-ed-cs">${['left','center','right'].map(a => `<button type="button" data-pzied="ig-${a}" title="${{ left:'Balra', center:'Középre', right:'Jobbra' }[a]} igazítás" class="${cs.textAlign === a || (a === 'left' && cs.textAlign === 'start') ? 'on' : ''}">${{ left:'⯇', center:'≡', right:'⯈' }[a]}</button>`).join('')}</span>
        <label class="pzi-ed-szin" title="Betűszín"><span style="color:${esc(cs.color)}">A</span><input type="color" data-pziedszin="betu" value="${rgb2hex(cs.color)}"></label>` : ''}
        ${kitolt || !szov ? `<label class="pzi-ed-szin" title="Kitöltés"><span class="tolt" style="background:${esc(getComputedStyle(kitolt || el).backgroundColor)}"></span><input type="color" data-pziedszin="tolt" value="${rgb2hex(getComputedStyle(kitolt || el).backgroundColor)}"></label>` : ''}
        <select data-pziedanim title="Megjelenés vetítéskor">${PZI_ANIM.map(([k, n]) => `<option value="${k}"${(el.dataset.a || '') === k ? ' selected' : ''}>${n}</option>`).join('')}</select>
        <label class="pzi-ed-chk" title="Csak kattintásra / → gombra jelenik meg"><input type="checkbox" data-pziedfr${el.classList.contains('fr') ? ' checked' : ''}> kattintásra</label>
        ${pziEdSel.every(e => e.classList.contains('fr')) ? (() => { const l = pziEdLepesek(pziEdGyoker()), most = l.findIndex(c => c.includes(el)), egyedul = l[most] && l[most].every(f => pziEdSel.includes(f));
            return `<span class="pzi-ed-cs pzi-ed-sor" title="Hányadik kattintásra jelenjen meg – azonos szám: egyszerre jönnek"><button type="button" data-pzied="sor-elore" title="Korábbra (egy kattintással előbb)"${most <= 0 && egyedul ? ' disabled' : ''}>◀</button>
                <select data-pziedsor>${l.map((_, i) => `<option value="${i + 1}"${i === most ? ' selected' : ''}>${i + 1}. kattintás</option>`).join('')}${egyedul ? '' : '<option value="uj">Külön, utolsóként</option>'}</select>
                <button type="button" data-pzied="sor-hatra" title="Későbbre (egy kattintással később)"${most === l.length - 1 && egyedul ? ' disabled' : ''}>▶</button></span>`; })() : ''}
        <span class="pzi-ed-cs"><button type="button" data-pzied="elore" title="Előrébb hozás">⬆︎ előre</button><button type="button" data-pzied="hatra" title="Hátrébb küldés">⬇︎ hátra</button></span>
        ${pziEdSel.length > 1 && pziEdSel.every(pziEdVanSzoveg) ? '<button type="button" data-pzied="egyesit" title="A kijelölt szövegdobozok egy dobozba (pl. betűnként szétesett felirat)">Egyesítés</button>' : ''}
        <button type="button" data-pzied="dupl" title="Duplikálás (Ctrl+D)">⧉</button><button type="button" data-pzied="torol" class="pzi-ed-tor" title="Törlés (Delete)">🗑</button>`;
}
function pziEdValaszt(el, plusz){
    if(pziEdSzoveg && pziEdSzoveg !== el) pziEdSzovegVege();
    if(!el){ pziEdSel = []; }
    else if(plusz){ pziEdSel = pziEdSel.includes(el) ? pziEdSel.filter(e => e !== el) : [...pziEdSel, el]; }
    else if(!pziEdSel.includes(el)) pziEdSel = [el];
    pziEdKeret();
}
function pziEdSzovegKezd(el, cel){
    const t = cel || pziEdSzovegEl(el); if(!t || !t.textContent.trim()) return;
    pziEdElott();
    pziEdSzoveg = el; pziEdTx = t; pziEdSel = [el];
    t.setAttribute('contenteditable', 'true'); t.setAttribute('spellcheck', 'false'); t.focus();
    const r = document.createRange(); r.selectNodeContents(t); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    pziEdKeret();
}
function pziEdSzovegVege(){
    const el = pziEdSzoveg; if(!el) return; pziEdSzoveg = null;
    const t = pziEdTx || pziEdSzovegEl(el); pziEdTx = null; t.removeAttribute('contenteditable'); t.removeAttribute('spellcheck');
    pziEdMentes(); pziEdKeret();
}
// betűméret / szín / vastagság: a szöveg spanjain (a PowerPointból jött diák ott tárolják)
function pziEdStilus(fn){
    pziEdElott();
    for(const el of pziEdSel){ const sp = [...pziEdSzovegEl(el).querySelectorAll('span, p, li, b, strong')].filter(s => s.textContent.trim()), lv = pziEdSzovegLevelek(el);
        fn(el, sp.length ? sp : lv.length ? lv : [pziEdSzovegEl(el)]); }
    pziEdMentes(); pziEdKeret();
}
function pziEdMuvelet(m){
    const g = pziEdGyoker(); if(!g) return;
    if(m === 'kis' || m === 'nagy') return pziEdStilus((el, l) => l.filter(s => !(s.tagName === 'P' && s.querySelector('span'))).forEach(s => { const f = parseFloat(getComputedStyle(s).fontSize) || 16; s.style.fontSize = Math.max(6, Math.round(f * (m === 'nagy' ? 1.1 : 1 / 1.1) * 10) / 10) + 'px'; }));
    if(m === 'felk'){ const t0 = pziEdSzovegEl(pziEdSel[0]), vast = (+getComputedStyle(t0.querySelector('span') || t0.querySelector('p, b') || pziEdSel[0]).fontWeight || 400) >= 600;
        return pziEdStilus((el, l) => l.forEach(s => { s.style.fontWeight = vast ? '400' : '700'; })); }
    if(m.startsWith('ig-')) return pziEdStilus(el => { const t = pziEdSzovegEl(el); t.style.textAlign = m.slice(3); t.querySelectorAll('p, li').forEach(p => { p.style.textAlign = m.slice(3); }); });
    if(!pziEdSel.length && m !== 'ujszoveg' && m !== 'ujforma') return;
    pziEdElott();
    if(m === 'torol'){ pziEdSel.forEach(e => e.remove()); pziEdSel = []; }
    else if(m === 'dupl'){ pziEdSel = pziEdSel.map(e => { const c = e.cloneNode(true); c.classList.remove('pzi-ed-sel');
        c.style.left = (e.offsetLeft + 24) + 'px'; c.style.top = (e.offsetTop + 24) + 'px'; c.style.right = 'auto'; c.style.bottom = 'auto'; e.after(c); return c; }); }
    else if(m === 'sor-elore' || m === 'sor-hatra'){
        // önálló lépés: helyet cserél a szomszédos lépéssel; csoportban: kiválik belőle, közvetlenül elé / mögé
        pziEdSorszamoz(g); const most = +pziEdSel[0].dataset.k;
        const egyedul = [...g.querySelectorAll('.fr')].filter(f => +f.dataset.k === most).every(f => pziEdSel.includes(f));
        const uj = m === 'sor-hatra' ? (egyedul ? most + 1.5 : most + .5) : (egyedul ? most - 1.5 : most - .5);
        pziEdSel.forEach(e => { e.dataset.k = uj; }); pziEdSorszamoz(g);
    }
    else if(m === 'elore') pziEdSel.forEach(e => { const n = e.nextElementSibling; if(n) n.after(e); });
    else if(m === 'hatra') pziEdSel.slice().reverse().forEach(e => { const p = e.previousElementSibling; if(p && !pziEdHatter(p)) p.before(e); });
    else if(m === 'egyesit'){
        const l = pziEdSel.slice().sort((a, b) => Math.abs(a.offsetTop - b.offsetTop) > 12 ? a.offsetTop - b.offsetTop : a.offsetLeft - b.offsetLeft);
        const x1 = Math.min(...l.map(e => e.offsetLeft)), y1 = Math.min(...l.map(e => e.offsetTop));
        const x2 = Math.max(...l.map(e => e.offsetLeft + e.offsetWidth)), y2 = Math.max(...l.map(e => e.offsetTop + e.offsetHeight));
        let szo = '', elozo = null;
        for(const e of l){ const t = e.textContent.replace(/\s+/g, ' ').trim();
            if(elozo){ const ujsor = Math.abs(e.offsetTop - elozo.offsetTop) > 12, hezag = e.offsetLeft - (elozo.offsetLeft + elozo.offsetWidth);
                szo += ujsor ? '\n' : (t.length === 1 && elozo.textContent.trim().length === 1 && hezag < 6 ? '' : ' '); }
            szo += t; elozo = e; }
        const fo = l[0], sp = pziEdSzovegEl(fo).querySelector('span'), p = pziEdSzovegEl(fo).querySelector('p');
        const tx = pziEdSzovegEl(fo);
        tx.innerHTML = szo.split('\n').map(sor => p ? `<p style="${esc(p.getAttribute('style') || '')}">${sp ? `<span style="${esc(sp.getAttribute('style') || '')}">${esc(sor)}</span>` : esc(sor)}</p>` : esc(sor)).join(p ? '' : '<br>');
        if(tx !== fo) tx.style.whiteSpace = 'nowrap';
        Object.assign(fo.style, { left: x1 + 'px', top: y1 + 'px', width: (x2 - x1) + 'px', height: (y2 - y1) + 'px', right: 'auto', bottom: 'auto' });
        l.slice(1).forEach(e => e.remove()); pziEdSel = [fo];
    }
    else if(m === 'ujszoveg' || m === 'ujforma'){
        const d = document.createElement('div');
        d.className = 'ab ce-sp';
        if(m === 'ujszoveg'){ Object.assign(d.style, { left: '390px', top: '310px', width: '500px', height: '100px' });
            d.innerHTML = `<div class="ce-tx" style="padding:4.8px 9.6px;justify-content:flex-start;"><p style="margin:0;text-align:left;line-height:1.2;"><span style="font-size:40px;font-weight:600;color:${pziEdSotet() ? '#ffffff' : '#0f2f5f'};font-family:'Poppins',sans-serif;">Új szöveg</span></p></div>`; }
        else { Object.assign(d.style, { left: '490px', top: '260px', width: '300px', height: '200px' }); d.innerHTML = '<div class="ce-in" style="background:#1f5fd0;border-radius:18px;"></div>'; }
        g.appendChild(d); pziEdSel = [d];
        pziEdMentes(); pziEdKeret(); if(m === 'ujszoveg') pziEdSzovegKezd(d); return;
    }
    pziEdMentes(); pziEdKeret();
}
const pziEdSotet = () => { const g = pziEdGyoker(); const m = g && String(getComputedStyle(g).backgroundColor).match(/\d+/g); return m ? (+m[0] * .3 + +m[1] * .59 + +m[2] * .11) < 128 : false; };
async function pziEdKep(file){
    if(!file || !/^image\//.test(file.type)) return;
    if(!window.sfNlKep){ alert('A kép feltöltéséhez be kell jelentkezni.'); return; }
    const url = URL.createObjectURL(file);
    const img = await new Promise((ok, hiba) => { const im = new Image(); im.onload = () => ok(im); im.onerror = hiba; im.src = url; }).catch(() => null);
    if(!img){ alert('A kép nem olvasható.'); return; }
    const sk = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * sk); c.height = Math.round(img.naturalHeight * sk);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    let mentett; try { mentett = await pziMentKep(c, file.name); } catch(e){ alert('A kép mentése nem sikerült: ' + (e.message || e)); return; }
    const g = pziEdGyoker(); if(!g) return;
    pziEdElott();
    const ar = c.width / c.height, w = ar >= 1 ? 480 : Math.round(360 * ar), h = ar >= 1 ? Math.round(480 / ar) : 360;
    const d = document.createElement('div'); d.className = 'ab ce-pic';
    Object.assign(d.style, { left: Math.round(640 - w / 2) + 'px', top: Math.round(360 - h / 2) + 'px', width: w + 'px', height: h + 'px' });
    d.innerHTML = `<div class="ce-in" style="overflow:hidden;"><img data-pzikep="${esc(mentett.kepId)}" src="${pziKepCache.get(mentett.kepId)}" alt="" style="width:100%;height:100%;object-fit:cover;"></div>`;
    g.appendChild(d); pziEdSel = [d]; pziEdMentes(); pziEdKeret();
}
// Űrlapos dia (cím / felsorolás / …) vagy feltöltött kép → szabadon szerkeszthető dia.
// A megjelenített diát lemérjük, és minden szövegrészből külön, abszolút dobozt csinálunk.
function pziAtalakit(x, tema){
    if(x.t === 'kep') return { t: 'html', j: x.j || '', kepId: x.kepId,
        h: `<div class="ce" style="background:#000"><div class="ab ce-pic" style="left:0px;top:0px;width:1280px;height:720px;"><div class="ce-in" style="overflow:hidden;"><img data-pzikep="${esc(x.kepId || '')}" alt="" style="width:100%;height:100%;object-fit:contain;"></div></div></div>` };
    const m = document.createElement('div');
    m.className = `pzi-tema-${PZI_TEMA}`; m.style.cssText = 'position:fixed;left:-3000px;top:0;width:1280px;height:720px;';
    m.innerHTML = pziDiaHtml(x); document.body.appendChild(m);
    const alap = m.getBoundingClientRect(), hs = getComputedStyle(m);
    const hatter = hs.backgroundImage !== 'none' ? hs.backgroundImage : hs.backgroundColor;
    const akc = hs.getPropertyValue('--akc').trim() || '#1f5fd0';
    const dobozok = [];
    const poz = r => `left:${Math.round(r.left - alap.left - 6)}px;top:${Math.round(r.top - alap.top - 4)}px;width:${Math.round(r.width + 12)}px;height:${Math.round(r.height + 8)}px;`;
    const szoveg = (el, html) => { const s = getComputedStyle(el);
        return `<div class="ab ce-sp" style="${poz(el.getBoundingClientRect())}"><div class="ce-tx" style="padding:4px 6px;justify-content:flex-start;"><p style="margin:0;text-align:${s.textAlign === 'center' ? 'center' : 'left'};line-height:${(parseFloat(s.lineHeight) / parseFloat(s.fontSize) || 1.2).toFixed(2)};"><span style="font-size:${parseFloat(s.fontSize)}px;font-weight:${s.fontWeight};color:${s.color};font-family:${esc(s.fontFamily.replace(/"/g, "'"))};">${html}</span></p></div></div>`; };
    m.querySelectorAll('h1, h2, .pzi-szam, blockquote, .pzi-dia > p, .pzi-lista-k p, .pzi-kep-cim').forEach(el => dobozok.push(szoveg(el, esc(el.textContent.trim()))));
    m.querySelectorAll('h1').forEach(el => { const r = el.getBoundingClientRect(); dobozok.push(`<div class="ab ce-sp" style="left:${Math.round(r.left - alap.left)}px;top:${Math.round(r.bottom - alap.top + 4)}px;width:120px;height:8px;"><div class="ce-in" style="background:${akc};border-radius:4px;"></div></div>`); });
    m.querySelectorAll('.pzi-dia li').forEach(li => {
        const r = li.getBoundingClientRect();
        if(li.closest('ol')){ const b = li.querySelector('b'), sp = li.querySelector('span'); if(b) dobozok.push(szoveg(b, esc(b.textContent))); if(sp) dobozok.push(szoveg(sp, esc(sp.textContent))); return; }
        dobozok.push(`<div class="ab ce-sp" style="left:${Math.round(r.left - alap.left)}px;top:${Math.round(r.top - alap.top + 15)}px;width:18px;height:18px;"><div class="ce-in" style="background:${akc};border-radius:50%;"></div></div>`);
        const t = document.createElement('span'); t.textContent = li.textContent.trim(); li.style.paddingLeft = '46px';
        const s = getComputedStyle(li);
        dobozok.push(`<div class="ab ce-sp" style="left:${Math.round(r.left - alap.left + 40)}px;top:${Math.round(r.top - alap.top - 4)}px;width:${Math.round(r.width - 40)}px;height:${Math.round(r.height + 8)}px;"><div class="ce-tx" style="padding:4px 6px;justify-content:flex-start;"><p style="margin:0;line-height:1.3;"><span style="font-size:${parseFloat(s.fontSize)}px;color:${s.color};font-family:${esc(s.fontFamily.replace(/"/g, "'"))};">${esc(li.textContent.trim())}</span></p></div></div>`);
    });
    m.querySelectorAll('.pzi-dia img').forEach(img => { const r = img.getBoundingClientRect(); const src = img.getAttribute('src') || '';
        dobozok.push(`<div class="ab ce-pic" style="${poz(r)}"><div class="ce-in" style="overflow:hidden;border-radius:16px;"><img ${img.dataset.pzikep ? `data-pzikep="${esc(img.dataset.pzikep)}"` : `src="${esc(src)}"`} alt="" style="width:100%;height:100%;object-fit:cover;"></div></div>`); });
    m.remove();
    return { t: 'html', j: x.j || '', h: `<div class="ce" style="background:${esc(hatter)};color:${esc(hs.color)}">${dobozok.join('')}</div>` };
}
// ---- egér / érintés a vásznon ----
let pziEdHuz = null;
document.addEventListener('pointerdown', e => {
    const v = e.target.closest && e.target.closest('#page-prezik .pzi-ed-vaszon'); if(!v || e.button > 0) return;
    const g = pziEdGyoker(); if(!g) return;
    const sorsz = e.target.closest('[data-pziedsorsz]');
    if(sorsz){ e.preventDefault(); const f = g.querySelectorAll('.fr')[+sorsz.dataset.pziedsorsz]; if(f) pziEdValaszt(f, e.shiftKey); return; }
    const h = e.target.closest('[data-pziedh]');
    if(pziEdSzoveg && pziEdTxEl().contains(e.target)) return;     // szövegírás közben a kurzor mozog
    let el = null;
    if(h) el = pziEdSel[0];
    else {
        // a kijelölő keret alatt lévő elemet keressük (a keret maga nem fog egeret)
        const lista = document.elementsFromPoint(e.clientX, e.clientY);
        for(const t of lista){ const ab = t.closest && t.closest('.ab'); if(ab && g.contains(ab) && !pziEdHatter(ab)){ el = ab; break; } }
    }
    if(!el){ pziEdValaszt(null); return; }
    if(!h) pziEdValaszt(el, e.shiftKey);
    if(!pziEdSel.includes(el)) return;
    e.preventDefault();
    const sk = pziEdSk();
    pziEdHuz = { x0: e.clientX, y0: e.clientY, sk, h: h ? h.dataset.pziedh : '', mozdult: false,
        start: pziEdSel.map(s => { const cs = getComputedStyle(s); return { el: s, l: parseFloat(cs.left) || s.offsetLeft, t: parseFloat(cs.top) || s.offsetTop, w: s.offsetWidth, hh: s.offsetHeight }; }),
        tobbi: [...g.querySelectorAll('.ab')].filter(a => !pziEdSel.includes(a) && !pziEdHatter(a) && a.offsetWidth).map(a => [a.offsetLeft, a.offsetTop, a.offsetWidth, a.offsetHeight]) };
    v.setPointerCapture && v.setPointerCapture(e.pointerId);
});
document.addEventListener('pointermove', e => {
    const d = pziEdHuz; if(!d) return;
    let dx = (e.clientX - d.x0) / d.sk, dy = (e.clientY - d.y0) / d.sk;
    if(!d.mozdult){ if(Math.abs(dx) + Math.abs(dy) < 2) return; d.mozdult = true; pziEdElott(); }
    const vonal = [];
    if(!d.h){
        // illesztés: a dia közepére és a többi elem széleire / közepére (6 px-en belül)
        const s0 = d.start[0], kuszob = 6 / d.sk;
        const xs = [[s0.l + dx, 0], [s0.l + dx + s0.w / 2, s0.w / 2], [s0.l + dx + s0.w, s0.w]];
        const ys = [[s0.t + dy, 0], [s0.t + dy + s0.hh / 2, s0.hh / 2], [s0.t + dy + s0.hh, s0.hh]];
        const cx = [640, 0, 1280, ...d.tobbi.flatMap(([l, , w]) => [l, l + w / 2, l + w])], cy = [360, 0, 720, ...d.tobbi.flatMap(([, t, , h]) => [t, t + h / 2, t + h])];
        let bx = null, by = null;
        for(const [x, o] of xs) for(const c of cx) if(Math.abs(x - c) < kuszob && (!bx || Math.abs(x - c) < Math.abs(bx[0]))) bx = [c - x, c];
        for(const [y, o] of ys) for(const c of cy) if(Math.abs(y - c) < kuszob && (!by || Math.abs(y - c) < Math.abs(by[0]))) by = [c - y, c];
        if(bx){ dx += bx[0]; vonal.push(['x', bx[1]]); } if(by){ dy += by[0]; vonal.push(['y', by[1]]); }
        d.start.forEach(s => Object.assign(s.el.style, { left: Math.round(s.l + dx) + 'px', top: Math.round(s.t + dy) + 'px', right: 'auto', bottom: 'auto' }));
    } else {
        const s = d.start[0]; let l = s.l, t = s.t, w = s.w, h = s.hh;
        if(d.h.includes('e')) w = Math.max(10, s.w + dx);
        if(d.h.includes('s')) h = Math.max(10, s.hh + dy);
        if(d.h.includes('w')){ w = Math.max(10, s.w - dx); l = s.l + s.w - w; }
        if(d.h.includes('n')){ h = Math.max(10, s.hh - dy); t = s.t + s.hh - h; }
        // képnél a sarok-fogantyú megtartja az arányt
        if(d.h.length === 2 && s.el.querySelector('img') && !e.shiftKey){ const ar = s.w / s.hh; if(w / h > ar) w = h * ar; else h = w / ar; if(d.h.includes('w')) l = s.l + s.w - w; if(d.h.includes('n')) t = s.t + s.hh - h; }
        Object.assign(s.el.style, { left: Math.round(l) + 'px', top: Math.round(t) + 'px', width: Math.round(w) + 'px', height: Math.round(h) + 'px', right: 'auto', bottom: 'auto' });
    }
    pziEdKeret();
    const k = document.querySelector('#page-prezik .pzi-ed-keret');
    if(k) k.insertAdjacentHTML('beforeend', vonal.map(([t, p]) => t === 'x' ? `<i class="pzi-ed-vonal x" style="left:${p * d.sk}px"></i>` : `<i class="pzi-ed-vonal y" style="top:${p * d.sk}px"></i>`).join(''));
});
document.addEventListener('pointerup', () => { const d = pziEdHuz; if(!d) return; pziEdHuz = null; if(d.mozdult){ pziEdMentes(); pziEdKeret(); } });
document.addEventListener('dblclick', e => {
    const v = e.target.closest && e.target.closest('#page-prezik .pzi-ed-vaszon'); if(!v) return;
    // a dupla kattintás célja gyakran a vászon (a keret két kattintás között újrarajzolódik) – a pont alatti elemet keressük
    const el = pziEdSel[0]; if(!el) return;
    const alatta = document.elementsFromPoint(e.clientX, e.clientY).find(t => el.contains(t)) || el;
    let cel = pziEdSzovegCel(el, alatta);
    if(!cel){   // nem szövegre kattintott (pl. a kártya üres részére): a legközelebbi szöveg
        const tav = x => { const r = x.getBoundingClientRect(); return Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); };
        cel = pziEdSzovegLevelek(el).filter(x => !x.querySelector('img, svg')).sort((a, b) => tav(a) - tav(b))[0] || null; }
    if(cel) pziEdSzovegKezd(el, cel);
});
document.addEventListener('focusout', e => { if(pziEdSzoveg && e.target === pziEdTxEl()) setTimeout(() => { if(pziEdSzoveg && document.activeElement !== pziEdTxEl()) pziEdSzovegVege(); }, 0); });
// a doboz nő a szöveggel (különben a sorok kilógnának / egymásra csúsznának)
function pziEdNo(){
    const el = pziEdSzoveg; if(!el) return;
    if(pziEdTx && pziEdTx !== pziEdSzovegEl(el)){ pziEdKeret(); return; }   // összetett elem egy szövege: a doboz marad
    const t = pziEdSzovegEl(el), kell = Math.ceil(t.scrollHeight);
    if(kell > el.offsetHeight + 1) el.style.height = kell + 'px';
    pziEdKeret();
}
document.addEventListener('input', e => { if(pziEdSzoveg && pziEdTxEl().contains(e.target)) pziEdNo(); });
// Enter: mindig sima sortörés (<br>) az aktuális bekezdésen belül – a böngésző alapból új
// <div>-et szúrna be, ami a rugalmas (flex) dobozokban egymás mellé, nagy hézaggal kerülne.
document.addEventListener('keydown', e => {
    if(!pziEdSzoveg || e.key !== 'Enter' || e.isComposing) return;
    if(!pziEdTxEl().contains(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    if(!document.execCommand('insertLineBreak')){
        const s = getSelection(); if(!s.rangeCount) return;
        const r = s.getRangeAt(0); r.deleteContents(); const br = document.createElement('br'); r.insertNode(br); r.setStartAfter(br); r.collapse(true); s.removeAllRanges(); s.addRange(r);
    }
    pziEdNo();
}, true);
document.addEventListener('keydown', e => {
    if(!pziSzerk || !document.querySelector('#page-prezik .pzi-ed-vaszon') || document.querySelector('.modal-overlay, .pzi-vetito')) return;
    if(pziEdSzoveg){ if(e.key === 'Escape'){ e.preventDefault(); pziEdTxEl().blur(); pziEdSzovegVege(); } return; }
    if(e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
    const mod = e.ctrlKey || e.metaKey;
    if(mod && e.key.toLowerCase() === 'z'){ e.preventDefault(); pziEdVisszavon(); return; }
    if(!pziEdSel.length) return;
    if(mod && e.key.toLowerCase() === 'd'){ e.preventDefault(); pziEdMuvelet('dupl'); return; }
    if(e.key === 'Delete' || e.key === 'Backspace'){ e.preventDefault(); pziEdMuvelet('torol'); return; }
    if(e.key === 'Escape'){ pziEdValaszt(null); return; }
    if(e.key === 'Enter' && pziEdSzovegLevelek(pziEdSel[0]).length){ e.preventDefault(); const lv = pziEdSzovegLevelek(pziEdSel[0]); pziEdSzovegKezd(pziEdSel[0], pziEdVanSzoveg(pziEdSel[0]) ? null : lv[0]); return; }
    const ny = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if(!ny) return;
    e.preventDefault(); const lep = e.shiftKey ? 10 : 1;
    if(!e.repeat) pziEdElott();
    pziEdSel.forEach(s => { const cs = getComputedStyle(s); Object.assign(s.style, { left: Math.round((parseFloat(cs.left) || 0) + ny[0] * lep) + 'px', top: Math.round((parseFloat(cs.top) || 0) + ny[1] * lep) + 'px', right: 'auto', bottom: 'auto' }); });
    pziEdKeret(); clearTimeout(window.__pziEdNyT); window.__pziEdNyT = setTimeout(pziEdMentes, 300);
});
function pziJelez(t){
    const d = document.createElement('div'); d.className = 'pzi-jelzes'; d.textContent = t;
    document.body.appendChild(d); setTimeout(() => d.classList.add('ki'), 3200); setTimeout(() => d.remove(), 3700);
}
// ---- Új dia: üres dia, vagy bármelyik sablon / saját prezentáció diája mintaként ----
function pziDiaGaleria(d){
    const forrasok = [...pziSablonok(d), ...d.lista.filter(p => p !== pziSzerk && p.id !== (pziSzerk && pziSzerk.id))];
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    const kis = x => `<div class="pzi-gal-elo pzi-tema-${PZI_TEMA}"><div class="pzi-elo-bel" style="--sk:${170 / 1280}">${pziDiaHtml(x)}</div></div>`;
    const sotet = false;
    const ures = [['Üres – világos', '#ffffff'], ['Üres – sötétkék', '#0f2f5f'], ['Üres – fekete', '#0b1020']].map(([n, bg]) => ({ n, x: { t: 'html', j: '', h: `<div class="ce" style="background:${bg}"></div>` } }));
    const cimes = { n: 'Cím + szöveg', x: { t: 'html', j: '', h: `<div class="ce" style="background:${sotet ? '#0f2f5f' : '#ffffff'}"><div class="ab ce-sp" style="left:96px;top:70px;width:1000px;height:90px;"><div class="ce-tx" style="padding:4.8px 9.6px;justify-content:flex-start;"><p style="margin:0;line-height:1.15;"><span style="font-size:54px;font-weight:700;color:${sotet ? '#ffffff' : '#0f2f5f'};font-family:'Poppins',sans-serif;">Cím</span></p></div></div><div class="ab ce-sp" style="left:96px;top:190px;width:1080px;height:420px;"><div class="ce-tx" style="padding:4.8px 9.6px;justify-content:flex-start;"><p style="margin:0;line-height:1.45;"><span style="font-size:30px;font-weight:400;color:${sotet ? '#dbe7ff' : '#334155'};font-family:'Poppins',sans-serif;">Szöveg</span></p></div></div></div>` } };
    ov.innerHTML = `<div class="modal pz-modal pzi-gal-modal" style="max-width:980px;"><div class="modal-head"><h3>Új dia</h3><button class="modal-x" data-x>&times;</button></div>
        <div class="modal-body">
            <h4 class="pzi-gal-cim">Alap</h4>
            <div class="pzi-gal-racs">${[...ures, cimes].map((u, i) => `<button type="button" class="pzi-gal-db" data-pziga="a${i}">${kis(u.x, 'vilagos')}<span>${esc(u.n)}</span></button>`).join('')}</div>
            ${forrasok.map((p, pi) => `<h4 class="pzi-gal-cim">${esc(p.n || 'Prezentáció')}<em>${p.sablon ? 'sablon' : 'saját'} · ${p.diak.length} dia</em></h4>
                <div class="pzi-gal-racs">${p.diak.map((x, i) => `<button type="button" class="pzi-gal-db" data-pziga="${pi}:${i}">${kis(x)}<span>${i + 1}. dia</span></button>`).join('')}</div>`).join('')}
        </div></div>`;
    document.body.appendChild(ov); pziKepekBetolt(ov);
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-x]')){ ov.remove(); return; }
        const b = e.target.closest('[data-pziga]'); if(!b) return;
        const k = b.dataset.pziga; let x;
        if(k[0] === 'a') x = [...ures, cimes][+k.slice(1)].x;
        else { const [pi, i] = k.split(':').map(Number); x = forrasok[pi].diak[i]; }
        x = JSON.parse(JSON.stringify(x)); delete x.o; delete x.rejt;
        if(x.t !== 'html') x = pziAtalakit(x, PZI_TEMA);
        pziSzerk.diak.splice(pziDia + 1, 0, x); pziDia++; pziMent(); ov.remove(); renderPrezik();
    });
}
// ---- Elemek a sablonokból: logók, ikonok, képek, kiemelő formák ----
function pziElemek(d){
    const lat = new Map(), dp = new DOMParser();
    const px = (st, k) => { const m = String(st || '').match(new RegExp('(?:^|;)\\s*' + k + ':\\s*([\\d.]+)px')); return m ? +m[1] : null; };
    for(const p of [...pziSablonok(d), ...d.lista]) for(const x of p.diak){
        if(x.t !== 'html' || !x.h) continue;
        const doc = dp.parseFromString(`<div>${x.h}</div>`, 'text/html'), gy = doc.body.firstElementChild.firstElementChild; if(!gy) continue;
        for(const el of gy.querySelectorAll(':scope > .ab')){
            const st = el.getAttribute('style') || '', w = px(st, 'width'), h = px(st, 'height');
            if(w == null || h == null || (w >= 1200 && h >= 650) || w < 8 || h < 4) continue;
            if((el.textContent || '').trim()) continue;
            const img = el.querySelector('img'), inn = el.querySelector('.ce-in');
            let kulcs;
            if(img){ const src = img.getAttribute('src') || ''; if(!src || /^data:/.test(src) && src.length > 200000) continue; kulcs = 'k:' + src; }
            else if(inn && /background/.test(inn.getAttribute('style') || '')) kulcs = 'f:' + (inn.getAttribute('style') || '') + Math.round(w / 40) + 'x' + Math.round(h / 40);
            else if(el.querySelector('svg')) kulcs = 's:' + el.innerHTML.length + ':' + Math.round(w) + 'x' + Math.round(h);
            else continue;
            if(lat.has(kulcs)) continue;
            const c = el.cloneNode(true); c.classList.remove('fr'); c.removeAttribute('data-k'); c.removeAttribute('data-a');
            ['--d', '--t'].forEach(v => c.style.removeProperty(v));
            Object.assign(c.style, { left: '0px', top: '0px', right: 'auto', bottom: 'auto' });
            lat.set(kulcs, { html: c.outerHTML, w, h, tipus: kulcs[0], forras: p.n });
        }
        if(lat.size > 160) break;
    }
    return [...lat.values()];
}
function pziElemGaleria(d){
    const l = pziElemek(d);
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    const elo = e => { const sk = Math.min(1, 104 / e.w, 64 / e.h);
        return `<div class="pzi-el-elo"><div style="position:relative;width:${e.w * sk}px;height:${e.h * sk}px;"><div style="position:absolute;left:0;top:0;width:${e.w}px;height:${e.h}px;transform:scale(${sk});transform-origin:0 0;" class="ce-elo">${e.html}</div></div></div>`; };
    const csop = [['k', 'Képek, logók, ikonok'], ['s', 'Rajzolt ikonok'], ['f', 'Formák, kiemelő sávok']];
    ov.innerHTML = `<div class="modal pz-modal pzi-gal-modal" style="max-width:900px;"><div class="modal-head"><h3>Elem beszúrása</h3><button class="modal-x" data-x>&times;</button></div>
        <div class="modal-body">${l.length ? csop.map(([k, n]) => { const t = l.map((e, i) => [e, i]).filter(([e]) => e.tipus === k); return t.length ? `<h4 class="pzi-gal-cim">${n}<em>${t.length}</em></h4>
            <div class="pzi-el-racs">${t.map(([e, i]) => `<button type="button" class="pzi-el-db" data-pziel="${i}" title="${esc(e.forras || '')}"><div class="ce" style="position:relative;inset:auto;width:100%;height:100%;background:none;">${elo(e)}</div></button>`).join('')}</div>` : ''; }).join('')
            : '<p class="pzi-ures">A sablonokban még nincs beszúrható elem.</p>'}</div></div>`;
    document.body.appendChild(ov); pziKepekBetolt(ov);
    ov.addEventListener('click', e => {
        if(e.target === ov || e.target.closest('[data-x]')){ ov.remove(); return; }
        const b = e.target.closest('[data-pziel]'); if(!b) return;
        const el = l[+b.dataset.pziel], g = pziEdGyoker(); if(!el || !g){ ov.remove(); return; }
        pziEdElott();
        const t = document.createElement('div'); t.innerHTML = el.html; const uj = t.firstElementChild;
        Object.assign(uj.style, { left: Math.round(640 - el.w / 2) + 'px', top: Math.round(360 - el.h / 2) + 'px', right: 'auto', bottom: 'auto' });
        g.appendChild(uj); pziKepekBetolt(g); pziEdSel = [uj]; pziEdMentes(); pziEdKeret(); ov.remove();
    });
}
let pziMentT = null;
const pziMent = () => { clearTimeout(pziMentT); pziMentT = setTimeout(() => prvMent('prezik'), 400); };
document.addEventListener('input', e => {
    if(!pziSzerk || !e.target.closest || !e.target.closest('#page-prezik')) return;
    const t = e.target, x = pziSzerk.diak[pziDia];
    if(t.dataset.pzip){ pziSzerk[t.dataset.pzip] = t.value; pziMent(); if(t.dataset.pzip === 'tema') renderPrezik(); return; }
    if(t.dataset.pzid && x){
        x[t.dataset.pzid] = t.value; pziMent();
        if(t.dataset.pzid === 't'){ renderPrezik(); return; }
        if(x.t === 'html') return;
        // csak az előnézetek frissülnek, a mezőből nem ugrik ki a kurzor
        const nagy = document.querySelector('#page-prezik [data-pzinagy] .pzi-elo-bel'); if(nagy) nagy.innerHTML = pziDiaHtml(x);
        const mini = document.querySelector(`#page-prezik [data-pzidia="${pziDia}"] .pzi-elo-bel`); if(mini) mini.innerHTML = pziDiaHtml(x);
    }
});
document.addEventListener('click', async e => {
    if(!e.target.closest || !e.target.closest('#page-prezik')) return;
    const d = await pziAdat();
    const of = id => pziMind(d).find(p => p.id === id);
    const ind = e.target.closest('[data-pziindit]'); if(ind){ const p = of(ind.dataset.pziindit); if(p) pziInditas(p); return; }
    // létrehozás, szerkesztés, törlés, közzététel: csak az admin
    if(!window.sfIsAdmin && e.target.closest('[data-pziuj], [data-pziszerk], [data-pzitorol], [data-pzikozze], [data-pzisablonvissza], [data-pzimentsablon]')){
        alert('A prezentációk közösek – feltölteni és módosítani csak az admin tud.'); return; }
    if(e.target.closest('[data-pziuj]')){
        // új prezentáció: rögtön közös, a szerkesztőben „Mentés”-sel kerül ki mindenkihez
        const p = { id: 'tpl-u' + pziId(), sablon: 1, sajatSablon: 1, n: 'Új prezentáció', tema: PZI_TEMA, diak: [{ t: 'cim', c: 'Cím', s: 'Alcím', j: '' }] };
        pziSzerk = JSON.parse(JSON.stringify(p)); pziSzerk._tpl = p.id; pziSzerk._uj = 1; pziEdVissza = []; pziDia = 0; renderPrezik(); return;
    }
    const kz = e.target.closest('[data-pzikozze]');
    if(kz){ const p = d.lista.find(z => z.id === kz.dataset.pzikozze); if(!p) return;
        const c = JSON.parse(JSON.stringify(p)); c.id = 'tpl-u' + pziId(); delete c.forras; delete c.regi; c.tema = PZI_TEMA; c.diak.forEach(x => { delete x.o; });
        d.sablonok = d.sablonok || {}; d.sablonok[c.id] = c; d.lista = d.lista.filter(z => z !== p); PRV.prezik.lista = d.lista; prvMent('prezik');
        renderPrezik(); pziJelez(`„${c.n}” közzétéve – mostantól mindenkinél megjelenik.`); return; }
    const sz = e.target.closest('[data-pziszerk]');
    if(sz){ const p = of(sz.dataset.pziszerk); if(!p) return;
        // sablon: munkapéldányon szerkesztünk, csak a „Mentés sajátként / sablonként” ír el bárhová
        if(p.sablon){ pziSzerk = JSON.parse(JSON.stringify(p)); pziSzerk._tpl = p.id; pziSzerk.diak.forEach((x, i) => { if(x.o == null && !p.sajatSablon) x.o = i; }); pziEdVissza = []; }
        else pziSzerk = p;
        pziDia = 0; renderPrezik(); return; }
    if(e.target.closest('[data-pzisablonvissza]')){ d.rejtettSablonok = []; prvMent('prezik'); renderPrezik(); return; }
    const tr = e.target.closest('[data-pzitorol]');
    if(tr){ const p = of(tr.dataset.pzitorol); if(!p || !confirm(`Törlöd a(z) „${p.n}” prezentációt?${p.sablon ? ' Mindenkinél eltűnik.' : ''}${p.sablon && !p.sajatSablon ? '\n\nA beépített prezentáció a lista alján a „Törölt beépített prezentációk visszaállítása” linkkel visszahozható.' : ''}`)) return;
        if(p.sablon){ const ki = d.sablonok && d.sablonok[p.id];
            if(ki){ delete d.sablonok[p.id]; pziKepTakarit(ki.diak.flatMap(pziDiaKepek), d); }
            if(!p.sajatSablon){ d.rejtettSablonok = [...new Set([...(d.rejtettSablonok || []), p.id])]; }
            prvMent('prezik'); renderPrezik(); return; }
        d.lista = d.lista.filter(z => z !== p); PRV.prezik.lista = d.lista; prvMent('prezik');
        pziKepTakarit(p.diak.flatMap(x => [x.kepId, ...[...String(x.h || '').matchAll(/data-pzikep="([^"]+)"/g)].map(m => m[1])]), d); renderPrezik(); return; }
    if(!pziSzerk) return;
    if(e.target.closest('[data-pzikesz]')){ prvMent('prezik'); pziSzerk = null; renderPrezik(); return; }
    if(e.target.closest('[data-pzivetitvazlat]')){ pziInditas(pziSzerk); return; }
    if(e.target.closest('[data-pzielvet]')){ if(!confirm('Kilépsz mentés nélkül? A módosítások elvesznek.')) return; pziSzerk = null; renderPrezik(); return; }
    const tisztit = p => { const c = JSON.parse(JSON.stringify(p)); delete c._tpl; delete c.sablon; delete c.modositott; delete c.sajatSablon; return c; };
    if(e.target.closest('[data-pzimentsablon]')){
        d.sablonok = d.sablonok || {};
        if(pziSzerk._tpl){ const c = tisztit(pziSzerk); c.id = pziSzerk._tpl; delete c._uj; d.sablonok[c.id] = c; prvMent('prezik'); pziSzerk = null; renderPrezik(); pziJelez('Elmentve – mindenkinél ez a változat jelenik meg.'); return; }
        const n = prompt('A sablon neve:', pziSzerk.n || 'Saját sablon'); if(!n) return;
        const c = tisztit(pziSzerk); c.id = 'tpl-u' + pziId(); c.n = n.trim().slice(0, 80); delete c.forras; c.diak.forEach(x => { delete x.o; });
        d.sablonok[c.id] = c; prvMent('prezik'); pziJelez(`„${c.n}” felkerült a Sablonok közé.`); return; }
    if(e.target.closest('[data-pziujgaleria]')){ pziDiaGaleria(d); return; }
    if(e.target.closest('[data-pzielemek]')){ pziElemGaleria(d); return; }
    const di = e.target.closest('[data-pzidia]');
    const gomb = e.target.closest('[data-pzifel],[data-pzile],[data-pzidel]');
    const l = pziSzerk.diak;
    const du = e.target.closest('[data-pzidupl]'); if(du){ const i = +du.dataset.pzidupl; l.splice(i + 1, 0, JSON.parse(JSON.stringify(l[i]))); pziDia = i + 1; pziMent(); renderPrezik(); return; }
    const rj = e.target.closest('[data-pzirejt]'); if(rj){ const y = l[+rj.dataset.pzirejt]; if(y.rejt) delete y.rejt; else y.rejt = 1; pziMent(); renderPrezik(); return; }
    if(gomb){
        const i = +(gomb.dataset.pzifel ?? gomb.dataset.pzile ?? gomb.dataset.pzidel);
        if(gomb.dataset.pzifel != null && i > 0){ [l[i - 1], l[i]] = [l[i], l[i - 1]]; pziDia = i - 1; }
        else if(gomb.dataset.pzile != null && i < l.length - 1){ [l[i + 1], l[i]] = [l[i], l[i + 1]]; pziDia = i + 1; }
        else if(gomb.dataset.pzidel != null && l.length > 1){ const [ki] = l.splice(i, 1); pziDia = Math.min(pziDia, l.length - 1); if(ki && ki.kepId) pziKepTakarit([ki.kepId], d); }
        pziMent(); renderPrezik(); return;
    }
    if(di){ pziDia = +di.dataset.pzidia; renderPrezik(); return; }
    if(e.target.closest('[data-pziujdia]')){ l.splice(pziDia + 1, 0, { t: 'lista', c: 'Új dia', s: 'Első pont\nMásodik pont', j: '' }); pziDia++; pziMent(); renderPrezik(); return; }
    if(e.target.closest('[data-pziujszabad]')){ const sotet = false;
        l.splice(pziDia + 1, 0, { t: 'html', j: '', h: `<div class="ce" style="background:${sotet ? '#0f2f5f' : '#ffffff'}"></div>` }); pziDia++; pziMent(); renderPrezik(); return; }
    const ed = e.target.closest('[data-pzied]'); if(ed){ pziEdMuvelet(ed.dataset.pzied); return; }
    if(e.target.closest('[data-pziedvissza]')){ pziEdVisszavon(); return; }
    if(e.target.closest('[data-pziatalakit]')){ pziEdElott(); l[pziDia] = { ...pziAtalakit(l[pziDia], PZI_TEMA), ...(l[pziDia].o != null ? { o: l[pziDia].o } : {}) }; pziMent(); renderPrezik(); return; }
});
document.addEventListener('change', e => { if(e.target.matches && e.target.matches('#page-prezik [data-pzifajl]')){ pziFeltolt(e.target.files); e.target.value = ''; } });
document.addEventListener('change', e => {
    const t = e.target; if(!t.closest || !t.closest('#page-prezik .pzi-ed-sav')) return;
    if(t.matches('[data-pziedkep]')){ const f = t.files[0]; t.value = ''; pziEdKep(f); return; }
    if(t.matches('[data-pziedanim]')){ pziEdElott(); pziEdSel.forEach(el => { if(t.value) el.dataset.a = t.value; else { delete el.dataset.a; el.classList.remove('fr'); delete el.dataset.k; } }); pziEdMentes(); pziEdKeret(); return; }
    if(t.matches('[data-pziedsor]')){ pziEdElott(); const g = pziEdGyoker(); pziEdSorszamoz(g);
        pziEdSel.forEach(el => { el.dataset.k = t.value === 'uj' ? 9999 : t.value; }); pziEdSorszamoz(g); pziEdMentes(); pziEdKeret(); return; }
    if(t.matches('[data-pziedfr]')){ pziEdElott(); const g = pziEdGyoker();
        const kov = Math.max(0, ...[...g.querySelectorAll('.fr[data-k]')].map(f => +f.dataset.k || 0)) + 1;
        pziEdSel.forEach(el => { if(t.checked){ el.classList.add('fr'); el.dataset.k = kov; if(!el.dataset.a) el.dataset.a = 'fel'; } else { el.classList.remove('fr'); delete el.dataset.k; } });
        pziEdMentes(); pziEdKeret(); return; }
});
document.addEventListener('input', e => {
    const t = e.target; if(!t.closest || !t.closest('#page-prezik .pzi-ed-sav')) return;
    if(t.matches('[data-pziedhatter]')){ const g = pziEdGyoker(); if(!g) return; if(!t.dataset.volt){ t.dataset.volt = 1; pziEdElott(); }
        g.style.background = t.value; t.previousElementSibling.style.background = t.value; clearTimeout(window.__pziHT); window.__pziHT = setTimeout(pziEdMentes, 250); return; }
    if(t.matches('[data-pziedszin]')){ if(!t.dataset.volt){ t.dataset.volt = 1; pziEdElott(); }
        const tolt = t.dataset.pziedszin === 'tolt';
        pziEdSel.forEach(el => { if(tolt){ (el.querySelector(':scope > .ce-in') || el).style.background = t.value; }
            else { const l = [...pziEdSzovegEl(el).querySelectorAll('span, p, li, b, strong')].filter(s => s.textContent.trim()); (l.length ? l : [pziEdSzovegEl(el)]).forEach(s => { s.style.color = t.value; }); } });
        const minta = t.previousElementSibling; if(minta) minta.style[tolt ? 'background' : 'color'] = t.value;
        clearTimeout(window.__pziHT); window.__pziHT = setTimeout(pziEdMentes, 250); }
});
// diák sorrendje húzással
let pziHuzDia = null;
document.addEventListener('dragstart', e => { const li = e.target.closest && e.target.closest('#page-prezik [data-pzidia][draggable]'); if(!li) return; pziHuzDia = +li.dataset.pzidia; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(pziHuzDia)); } catch(_){} li.classList.add('huz'); });
document.addEventListener('dragover', e => { if(pziHuzDia == null) return; const li = e.target.closest && e.target.closest('#page-prezik [data-pzidia]'); if(!li) return; e.preventDefault();
    document.querySelectorAll('#page-prezik .pzi-sz-li').forEach(x => x.classList.remove('ide-fel', 'ide-le'));
    const r = li.getBoundingClientRect(); li.classList.add(e.clientY < r.top + r.height / 2 ? 'ide-fel' : 'ide-le'); });
document.addEventListener('dragend', () => { pziHuzDia = null; document.querySelectorAll('#page-prezik .pzi-sz-li').forEach(x => x.classList.remove('ide-fel', 'ide-le', 'huz')); });
document.addEventListener('drop', e => { if(pziHuzDia == null || !pziSzerk) return; const li = e.target.closest && e.target.closest('#page-prezik [data-pzidia]'); if(!li) return; e.preventDefault(); e.stopPropagation();
    const r = li.getBoundingClientRect(); let cel = +li.dataset.pzidia + (e.clientY < r.top + r.height / 2 ? 0 : 1);
    const l = pziSzerk.diak, [x] = l.splice(pziHuzDia, 1); if(cel > pziHuzDia) cel--; l.splice(cel, 0, x);
    pziDia = cel; pziHuzDia = null; pziMent(); renderPrezik(); }, true);
document.addEventListener('dragover', e => { const z = e.target.closest && e.target.closest('#page-prezik'); if(!z) return; e.preventDefault(); const dz = z.querySelector('[data-pzidrop]'); if(dz) dz.classList.add('on'); });
document.addEventListener('dragleave', e => { if(e.target.matches && e.target.matches('[data-pzidrop]')) e.target.classList.remove('on'); });
document.addEventListener('drop', e => { const z = e.target.closest && e.target.closest('#page-prezik'); if(!z) return; e.preventDefault();
    const dz = z.querySelector('[data-pzidrop]'); if(dz) dz.classList.remove('on'); pziFeltolt(e.dataTransfer && e.dataTransfer.files); });
window.sfShowPrezik = function(){ pziSzerk = null; renderPrezik(); };
// ---- vetítés ----
function pziInditas(p){
    const helyek = pziHelyek(p);
    if(!helyek.length) return pziVetit(p, {});
    const elozo = store.load('sf_pzi_kitolt', {});
    const ov = document.createElement('div'); ov.className = 'modal-overlay';
    ov.innerHTML = `<div class="modal sb-modal pzi-kit-modal"><div class="modal-head">Vetítés: ${esc(p.n)}</div>
        <div class="modal-body"><p class="sb-tipp" style="margin-top:0">Töltsd ki a mezőket – a legutóbb beírt érték megmarad, így csak azt kell átírnod, ami változott.</p>
            ${helyek.map(([h, a]) => `<label class="sb-mezo"><span>${esc(h)}</span><input class="sb-in" data-pzih="${esc(h)}" value="${esc(elozo[h] || a || '')}" maxlength="120"></label>`).join('')}</div>
        <div class="modal-foot"><button type="button" class="btn" data-x>Mégse</button><button type="button" class="btn primary" data-ok>▶ Indítás</button></div></div>`;
    document.body.appendChild(ov);
    const elso = ov.querySelector('[data-pzih]'); if(elso) elso.focus();
    const indit = () => { const kit = {}; ov.querySelectorAll('[data-pzih]').forEach(i => { kit[i.dataset.pzih] = i.value; });
        store.save('sf_pzi_kitolt', Object.assign(elozo, kit)); ov.remove(); pziVetit(p, kit); };
    ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('[data-x]')) ov.remove(); else if(e.target.closest('[data-ok]')) indit(); });
    ov.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); indit(); } });
}
// A dia megjelenésekor (vagy egy kattintásra előjövő elemnél) felpörgeti a számokat.
function pziSzamlal(gyoker, fr){
    const els = [...gyoker.querySelectorAll('[data-szam]')]; if(gyoker.matches('[data-szam]')) els.unshift(gyoker);
    els.forEach(el => {
        if(!fr && el.closest('.fr')) return;
        const vege = el.dataset.vege || (el.dataset.vege = el.textContent);
        const m = vege.match(/\d{1,3}(?:[  ]\d{3})+|\d+/); if(!m) return;
        const cel = parseInt(m[0].replace(/\D/g, ''), 10); if(!cel) return;
        const t0 = performance.now() + (parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 0) * 1000 + 150, dur = 1300;
        const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
        const tik = most => { if(!el.isConnected) return;
            const t = Math.min(1, Math.max(0, (most - t0) / dur)), e = 1 - Math.pow(1 - t, 3);
            if(t < 1){ el.textContent = vege.replace(m[0], fmt(Math.round(cel * e))); requestAnimationFrame(tik); } else el.textContent = vege; };
        el.textContent = vege.replace(m[0], '0'); requestAnimationFrame(tik);
    });
}
// opt (elemzés-találkozó): { lepes: 'b1'|'b2', vegen: fn, vegeCim } – a végén továbblép a folyamat következő lépésére
// ===== Prezentáció-mérés (Control): hányszor nyitották meg és mennyi időt töltöttek rajta =====
// Az idő csak látható fülön számít. Megnyitáskor +1, kilépéskor (vagy a lap bezárásakor) az eltöltött másodpercek.
function pziMeresKulcs(p){
    const nev = String(p.n || 'Prezentáció').trim();
    return { kulcs: (String(p.id || 'x') + '_' + nev).replace(/[^A-Za-z0-9áéíóöőúüűÁÉÍÓÖŐÚÜŰ]+/g, '_').slice(0, 90), nev };
}
function pziMeresIndit(p){
    const { kulcs, nev } = pziMeresKulcs(p), nap = todayKey();
    let sec = 0, kesz = false;
    const t = setInterval(() => { if(!document.hidden) sec++; }, 1000);
    const kuld = (darab, s) => { if(typeof window.sfPreziKuld === 'function' && window.sfCurrentUser && !document.body.classList.contains('sf-privat'))
        window.sfPreziKuld(nap.slice(0, 7), nap, kulcs, nev, darab, s).catch(e => console.warn('Prezentáció-mérés mentése sikertelen:', e)); };
    kuld(1, 0);
    const vege = () => { if(kesz) return; kesz = true; clearInterval(t); removeEventListener('pagehide', vege); if(sec >= 1) kuld(0, sec); };
    addEventListener('pagehide', vege);
    return { vege };
}
function pziVetit(p, kit, opt){
    opt = opt || {};
    if(p.diak.some(x => x.rejt)) p = { ...p, diak: p.diak.filter(x => !x.rejt) };
    let i = 0, lepes = 0, frs = [];
    const v = document.createElement('div');
    v.className = `pzi-vetito pzi-tema-${PZI_TEMA}`; v.tabIndex = -1;
    v.innerHTML = `<div class="pzi-szinpad pzi-tema-${PZI_TEMA}"></div><div class="pzi-jegyzet" hidden><b>Jegyzet</b><span></span></div>
        <div class="pzi-sav"><button type="button" data-v="elo" title="Előző (←)">‹</button><span class="pzi-szaml"></span><button type="button" data-v="kov" title="Következő (→, szóköz)">›</button>
            <i class="pzi-hal"><i></i></i>
            <button type="button" data-v="jegyzet" title="Előadói jegyzet (J)">Jegyzet</button>
            <button type="button" data-v="prezenter" title="Prezenter nézet két képernyőhöz: a kivetítőn a dia, itt a következő dia, a jegyzet és az idő (P)">Prezenter</button>
            ${opt.vegen ? `<button type="button" class="pzi-tovabb" data-v="tovabb" hidden>${esc(opt.vegeCim || 'Tovább')} ›</button>` : ''}
            <button type="button" data-v="savrejt" title="Felső sáv elrejtése / visszahozása (H)">⤒</button><button type="button" data-v="teljes" title="Teljes képernyő (F)">⛶</button><button type="button" data-v="ki" title="Kilépés (Esc)">✕</button></div>
        <div class="pzi-prezpan"><div class="pzi-prezfej"><b class="pzi-kovcim">Következő</b><span class="pzi-prezmeg"></span></div>
            <div class="pzi-kovi pzi-tema-${PZI_TEMA}"></div>
            <div class="pzi-prezido"><button type="button" data-v="ido" title="Eltelt idő – kattintásra nullázódik"><span class="pzi-eltelt">00:00</span></button><span class="pzi-ora"></span></div>
            <div class="pzi-prezjegy"><b>Jegyzet</b><div></div></div></div>`;
    // a találkozó közben a sáv felül van, ugyanúgy, mint az elemzésnél és az értékelésnél
    // a navigációs sáv mindig felül van: a találkozón a lépésekkel, máskor a prezentáció nevével
    v.classList.add('pzi-fent');
    if(opt.lepes) v.querySelector('.pzi-sav').insertAdjacentHTML('afterbegin', '<span class="ef-logo">Pénzügyi elemzés</span>' + talLepesHtml(opt.lepes));
    else v.querySelector('.pzi-sav').insertAdjacentHTML('afterbegin', `<span class="ef-logo pzi-cim" title="${esc(p.n || '')}">${esc(p.n || 'Prezentáció')}</span>`);
    document.body.appendChild(v); document.body.classList.add('pzi-vetit');
    const mer = pziMeresIndit(p);
    const szinpad = v.querySelector('.pzi-szinpad'), jegyz = v.querySelector('.pzi-jegyzet');
    const sav = () => {
        v.querySelector('.pzi-szaml').textContent = `${i + 1} / ${p.diak.length}`;
        v.querySelector('.pzi-hal i').style.width = (i + 1) / p.diak.length * 100 + '%';
        jegyz.querySelector('span').textContent = cegSzov(p.diak[i].j).replace(/&amp;/g, '&') || 'Ehhez a diához nincs jegyzet.';
        v.querySelector('[data-v="jegyzet"]').classList.toggle('on', !jegyz.hidden);
        const tb = v.querySelector('[data-v="tovabb"]'); if(tb) tb.hidden = i < p.diak.length - 1;
    };
    // kattintásra előjövő elemek: az azonos data-k értékűek egyszerre (PowerPoint „kattintásra” csoport)
    const csoportok = dia => { const csop = new Map();
        (dia ? [...dia.querySelectorAll('.fr')] : []).forEach((f, n) => { const k = f.dataset.k != null ? 'k' + String(f.dataset.k).padStart(3, '0') : 'e' + n; if(!csop.has(k)) csop.set(k, []); csop.get(k).push(f); });
        return [...csop.keys()].sort((a, b) => a[0] === b[0] ? (a[0] === 'k' ? a.localeCompare(b) : +a.slice(1) - +b.slice(1)) : 0).map(k => csop.get(k)); };
    // ---- prezenter nézet: a kivetítőn (külön ablak) a dia, itt az aktuális + a következő dia, a jegyzet és az idő ----
    let koz = null, kfrs = [], prezT = null, prez0 = 0, kovI = -1;
    const kozSzinpad = () => { try { return koz && !koz.closed ? koz.document.querySelector('.pzi-szinpad') : null; } catch(_){ return null; } };
    const kozMeretez = () => { const ks = kozSzinpad(), c = ks && ks.querySelector('.pzi-vaszon'); if(c) c.style.setProperty('--pzi-sk', Math.min(ks.clientWidth / 1280, ks.clientHeight / 720)); };
    const kozRajz = vissza => { const ks = kozSzinpad(); if(!ks) return;
        ks.innerHTML = `<div class="pzi-vaszon">${pziDiaHtml(p.diak[i], kit)}</div>`;
        const kd = ks.querySelector('.pzi-dia'); kfrs = csoportok(kd); kozMeretez(); pziKepekBetolt(ks);
        if(!kd) return;
        if(vissza){ kd.classList.add('kesz', 'be'); kfrs.flat().forEach(f => f.classList.add('lat')); }
        else { void kd.offsetWidth; koz.requestAnimationFrame(() => { kd.classList.add('be'); pziSzamlal(kd, false); }); }
    };
    const kovMeretez = () => { const k = v.querySelector('.pzi-kovi'), c = k.querySelector('.pzi-vaszon'); if(c) c.style.setProperty('--pzi-sk', k.clientWidth / 1280); };
    const ketJegy = n => String(n).padStart(2, '0');
    const prezOra = () => { if(!v.classList.contains('pzi-prez')) return;
        if(!kozSzinpad()) return prezKi();   // a kivetítő ablakát bezárták
        const s = Math.floor((Date.now() - prez0) / 1000), h = Math.floor(s / 3600);
        v.querySelector('.pzi-eltelt').textContent = (h ? h + ':' : '') + ketJegy(Math.floor(s / 60) % 60) + ':' + ketJegy(s % 60);
        const most = new Date(); v.querySelector('.pzi-ora').textContent = ketJegy(most.getHours()) + ':' + ketJegy(most.getMinutes()); };
    const prezInfo = () => { if(!v.classList.contains('pzi-prez')) return;
        v.querySelector('.pzi-prezjegy div').textContent = cegSzov(p.diak[i].j).replace(/&amp;/g, '&') || 'Ehhez a diához nincs jegyzet.';
        const meg = frs.length - lepes;
        v.querySelector('.pzi-prezmeg').textContent = meg > 0 ? `Még ${meg} kattintás ezen a dián` : '';
        if(kovI === i) return; kovI = i;
        const kovi = v.querySelector('.pzi-kovi'), k = p.diak[i + 1];
        v.querySelector('.pzi-kovcim').textContent = k ? `Következő · ${i + 2} / ${p.diak.length}` : 'Következő';
        kovi.innerHTML = k ? `<div class="pzi-vaszon">${pziDiaHtml(k, kit)}</div>` : `<div class="pzi-kovi-vege">${opt.vegen ? esc(opt.vegeCim || 'Tovább') + ' ›' : 'Ez az utolsó dia'}</div>`;
        const kd = kovi.querySelector('.pzi-dia'); if(kd){ kd.classList.add('kesz', 'be'); kd.querySelectorAll('.fr').forEach(f => f.classList.add('lat')); }
        pziKepekBetolt(kovi); kovMeretez(); };
    const prezBe = () => {
        if(innerWidth <= 760) return;
        const w = window.open('', 'sf_pzi_kozonseg', 'popup,width=1280,height=760');
        if(!w){ if(typeof sfToast === 'function') sfToast('A böngésző letiltotta a felugró ablakot. Engedélyezd ennél az oldalnál, és próbáld újra.', 5000); return; }
        koz = w;
        const d = w.document;
        const css = [...document.querySelectorAll('link[rel="stylesheet"]')].map(l => `<link rel="stylesheet" href="${esc(l.href)}">`).join('')
            + [...document.querySelectorAll('style')].map(x => x.outerHTML).join('');
        d.open();
        d.write(`<!DOCTYPE html><html lang="hu" class="${esc(document.documentElement.className)}"><head><meta charset="utf-8"><title>${esc(p.n || 'Prezentáció')} – kivetítés</title>${css}</head>
            <body class="pzi-vetit"><div class="pzi-vetito pzi-kozonseg pzi-tema-${PZI_TEMA}" tabindex="-1"><div class="pzi-szinpad pzi-tema-${PZI_TEMA}"></div>
            <div class="pzi-koztipp">Ez a kivetítő ablaka. Húzd a kivetítőre, majd kattints bele (vagy nyomd meg az F-et) a teljes képernyőhöz.</div></div></body></html>`);
        d.close();
        const kv = d.querySelector('.pzi-vetito');
        const kozTeljes = () => { if(d.fullscreenElement) d.exitFullscreen().catch(() => {}); else if(kv.requestFullscreen) kv.requestFullscreen().catch(() => {}); };
        kv.addEventListener('click', e => { if(!d.fullscreenElement && !kv.classList.contains('volt')){ kv.classList.add('volt'); kozTeljes(); return; }
            lep(e.clientX < w.innerWidth / 3 ? -1 : 1); });
        w.addEventListener('keydown', e => { if(e.key === 'f' || e.key === 'F'){ kozTeljes(); return; } if('pPhH'.includes(e.key)) return; bill(e); });
        w.addEventListener('resize', kozMeretez);
        d.addEventListener('fullscreenchange', () => { kv.classList.toggle('teljes', !!d.fullscreenElement); kozMeretez(); });
        setTimeout(() => kv.classList.add('volt'), 12000);
        // ha van második képernyő (és a böngésző engedi), az ablak magától átkerül oda
        (async () => { try {
            if(window.screen.isExtended === false){ if(typeof sfToast === 'function') sfToast('Nem látok második képernyőt – a kivetítés külön ablakban nyílt meg, húzd át a kivetítőre.', 5000); return; }
            if(!('getScreenDetails' in window)) return;
            const sd = await window.getScreenDetails(); const mas = sd.screens.find(x => x !== sd.currentScreen);
            if(mas && !w.closed){ w.moveTo(mas.availLeft, mas.availTop); w.resizeTo(mas.availWidth, mas.availHeight); }
        } catch(_){} })();
        if(document.fullscreenElement) document.exitFullscreen().catch(() => {});
        v.classList.add('pzi-prez'); v.classList.remove('pzi-savrejt', 'pzi-savlat');
        v.querySelector('[data-v="prezenter"]').classList.add('on');
        prez0 = Date.now(); kovI = -1; clearInterval(prezT); prezT = setInterval(prezOra, 1000);
        // a kivetítő a mostani állapotból indul (a már előhívott elemekkel együtt)
        const mar = lepes; kozRajz(mar > 0 && mar === frs.length);
        if(mar < frs.length) kfrs.slice(0, mar).flat().forEach(f => f.classList.add('lat'));
        meretez(); prezInfo(); prezOra();
    };
    const prezKi = () => { clearInterval(prezT); prezT = null;
        const w = koz; koz = null; kfrs = [];
        try { if(w && !w.closed) w.close(); } catch(_){}
        if(!v.classList.contains('pzi-prez')) return;
        v.classList.remove('pzi-prez'); v.querySelector('[data-v="prezenter"]').classList.remove('on');
        try { if(localStorage.getItem('sf_pzi_savrejt') === '1') v.classList.add('pzi-savrejt'); } catch(_){}
        meretez(); };
    const prezValt = () => { if(v.classList.contains('pzi-prez')) prezKi(); else prezBe(); };
    // vissza = az előző diára lépve a végállapotot mutatjuk (minden elem kint, animáció nélkül)
    const rajz = vissza => {
        szinpad.innerHTML = `<div class="pzi-vaszon">${pziDiaHtml(p.diak[i], kit)}</div>`;
        const dia = szinpad.querySelector('.pzi-dia');
        frs = csoportok(dia); lepes = 0;
        meretez(); pziKepekBetolt(szinpad); sav(); kozRajz(vissza); prezInfo();
        if(typeof imDia === 'function') imDia(p, i, (szinpad.querySelector('.spc-tt, .spc-eb, h1, h2, h3') || {}).textContent || p.diak[i].cim || '');
        if(!dia) return;
        if(vissza){ dia.classList.add('kesz', 'be'); frs.flat().forEach(f => f.classList.add('lat')); lepes = frs.length; prezInfo(); }
        else { void dia.offsetWidth; requestAnimationFrame(() => { dia.classList.add('be'); pziSzamlal(dia, false); }); }
    };
    // A dia 1280×720-as vásznon készül, és az ablakhoz méreteződik – így minden kijelzőn ugyanúgy néz ki.
    const meretez = () => { const c = szinpad.querySelector('.pzi-vaszon'); if(c) c.style.setProperty('--pzi-sk', Math.min(szinpad.clientWidth / 1280, szinpad.clientHeight / 720));
        if(v.classList.contains('pzi-prez')) kovMeretez(); };
    // sáv nélküli nézet: a felső sáv elrejthető (H vagy a ⤒ gomb); a képernyő tetejére állva az egérrel előjön
    const savRejt = be => { v.classList.toggle('pzi-savrejt', be); v.classList.remove('pzi-savlat'); try { localStorage.setItem('sf_pzi_savrejt', be ? '1' : ''); } catch(_){}
        meretez(); if(be){ const t = document.createElement('div'); t.className = 'pzi-savtipp'; t.textContent = 'A sáv rejtve – vidd az egeret a képernyő tetejére, vagy nyomd meg a H-t'; v.appendChild(t); setTimeout(() => t.remove(), 2600); } };
    v.addEventListener('mousemove', e => { if(!v.classList.contains('pzi-savrejt')) return; if(e.clientY < 36) v.classList.add('pzi-savlat'); else if(e.clientY > 80) v.classList.remove('pzi-savlat'); });
    // Előre: előbb a dia kattintásra előjövő elemei, aztán a következő dia. Vissza: fordítva.
    const lep = d => {
        if(d > 0 && lepes < frs.length){ const n = lepes++; [frs[n], kfrs[n]].forEach(g => (g || []).forEach(f => { f.classList.remove('kesz'); f.classList.add('lat'); pziSzamlal(f, true); })); prezInfo(); return; }
        if(d < 0 && lepes > 0){ --lepes; [frs[lepes], kfrs[lepes]].forEach(g => (g || []).forEach(f => f.classList.remove('lat'))); prezInfo(); return; }
        if(d > 0 && i === p.diak.length - 1 && opt.vegen){ ki(); opt.vegen(); return; }
        const j = Math.max(0, Math.min(p.diak.length - 1, i + d)); if(j !== i){ i = j; rajz(d < 0); }
    };
    const ugrik = j => { i = j; rajz(false); };
    const jegyzetValt = () => { jegyz.hidden = !jegyz.hidden; sav(); };
    const ki = () => { prezKi(); removeEventListener('pagehide', prezKi); removeEventListener('keydown', bill); removeEventListener('resize', meretez); document.removeEventListener('fullscreenchange', meretez);
        // a találkozó közben a teljes képernyő a lépések között is megmarad
        if(document.fullscreenElement && !opt.lepes) document.exitFullscreen().catch(() => {});
        if(window.__pziKi === ki) window.__pziKi = null;
        mer.vege(); if(typeof imKi === 'function') imKi('p:');
        v.remove(); document.body.classList.remove('pzi-vetit'); };
    window.__pziKi = ki;
    const bill = e => {
        if(['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)){ e.preventDefault(); lep(1); }
        else if(['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)){ e.preventDefault(); lep(-1); }
        else if(e.key === 'Home') ugrik(0); else if(e.key === 'End') ugrik(p.diak.length - 1);
        else if(e.key === 'Escape') ki();
        else if(e.key === 'j' || e.key === 'J') jegyzetValt();
        else if(e.key === 'f' || e.key === 'F') teljes();
        else if((e.key === 'h' || e.key === 'H') && !v.classList.contains('pzi-prez')) savRejt(!v.classList.contains('pzi-savrejt'));
        else if(e.key === 'p' || e.key === 'P') prezValt();
    };
    const teljes = () => { if(document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if(v.requestFullscreen) v.requestFullscreen().catch(() => {}); };
    v.addEventListener('click', e => {
        const b = e.target.closest('[data-v]');
        if(b){ const k = b.dataset.v; if(k === 'elo') lep(-1); else if(k === 'kov') lep(1); else if(k === 'ki') ki(); else if(k === 'teljes') teljes(); else if(k === 'savrejt') savRejt(!v.classList.contains('pzi-savrejt')); else if(k === 'jegyzet') jegyzetValt(); else if(k === 'prezenter') prezValt(); else if(k === 'ido'){ prez0 = Date.now(); prezOra(); } else if(k === 'tovabb'){ ki(); opt.vegen(); } return; }
        if(e.target.closest('.pzi-jegyzet, .pzi-sav, .pzi-prezpan')) return;
        lep(e.clientX < innerWidth / 3 ? -1 : 1);   // bal harmad: vissza, máshol: tovább
    });
    let tx = null;
    v.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
    v.addEventListener('touchend', e => { if(tx == null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if(Math.abs(dx) > 50){ e.preventDefault(); lep(dx < 0 ? 1 : -1); } });
    addEventListener('keydown', bill); addEventListener('resize', meretez); addEventListener('pagehide', prezKi);
    document.addEventListener('fullscreenchange', meretez);
    p.diak.forEach(x => { if(x.t === 'kep') pziKepUrl(x.kepId); });   // előtöltés, hogy a lapozás ne akadjon
    try { if(localStorage.getItem('sf_pzi_savrejt') === '1') v.classList.add('pzi-savrejt'); } catch(_){}
    rajz(false); v.focus();
    if(opt.lepes){ if(!document.fullscreenElement && document.documentElement.requestFullscreen && innerWidth > 760) document.documentElement.requestFullscreen().catch(() => {}); }
    else if(v.requestFullscreen && innerWidth > 760) v.requestFullscreen().catch(() => {});
}
document.addEventListener('input', e => {
    if(!e.target.closest || !e.target.closest('#page-sablonok')) return;
    const m = e.target.closest('[data-sbmezo]');
    if(m){ sbAdat[m.dataset.sbmezo] = m.value; sbMent(); clearTimeout(window.__sbT); window.__sbT = setTimeout(renderSablonok, 250); return; }
    const k = e.target.closest('[data-sbkom]');
    if(k){ sbKom[k.dataset.sbkom] = k.value; sbKomMent(); clearTimeout(window.__sbT); window.__sbT = setTimeout(renderSablonok, 250); return; }
    const ph = e.target.closest('[data-sbph]');
    if(ph){ sbKitolt[ph.dataset.sbph] = ph.value; store.save('sf_sb_kitolt', sbKitolt);
        // csak az előnézet frissül, a mezőből nem ugrik ki a kurzor
        const d = PRV.sablonok, akt = d && d.lista.find(x => x.id === (document.querySelector('#page-sablonok [data-sbmszoveg]') || {}).dataset?.sbmszoveg);
        const elo = document.querySelector('#page-sablonok [data-sbelo]'); if(akt && elo) elo.innerHTML = sbElonezetBlokk(akt); }
});
document.addEventListener('change', e => {
    if(!e.target.matches) return;
    if(e.target.matches('#page-sablonok [data-sbemoji]')){ sbAdat.emoji = e.target.checked; sbMent(); renderSablonok(); }
});
document.addEventListener('click', async e => {
    if(!e.target.closest('#page-sablonok')) return;
    const fo = e.target.closest('[data-sbfo]'); if(fo){ sbFo = fo.dataset.sbfo; store.save('sf_sb_fo2', sbFo); renderSablonok(); return; }
    const sk = e.target.closest('[data-sbskool]'); if(sk){ sbSkool = sk.dataset.sbskool; store.save('sf_sb_skool', sbSkool); renderSablonok(); return; }
    const t = e.target.closest('[data-sbtermek]');
    if(t){ sbAdat.termek = t.dataset.sbtermek; sbAdat.leiras = null; sbAdat.zaro = null; sbMent(); renderSablonok(); return; }
    const mk = e.target.closest('[data-sbmikor]'); if(mk){ sbAdat.mikor = mk.dataset.sbmikor; sbMent(); renderSablonok(); return; }
    const mc = e.target.closest('[data-sbmasolcim]'); if(mc){ sbJelzes(mc, await sbMasol(sbCim())); return; }
    const ms = e.target.closest('[data-sbmasol]'); if(ms){ sbJelzes(ms, await sbMasol(sbValtozatok()[+ms.dataset.sbmasol][1])); return; }
    // komment
    const km = e.target.closest('[data-sbkommasol]'); if(km){ sbJelzes(km, await sbMasol(sbKomKesz(SF_KOMMENT_SABLONOK[+km.dataset.sbkommasol], sbKom.nev))); return; }
    const kr = e.target.closest('[data-sbkomveletlen]');
    if(kr){ // névvel csak akkor, ha van név; ugyanazt kétszer egymás után nem adja
        const l = SF_KOMMENT_SABLONOK.map((t, i) => i).filter(i => sbKom.nev.trim() || !SF_KOMMENT_SABLONOK[i].includes('[NÉV]')).filter(i => i !== window.__sbKomUtolso);
        const i = l[Math.floor(Math.random() * l.length)]; window.__sbKomUtolso = i;
        sbJelzes(kr, await sbMasol(sbKomKesz(SF_KOMMENT_SABLONOK[i], sbKom.nev)));
        document.querySelectorAll('#page-sablonok .sb-kom').forEach(k => k.classList.toggle('kiv', k.querySelector('[data-sbkommasol]').dataset.sbkommasol === String(i)));
        return; }
    // mentett sablonok
    const d = PRV.sablonok; if(!d) return;
    const of = id => d.lista.find(x => x.id === id) || sbKozos.find(x => x.id === id);
    const vl = e.target.closest('[data-sbvalaszt]'); if(vl){ sbValaszt[sbFo] = vl.dataset.sbvalaszt; store.save('sf_sb_valaszt', sbValaszt); sbMobReszlet = true; renderSablonok(); window.scrollTo({ top: 0 }); return; }
    if(e.target.closest('[data-sbvissza]')){ sbMobReszlet = false; renderSablonok(); window.scrollTo({ top: 0 }); return; }
    const uj = e.target.closest('[data-sbuj]'); if(uj){ sbSzerkModal(d, { tip: uj.dataset.sbuj }); return; }
    const sz = e.target.closest('[data-sbszerk]'); if(sz){ const x = of(sz.dataset.sbszerk); if(x && !x.kozos) sbSzerkModal(d, x); return; }
    const mo = e.target.closest('[data-sbmasolat]');
    if(mo){ const x = of(mo.dataset.sbmasolat); if(!x) return; const y = { ...x, id: 's' + Date.now().toString(36), n: x.kozos ? x.n : x.n + ' (másolat)' }; delete y.kozos; delete y.gazda;
        d.lista = [...d.lista, y]; sbValaszt[sbFo] = y.id; store.save('sf_sb_valaszt', sbValaszt); prvMent('sablonok'); renderSablonok(); return; }
    const tr = e.target.closest('[data-sbtorol]');
    if(tr){ const x = of(tr.dataset.sbtorol); if(!x || x.kozos || !confirm(`Törlöd a(z) „${x.n}” sablont?`)) return; d.lista = d.lista.filter(z => z !== x); prvMent('sablonok'); renderSablonok(); return; }
    if(e.target.closest('[data-sbphtor]')){ const akt = of((document.querySelector('#page-sablonok [data-sbmszoveg]') || {}).dataset?.sbmszoveg);
        if(akt) sbHelyek((akt.targy || '') + '\n' + akt.sz).forEach(k => delete sbKitolt[k]); store.save('sf_sb_kitolt', sbKitolt); renderSablonok(); return; }
    const mt = e.target.closest('[data-sbmtargy]'); if(mt){ const x = of(mt.dataset.sbmtargy); if(x) sbJelzes(mt, await sbMasol(sbKitoltott(x.targy || ''))); return; }
    const msz = e.target.closest('[data-sbmszoveg]'); if(msz){ const x = of(msz.dataset.sbmszoveg); if(x) sbJelzes(msz, await sbMasol(sbKitoltott(x.sz))); return; }
});

// Beállítások → Vezetői → „Cégbemutató – számok”: mindenki látja, csak az admin módosítja
window.sfCegBeallit = async host => {
    host.innerHTML = '<div class="card bl-k">' + (window.sfVaz ? window.sfVaz(2) : '') + '</div>';
    await cegSzBetolt(true);
    const adm = window.sfVanAdmin && window.sfVanAdmin();
    host.innerHTML = `<section class="card bl-k ceg-bl"><h3>Cégbemutató – számok és évszámok</h3>
        <p class="bl-megj">A „Cégbemutató 2024” és a „Felvételi 2026” diáin ezek az értékek jelennek meg, mindenkinél. A tapasztalat éveit (most: <b>${esc(cegSz('evTap'))} év</b>) az alapítás évéből magától számolja. Üresen hagyva az alapérték marad.${adm ? '' : ' <b>Módosítani csak az admin tud.</b>'}</p>
        <div class="ceg-bl-racs">${CEG_SZ_MEZOK.map(([k, n, alap]) => `<label><span>${esc(n)}</span><input data-cegsz="${k}" value="${esc(cegSzBeall[k] || '')}" placeholder="${esc(alap)}"${adm ? '' : ' disabled'}></label>`).join('')}</div>
        ${adm ? '<div class="bl-ej-g"><button type="button" class="btn primary" data-cegszment>Mentés</button><span class="bl-ej-uzi" id="cegSzUzi" role="status"></span></div>' : ''}
        <p class="bl-megj" style="margin-top:12px">Az idővonalas dia (az OVB története) kép – annak évszámait a képpel együtt lehet cserélni.</p></section>`;
};
document.addEventListener('click', async e => {
    const g = e.target.closest('[data-cegszment]'); if(!g) return;
    const ertek = {}; document.querySelectorAll('[data-cegsz]').forEach(i => { const v = i.value.trim(); if(v) ertek[i.dataset.cegsz] = v; });
    const u = document.getElementById('cegSzUzi'); g.disabled = true;
    try { if(typeof window.sfSaveConfigDoc !== 'function') throw new Error('Nincs kapcsolat.');
        await window.sfSaveConfigDoc('ceg_szamok', { ertek, frissitve: new Date().toISOString() });
        cegSzBeall = ertek; store.save('sf_ceg_szamok', ertek); if(u) u.textContent = 'Mentve ✓ – a diákon már az új értékek látszanak.'; }
    catch(err){ if(u) u.textContent = 'Nem sikerült menteni: ' + (err.message || err); }
    finally { g.disabled = false; }
});
