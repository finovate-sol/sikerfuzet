// Napi autopilóta-terv: a tiszta (hálózat nélküli) logika – feladatválasztás, időtartam-becslés, szabad sávok, a kártya szövege.
// Az index.js hívja (reggel 7:30 terv, délután 15:00 csúszás-ellenőrzés); külön fájlban, hogy önmagában tesztelhető legyen.
'use strict';

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const p2 = n => String(n).padStart(2, '0');

// Budapest és UTC közti eltolás (ms) egy adott időpontban – nyári/téli időszámítással együtt
function bpOff(ts){
    const s = new Date(ts).toLocaleString('sv-SE', { timeZone: 'Europe/Budapest' });
    return Date.parse(s.replace(' ', 'T') + 'Z') - Math.floor(ts / 1000) * 1000;
}
// helyi „nap + óra:perc” → UTC ms
function bpTs(nap, hhmm){
    const [h, m] = String(hhmm).split(':').map(Number);
    const kozel = Date.parse(`${nap}T${p2(h)}:${p2(m || 0)}:00Z`);
    return kozel - bpOff(kozel);
}
const bpHhmm = ts => { const d = new Date(ts + bpOff(ts)); return `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`; };
const napKul = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);

// mennyi idő kell egy feladathoz (perc) – egyszerű kulcsszavas becslés
function becsles(c){
    const t = norm(c);
    if(/\b(hiv|hivd|telefon|csorgess|sms|uzen)/.test(t)) return 15;
    if(/\b(level|email|e-mail|valasz|irj|kuld|utal|fizet|befizet)/.test(t)) return 20;
    if(/\b(ajanlat|szerzodes|elemzes|terv|prezentacio|osszeall|kidolgoz|felkeszul)/.test(t)) return 60;
    return 30;
}
const FONTOS = /\b(surgos|fontos|hatarido|ugyfel|ajanlat|szerzodes|utal|fizet|ado|nav|bank|alair)/;

// a nap 3 legfontosabb feladata: lejárt > ma esedékes > fontos kulcsszó; határidő nélküliek csak hiánypótlásnak
// feladatok: [{ l, id, c, due: 'YYYY-MM-DD'|'' , upd }]; kizar: az MI-re váró feladatok azonosítói
function valaszt(feladatok, ma, kizar, db = 3){
    const k = new Set(kizar || []);
    const pont = f => {
        let p = 0, kes = 0;
        if(f.due){ kes = napKul(f.due, ma); if(kes > 0) p += 50 + Math.min(kes, 10) * 2; else if(kes === 0) p += 40; else return -1; }
        else p += 5;
        if(FONTOS.test(norm(f.c))) p += 12;
        return p;
    };
    return feladatok.filter(f => f && f.id && f.c && !k.has(f.id))
        .map(f => ({ ...f, p: pont(f), kes: f.due ? napKul(f.due, ma) : 0 }))
        .filter(f => f.p >= 0)
        .sort((a, b) => b.p - a.p || String(a.due || '9').localeCompare(String(b.due || '9')) || String(b.upd || '').localeCompare(String(a.upd || '')))
        .slice(0, db);
}

// szabad sávok a munkaidőben (események után 10 perc puffer), és a feladatok elhelyezése az első elférő helyre
// esemenyek: [{ k: ms, v: ms }] (csak az időponthoz kötöttek); vissza: [{ ...f, k, v }]
function blokkol(fel, esemenyek, nap, { tol = '08:30', ig = '18:00', most = 0, puffer = 10 } = {}){
    const kezd = Math.max(bpTs(nap, tol), most ? Math.ceil(most / 9e5) * 9e5 : 0), veg = bpTs(nap, ig);
    const fog = esemenyek.filter(e => e.v > kezd && e.k < veg).map(e => [e.k - 5 * 6e4, e.v + puffer * 6e4]).sort((a, b) => a[0] - b[0]);
    let res = []; let t = kezd;
    for(const [a, b] of fog){ if(a > t) res.push([t, a]); t = Math.max(t, b); }
    if(t < veg) res.push([t, veg]);
    const ki = [];
    for(const f of fel){
        const kell = f.perc * 6e4;
        let i = res.findIndex(([a, b]) => b - a >= kell);
        let hossz = kell;
        if(i < 0){ i = res.findIndex(([a, b]) => b - a >= 15 * 6e4); if(i < 0){ ki.push({ ...f, k: 0, v: 0 }); continue; } hossz = res[i][1] - res[i][0]; }
        const [a, b] = res[i]; ki.push({ ...f, k: a, v: a + hossz });
        const uj = a + hossz + 5 * 6e4; res[i] = [uj, b]; if(b - uj < 15 * 6e4) res.splice(i, 1);
    }
    const szabad = res.reduce((s, [a, b]) => s + (b - a), 0) / 6e4;
    return { blokk: ki, szabad: Math.round(szabad) };
}

const orak = p => p < 60 ? `${p} perc` : `${Math.floor(p / 60)} óra${p % 60 ? ' ' + p % 60 + ' perc' : ''}`;
// a reggeli kártya szövege (a Quick **félkövér** és „- ” felsorolás formázását használja)
function tervSzoveg({ esem, blokk, miDb, szabad, beosztott = [], tobbi = [], kimaradt = 0 }){
    const s = [];
    // a napirend: az időpontok és a már beosztott feladatok (ugyanaz, amit a Quick napirendje mutat), időrendben
    const nap = [...esem.filter(e => !e.egesz).map(e => ({ ...e })), ...beosztott.map(b => ({ ...b, fel: 1 }))].sort((a, b) => a.k - b.k);
    const egesz = esem.filter(e => e.egesz);
    if(nap.length || egesz.length){ s.push('**Napirend**');
        egesz.slice(0, 3).forEach(e => s.push(`- egész nap · ${e.c}`));
        nap.slice(0, 10).forEach(e => s.push(`- ${bpHhmm(e.k)}–${bpHhmm(e.v)} · ${e.fel ? '☐ ' : ''}${e.c}`)); }
    else s.push('Ma nincs időpontod és beosztott feladatod.');
    if(blokk.length){
        s.push('**A 3 legfontosabb**');
        blokk.slice().sort((a, b) => (a.k || 9e15) - (b.k || 9e15)).forEach(b => s.push(`- ${b.k ? bpHhmm(b.k) + '–' + bpHhmm(b.v) : 'nincs szabad hely'} · ${b.c}${b.mar ? ' (már be volt osztva)' : b.kes > 0 ? ` (${b.kes} napja lejárt, beosztottam)` : b.k ? ' (beosztottam)' : ''}`));
    } else s.push('Nincs esedékes feladatod – szabad a nap. 🎉');
    if(tobbi.length){ s.push('**A többi mai feladatot is beosztottam**');
        tobbi.slice().sort((a, b) => a.k - b.k).forEach(b => s.push(`- ${bpHhmm(b.k)}–${bpHhmm(b.v)} · ${b.c}${b.kes > 0 ? ` (${b.kes} napja lejárt)` : ''}`)); }
    if(kimaradt > 0) s.push(`${kimaradt} feladat nem fért be a mai napba – azokat a Nap zárásánál tudod holnapra tenni.`);
    if(miDb) s.push(`🤖 ${miDb} feladat az MI-nél van, azokkal nem kell foglalkoznod.`);
    if(szabad >= 30) s.push(`Ezen felül kb. ${orak(szabad)} szabad időd marad.`);
    return s.join('\n');
}

module.exports = { bpOff, bpTs, bpHhmm, napKul, becsles, valaszt, blokkol, tervSzoveg, orak };
