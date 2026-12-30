// Messenger-kör: a hálózat nélküli logika (időszak, szabad szerviz-időpontok, kiosztás, üzenetszövegek).
// A Quick (gyors.html) tölti be; külön fájl, hogy önmagában tesztelhető legyen. Helyi (budapesti) idővel számol.

const p2 = n => String(n).padStart(2, '0');
export const napStr = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const napDate = s => new Date(s + 'T12:00:00');
const HONAP = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];
const NAPNEV = ['vasárnap', 'hétfő', 'kedd', 'szerda', 'csütörtök', 'péntek', 'szombat'];

// magyar munkaszüneti napok (fix dátumok + húsvét / pünkösd szerint mozgók)
function husvet(y){ const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const ho = Math.floor((h + l - 7 * m + 114) / 31), nap = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, ho - 1, nap, 12); }
export function mkUnnep(nap){
    const fix = ['01-01', '03-15', '05-01', '08-20', '10-23', '11-01', '12-24', '12-25', '12-26'];
    if(fix.includes(nap.slice(5))) return true;
    const y = +nap.slice(0, 4), h = husvet(y), elt = n => { const x = new Date(h); x.setDate(h.getDate() + n); return napStr(x); };
    return [elt(-2), elt(1), elt(50)].includes(nap);   // nagypéntek, húsvéthétfő, pünkösdhétfő
}
// munkaidő: hétköznap 9–21, szombat 9–16 (az utolsó 1 órás szerviz 20:00-kor, illetve 15:00-kor kezdődhet)
export const MK_ALAP = { het: [9, 21], szo: [9, 16], max: 4, puffer: 15, perc: 60 };

// melyik napokra ajánlunk: péntek–vasárnap → a következő hét H–Szo; hétfő → ez a hét K–Szo;
// kedd–csütörtök → a hét hátralévő része (holnaptól szombatig), ha legalább 2 nap marad, különben a következő hét. Vasárnap soha.
export function mkIdoszak(ma = new Date()){
    const d = new Date(ma.getFullYear(), ma.getMonth(), ma.getDate(), 12), dow = d.getDay();
    const napok = [];
    const kovHetfo = () => { const x = new Date(d); x.setDate(d.getDate() + ((8 - dow) % 7 || 7)); return x; };
    let kezd, kovHet;
    if(dow === 5 || dow === 6 || dow === 0){ kezd = kovHetfo(); kovHet = true; }
    else { kezd = new Date(d); kezd.setDate(d.getDate() + 1); kovHet = false;
        const marad = 6 - kezd.getDay() + 1; if(marad < 2){ kezd = kovHetfo(); kovHet = true; } }
    for(let x = new Date(kezd); x.getDay() !== 0; x.setDate(x.getDate() + 1)) if(!mkUnnep(napStr(x))) napok.push(napStr(x));
    if(!napok.length){ const x = new Date(kezd); x.setDate(x.getDate() + 7 - ((x.getDay() + 6) % 7)); return mkIdoszak(new Date(x.getTime() - 3 * 864e5)); }
    return { napok, tol: napok[0], ig: napok[napok.length - 1], kovHet };
}

// szabad 1 órás szerviz-kezdések napokra bontva. esem: [{ k: ms, v: ms, c, egesz }]
// – az egész napos „szabadság / ünnep / beteg” esemény az egész napot kiveszi
// – a napi max. a már meglévő szervizeket (cím: „(SZ)”, „szerviz”, „❔ javasolt”) is beleszámolja
export function mkSzabad(napok, esem, o = {}){
    const c = { ...MK_ALAP, ...o }, most = o.most || Date.now();
    const szervizE = t => /\(SZ\)|szerviz|❔ javasolt/i.test(t || '');
    const ki = {};
    for(const nap of napok){
        const dt = napDate(nap), [h0, h1] = dt.getDay() === 6 ? c.szo : c.het;
        const t0 = new Date(dt); t0.setHours(0, 0, 0, 0); const t1 = new Date(t0); t1.setDate(t1.getDate() + 1);
        const aznap = esem.filter(e => e.v > +t0 && e.k < +t1);
        if(aznap.some(e => e.egesz && /szabads|szabi|ünnep|unnep|beteg|szünet|szunet|nyaral/i.test(e.c || ''))){ ki[nap] = { db: 0, max: 0, sl: [] }; continue; }
        const fog = aznap.filter(e => !e.egesz);
        const db = fog.filter(e => szervizE(e.c)).length;
        const sl = [];
        for(let h = h0; h + c.perc / 60 <= h1; h++){
            const k = new Date(dt); k.setHours(h, 0, 0, 0); const v = +k + c.perc * 6e4;
            if(+k < most + 2 * 36e5) continue;
            if(fog.some(e => e.k < v + c.puffer * 6e4 && e.v > +k - c.puffer * 6e4)) continue;
            sl.push({ nap, k: +k, v, de: h < 12 });
        }
        // javasolni a még szabad helyek kétszeresét lehet (kb. minden második javaslatból lesz találkozó)
        ki[nap] = { db, max: Math.max(0, c.max - db) * 2, sl };
    }
    return ki;
}

