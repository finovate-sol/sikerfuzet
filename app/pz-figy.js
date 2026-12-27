// Pénzügyi figyelmeztetések – közös számítás a Sikerfüzet Pénzügyek oldalához és a Quick (gyors.html) kezdőlapjához.
// Tiszta függvény: a bemenet a hónapok tételei, a kategória-katalógus és a törzsadatok; nem tölt be és nem ment semmit.
//   pzFigyCalc({ tranz: { 'ÉÉÉÉ-HH': [tétel…] }, kat: { kiadas:[{ n, k }] }, torzs: { elofiz, hitel, figyNem }, ma: 'ÉÉÉÉ-HH-NN' })
//   → [{ kulcs, tip: 'keret'|'dragult'|'elmaradt'|'dupla', szint: 'piros'|'sarga', cim, al, kat?, ids? }]
// A kulcs alapján a figyelmeztetés elrejthető (torzs.figyNem), és a következő hónapban magától újra számolódik.
(function(){
    const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-');
    const ft = n => Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
    const hoLep = (ho, d) => { const [y, m] = ho.split('-').map(Number), x = new Date(y, m - 1 + d, 1); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`; };
    const ki = t => t && (t.t === 'ki' || !t.t) && !t.kh;
    const nevKulcs = m => norm(String(m || '').replace(/^(?:to|from)\s+/i, '')).replace(/\d+/g, ' ').replace(/[^a-z]+/g, ' ').trim().split(' ').slice(0, 2).join(' ');

    function pzFigyCalc(be){
        const ma = be.ma, ho = ma.slice(0, 7), nap = +ma.slice(8, 10), tranz = be.tranz || {}, torzs = be.torzs || {}, kat = be.kat || {};
        const nem = new Set(torzs.figyNem || []), l = [], lista = tranz[ho] || [];
        const hossz = new Date(+ho.slice(0, 4), +ho.slice(5, 7), 0).getDate();
        // 1. keret: a kategória a keret 80%-ánál vagy afölött jár
        const kolt = {}; for(const t of lista) if(ki(t)) kolt[t.k || 'Egyéb'] = (kolt[t.k || 'Egyéb'] || 0) + (t.o || 0);
        for(const k of kat.kiadas || []){ if(!(k.k > 0)) continue; const v = kolt[k.n] || 0, p = v / k.k; if(p < 0.8) continue;
            l.push({ kulcs: `keret|${ho}|${k.n}|${p >= 1 ? 'tul' : '80'}`, tip: 'keret', szint: p >= 1 ? 'piros' : 'sarga', kat: k.n,
                cim: p >= 1 ? `${k.n}: túllépted a keretet` : `${k.n}: a keret ${Math.round(p * 100)}%-a elment`,
                al: `${ft(v)} / ${ft(k.k)} Ft${p >= 1 ? ` · +${ft(v - k.k)} Ft` : ` · még ${ft(k.k - v)} Ft, ${hossz - nap} nap van hátra`}` }); }
        // 2. drágult előfizetés: a legutóbbi kötött tétel legalább 3%-kal (és 100 Ft-tal) drágább az előzőnél
        const hok = [0, 1, 2, 3].map(i => hoLep(ho, -i));
        for(const x of torzs.elofiz || []){ const s = slug(x.n);
            const tt = hok.flatMap(h => (tranz[h] || []).filter(t => ki(t) && (t.elo === s || String(t.id || '').startsWith(`fix_elofiz_${s}_`)))).sort((a, b) => String(b.d).localeCompare(String(a.d)));
            if(tt.length < 2) continue; const [u, e] = tt, d = (u.o || 0) - (e.o || 0);
            if(String(u.d).slice(0, 7) < hoLep(ho, -1) || d < 100 || d / (e.o || 1) < 0.03) continue;
            l.push({ kulcs: `dragult|${s}|${u.o}`, tip: 'dragult', szint: 'sarga', cim: `${x.n} drágult`, al: `${ft(e.o)} → ${ft(u.o)} Ft (+${Math.round(d / (e.o || 1) * 100)}%)`, ids: [u.id] }); }
        // 3. elmaradt fix kifizetés: a napja már 2 napja elmúlt, és a hónapban nincs hozzá tétel
        const fixek = [...(torzs.elofiz || []).filter(x => x.gyak !== 'ev' || (x.evho || 1) === +ho.slice(5, 7)).map(x => ({ n: x.n, o: x.o, nap: x.nap || 1, tip: 'elofiz', k: x.k })),
            ...(torzs.hitel || []).filter(x => x.torleszto).map(x => ({ n: x.n, o: x.torleszto, nap: x.nap || 1, tip: 'hitel', k: 'Hitel' }))];
        for(const x of fixek){ if(x.nap + 2 > nap) continue; const s = slug(x.n);
            const van = lista.some(t => t.id === `fix_${x.tip}_${s}_${ho}` || (t.elo && t.elo === s) || (ki(t) && (slug(t.m).includes(s.replace(/^-+|-+$/g, '')) || (!!x.k && t.k === x.k && t.o === x.o))));
            if(van) continue;
            l.push({ kulcs: `elmaradt|${ho}|${s}`, tip: 'elmaradt', szint: 'sarga', cim: `${x.n}: még nincs rögzítve`, al: `a hónap ${x.nap}. napján esedékes · ${ft(x.o)} Ft` }); }
        // 4. duplán szereplő tétel: ugyanaz a hely és összeg, legfeljebb 1 nap eltéréssel
        const ny = lista.filter(t => t && t.t !== 'atu' && (t.o || 0) > 0 && t.m).map(t => ({ t, k: nevKulcs(t.m), n: Date.parse(t.d + 'T12:00:00') }));
        const latott = new Set();
        for(let i = 0; i < ny.length; i++) for(let j = i + 1; j < ny.length; j++){ const a = ny[i], b = ny[j];
            if(a.t.o !== b.t.o || a.t.t !== b.t.t || !a.k || a.k !== b.k || Math.abs(a.n - b.n) > 864e5) continue;
            const kulcs = `dupla|${[a.t.id, b.t.id].sort().join('|')}`; if(latott.has(kulcs)) continue; latott.add(kulcs);
            l.push({ kulcs, tip: 'dupla', szint: 'sarga', cim: `Lehet, hogy duplán szerepel: ${String(a.t.m).slice(0, 40)}`, al: `${ft(a.t.o)} Ft · ${a.t.d.slice(5).replace('-', '.')}. és ${b.t.d.slice(5).replace('-', '.')}.`, ids: [a.t.id, b.t.id] }); }
        const sorrend = { piros: 0, sarga: 1 };
        return l.filter(x => !nem.has(x.kulcs)).sort((a, b) => sorrend[a.szint] - sorrend[b.szint]);
    }
    window.pzFigyCalc = pzFigyCalc;
})();