// ügyfelenként `db` időpont: lehetőleg egy délelőtti és egy délutáni, különböző napon; egy időpontot csak egy ügyfél kap,
// és egy napra legfeljebb annyi jut, amennyi a napi max.-ból még szabad. Vissza: { [ügyfélId]: [slot, …] }
export function mkKioszt(ugyfelek, szabad, db = 2){
    const napok = Object.keys(szabad).sort(), hasznalt = new Set(), napDb = {};
    napok.forEach(n => { napDb[n] = 0; });
    const elerheto = s => !hasznalt.has(s.k) && napDb[s.nap] < szabad[s.nap].max;
    const ki = {};
    ugyfelek.forEach((u, i) => {
        const v = [];
        // napok sorrendje: a legkevésbé terhelt elöl, az ügyfelek közt elforgatva (ne mindenki hétfőt kapjon)
        const rend = napok.slice(i % Math.max(1, napok.length)).concat(napok.slice(0, i % Math.max(1, napok.length)))
            .sort((a, b) => napDb[a] - napDb[b]);
        const valaszt = (szuro) => { for(const n of rend){ if(v.some(x => x.nap === n)) continue; const s = szabad[n].sl.find(x => szuro(x) && elerheto(x)); if(s) return s; } return null; };
        const elsoDe = i % 2 === 0;
        for(let j = 0; j < db; j++){
            const akarDe = j % 2 === 0 ? elsoDe : !elsoDe;
            const s = valaszt(x => x.de === akarDe) || valaszt(() => true);
            if(!s) break;
            v.push(s); hasznalt.add(s.k); napDb[s.nap]++;
        }
        ki[u.id] = v.sort((a, b) => a.k - b.k);
    });
    return ki;
}

export const mkIdoSzov = k => { const d = new Date(k); return `${NAPNEV[d.getDay()]} (${HONAP[d.getMonth()]} ${d.getDate()}.) ${d.getHours()}:${p2(d.getMinutes())}`; };
export const mkRovid = k => { const d = new Date(k); return `${NAPNEV[d.getDay()]} ${d.getHours()}:${p2(d.getMinutes())}`; };
// a magyar név: „Kovács Anna Mária” → „Anna” (a vezetéknév az első)
export const mkKereszt = nev => { const r = String(nev || '').trim().split(/\s+/).filter(x => !/^(dr\.?|ifj\.?|id\.?)$/i.test(x)); return r.length > 1 ? r[1] : (r[0] || ''); };

// az első üzenet – a saját mintád alapján, apró változatossággal (i: az ügyfél sorszáma)
const HOGY = ['Hogy vagytok?', 'Hogy vagy?', 'Hogy vagytok? Remélem, minden rendben.', 'Hogy telnek a napjaid?'];
const NALAM = ['Nálam most ezek az időpontok még jók:', 'Nálam ezek az időpontok lennének még szabadok:', 'Nálam most ezek az időpontok még jók:'];
const VEGE = ['Ha egyik sem jó, akkor keresünk másikat.', 'Ha egyik sem jó, szólj, és keresünk másikat.', 'Ha egyik sem jó, akkor keresünk másikat.'];
export function mkUzenet(nev, idok, { kovHet = true, i = 0 } = {}){
    const het = kovHet ? 'jövő héten' : 'ezen a héten';
    return [`Szia ${mkKereszt(nev)} ☺️`, `${HOGY[i % HOGY.length]} Aktuális lett a szerviztalálkozónk, ${het} mikor lenne alkalmas neked?`,
        NALAM[i % NALAM.length], ...idok.map(s => `– ${mkIdoSzov(s.k)}`), '', VEGE[i % VEGE.length]].join('\n');
}
// új időpontok, ha egyik sem volt jó
export function mkUjUzenet(idok){
    if(!idok.length) return 'Most sajnos nem találok szabad időpontot, de hamarosan jelentkezem egy újjal! ☺️';
    return ['Rendben, semmi gond! ☺️ Akkor ezek lennének még:', ...idok.map(s => `– ${mkIdoSzov(s.k)}`), '', 'Melyik lenne jó?'].join('\n');
}
const NAPON = ['vasárnap', 'hétfőn', 'kedden', 'szerdán', 'csütörtökön', 'pénteken', 'szombaton'];
export const mkVisszaig = s => { const d = new Date(s.k); return `Szuper, akkor ${NAPON[d.getDay()]} (${HONAP[d.getMonth()]} ${d.getDate()}.) ${d.getHours()}:${p2(d.getMinutes())}-kor találkozunk! ☺️`; };
