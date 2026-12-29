// ===================== ÉVES VISSZATEKINTÉS („Az éved: 2026”) =====================
// Teljes képernyős, lapozható történet a magán modulokhoz (Napló, Szokások, Pénzügyek, Edzés, Olvasás).
// Telefonon az egész képernyő, gépen középre igazított álló kártya nyilakkal.
// Koppintás jobbra / balra: következő / előző · nyomva tartás: szünet · ← → Esc a billentyűzeten · húzás oldalra.
(function(){
const ET_HO = ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'];
const ET_HO_R = ['JAN.', 'FEBR.', 'MÁRC.', 'ÁPR.', 'MÁJ.', 'JÚN.', 'JÚL.', 'AUG.', 'SZEPT.', 'OKT.', 'NOV.', 'DEC.'];
const ET_HO_K = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];
// Daylio-szerű hangulatszínek (szörnyű → király)
const ET_HSZ = ['#3a4a48', '#e0626e', '#ee8282', '#5f8fbf', '#7bbdb6', '#6dd3cc'];
const ET_LAP_MP = 9000;
const etE = s => (typeof esc === 'function' ? esc(s) : String(s == null ? '' : s));
const etFt = n => Math.round(n || 0).toLocaleString('hu-HU').replace(/[\u00a0\u202f]/g, ' ');
const etRov = n => Math.abs(n) >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.', ',')} M` : Math.abs(n) >= 1e4 ? `${Math.round(n / 1000)} e` : etFt(n);
const etSzam = n => Math.round(n || 0).toLocaleString('hu-HU').replace(/[\u00a0\u202f]/g, ' ');
const etMa = () => (typeof ezMa === 'function' ? ezMa() : new Date().toISOString().slice(0, 10));
const etPl = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const etNapSzo = s => `${ET_HO[+s.slice(5, 7) - 1]} ${+s.slice(8, 10)}.`;
const etPct = (a, b) => b ? Math.round(a / b * 100) : 0;

// Daylio-szerű arc-csempe (h = 1…5)
function etArc(h, px){
    const szem = h === 5 ? '<path d="M6.5 9.5c.9-1.2 2.6-1.2 3.5 0M14 9.5c.9-1.2 2.6-1.2 3.5 0"/>' : h === 1 ? '<path d="M6.5 10c.9-1.2 2.6-1.2 3.5 0M14 10c.9-1.2 2.6-1.2 3.5 0"/>' : h === 2 ? '<circle cx="8.5" cy="10" r="1.2" class="t"/><circle cx="15.5" cy="10" r="1.2" class="t"/><path d="M6.8 7.6l2.6.8M17.2 7.6l-2.6.8"/>' : '<circle cx="8.5" cy="9.5" r="1.3" class="t"/><circle cx="15.5" cy="9.5" r="1.3" class="t"/>';
    const szaj = { 5: '<path d="M6 13.5c3 3.6 9 3.6 12 0"/>', 4: '<path d="M8.5 14h7a3.5 3.5 0 0 1-7 0z" class="t"/>', 3: '<path d="M7.5 15h9"/>', 2: '<path d="M9 16.5c1.6-1.8 4.4-1.8 6 0"/>', 1: '<path d="M8 17.5a4 3.5 0 0 1 8 0z" class="t"/>' }[h] || '';
    return `<span class="et-arc" style="--c:${ET_HSZ[h]};width:${px}px;height:${px}px"><svg viewBox="0 0 24 24" aria-hidden="true">${szem}${szaj}</svg></span>`;
}
const etGyuru = (pct, szin, meret, vast, belso) => { const r = (meret - vast) / 2, k = 2 * Math.PI * r;
    return `<svg class="et-gy" viewBox="0 0 ${meret} ${meret}" width="${meret}" height="${meret}"><circle cx="${meret / 2}" cy="${meret / 2}" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".15" stroke-width="${vast}"/>
        <circle cx="${meret / 2}" cy="${meret / 2}" r="${r}" fill="none" stroke="${szin}" stroke-width="${vast}" stroke-linecap="round" stroke-dasharray="${(k * Math.min(100, pct) / 100).toFixed(1)} ${k.toFixed(1)}" transform="rotate(-90 ${meret / 2} ${meret / 2})"/>${belso || ''}</svg>`; };
const etOszlop = (ertekek, szin, cimkek) => { const mx = Math.max(1, ...ertekek);
    return `<div class="et-osz">${ertekek.map((v, i) => `<span><i style="height:${Math.max(v ? 4 : 0, v / mx * 100)}%;background:${szin}"></i><em>${cimkek ? cimkek[i] : ET_HO_R[i].slice(0, 1)}</em></span>`).join('')}</div>`; };

// ---------------- a lejátszó ----------------
let ET = null;
function etStilus(){
    if(document.getElementById('etStilus')) return;
    const st = document.createElement('style'); st.id = 'etStilus';
    st.textContent = `
.et-ov{position:fixed;inset:0;z-index:9000;background:rgba(10,16,20,.72);display:flex;align-items:center;justify-content:center;animation:etBe .25s ease}
@keyframes etBe{from{opacity:0}to{opacity:1}}
.et-k{position:relative;width:min(440px,100vw);height:min(880px,100dvh);border-radius:30px;overflow:hidden;display:flex;flex-direction:column;color:#1f2a2e;box-shadow:0 30px 80px rgba(0,0,0,.35);user-select:none;-webkit-user-select:none;touch-action:pan-y}
@media (max-width:600px){.et-k{width:100vw;height:100dvh;border-radius:0}}
.et-k.t-krem{background:radial-gradient(circle at 50% 35%,#fffaf3,#f7ece0)}.et-k.t-zold{background:radial-gradient(circle at 50% 30%,#f3faf6,#d9ebe2)}
.et-k.t-lila{background:radial-gradient(circle at 50% 30%,#f7f5fd,#e3dcf5)}.et-k.t-barack{background:radial-gradient(circle at 50% 30%,#fff6f0,#fbdccb)}
.et-k.t-kek{background:radial-gradient(circle at 50% 30%,#f3f8fd,#d8e6f5)}.et-k.t-feher{background:linear-gradient(#fbfcfc,#eef2f2)}
.et-k.t-sotet{background:radial-gradient(circle at 50% 25%,#2d4440,#141c1c);color:#f1f5f4}
.et-pr{display:flex;gap:4px;padding:calc(14px + env(safe-area-inset-top)) 16px 0}.et-pr i{flex:1;height:3px;border-radius:9px;background:currentColor;opacity:.18;overflow:hidden;position:relative}
.et-pr i.kesz{opacity:.85}.et-pr i b{position:absolute;inset:0;width:0;background:currentColor;border-radius:9px}.et-pr i.akt{opacity:.25}.et-pr i.akt b{opacity:1}
.et-fej{display:flex;align-items:center;gap:9px;padding:12px 16px 0;font-size:15px;font-weight:600;position:relative;z-index:3}.et-fej .ik{width:28px;height:28px;border-radius:9px;background:#6dd3cc;display:grid;place-items:center;font-size:15px}
.et-fej em{font-style:normal;opacity:.55;font-weight:500}.et-fej button{margin-left:auto;border:0;background:none;color:inherit;font-size:26px;line-height:1;padding:4px 6px;cursor:pointer;opacity:.7}
.et-tart{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;align-items:center;text-align:center;padding:4px 26px 0}
.et-lap{width:100%;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;animation:etLap .45s ease}
@keyframes etLap{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.et-kicsi{font-size:12px;letter-spacing:.2em;font-weight:700;opacity:.62;text-transform:uppercase}
.et-serif{font-family:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Times New Roman",serif}
.et-nagy{font-size:min(108px,24vw);line-height:1;margin:16px 0 10px;font-weight:500;letter-spacing:-.02em}
.et-cim{font-size:min(31px,7.4vw);line-height:1.15;font-weight:600;margin:10px 0 0}
.et-p{font-size:15px;opacity:.72;line-height:1.5;margin:14px 0 0;max-width:340px}
.et-dob{display:flex;gap:9px;width:100%;margin-top:26px}.et-dob div{flex:1;background:#fff;border-radius:18px;padding:16px 4px;box-shadow:0 2px 10px rgba(0,0,0,.04)}
.t-sotet .et-dob div{background:rgba(255,255,255,.08);box-shadow:none}
.et-dob b{display:block;font-size:24px;font-weight:700;letter-spacing:.02em}.et-dob small{font-size:12.5px;opacity:.65}
.et-also{display:flex;justify-content:center;padding:14px 0 calc(22px + env(safe-area-inset-bottom));position:relative;z-index:3}
.et-gomb{border:0;border-radius:99px;padding:13px 34px;font:inherit;font-size:15.5px;font-weight:600;background:#fff;color:#1f2a2e;box-shadow:0 2px 10px rgba(0,0,0,.06);cursor:pointer}
.t-sotet .et-gomb{background:rgba(255,255,255,.14);color:#fff;box-shadow:none}
.et-gomb.fo{background:#5b7a84;color:#fff;width:100%;max-width:380px}
.et-tipp{font-size:12px;opacity:.5;margin-top:10px}
.et-nyil{position:absolute;top:50%;transform:translateY(-50%);width:48px;height:48px;border-radius:99px;border:0;background:rgba(255,255,255,.16);color:#fff;font-size:24px;cursor:pointer;z-index:2}
.et-nyil.b{left:calc(50% - 220px - 70px)}.et-nyil.j{right:calc(50% - 220px - 70px)}
@media (max-width:600px){.et-nyil{display:none}}
.et-arc{display:inline-grid;place-items:center;border-radius:28%;background:var(--c);flex:none}.et-arc svg{width:70%;height:70%;fill:none;stroke:#fff;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}.et-arc svg .t{fill:#fff;stroke:none}
.et-lebeg{position:absolute;inset:0;pointer-events:none;overflow:hidden}.et-lebeg>span{position:absolute;animation:etUsz 6s ease-in-out infinite alternate}.et-lebeg .et-arc{border:4px solid #fff;box-shadow:0 8px 20px rgba(0,0,0,.08)}
.et-celgy{position:relative;display:grid;place-items:center}.et-szik{position:absolute;width:26px;height:26px;color:#5b7a84}.et-szik svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
@keyframes etUsz{from{transform:translateY(0) rotate(-4deg)}to{transform:translateY(-12px) rotate(4deg)}}
.et-pix{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 18px;width:100%;margin-top:18px;text-align:left}
.et-pix em{display:block;font-style:normal;font-size:11px;letter-spacing:.06em;opacity:.65;margin-bottom:5px}
.et-pix .h{display:grid;grid-template-columns:repeat(7,1fr);gap:3px}.et-pix .h i{aspect-ratio:1;border-radius:3px;background:rgba(255,255,255,.08)}
.et-sav{display:flex;height:30px;border-radius:99px;overflow:hidden;width:100%;margin-top:22px}.et-sav i{height:100%}
.et-sorok{width:100%;margin-top:14px;text-align:left}.et-sor{display:flex;align-items:center;gap:13px;padding:10px 0;border-bottom:1px solid rgba(0,0,0,.07)}
.et-sor:last-child{border:0}.et-sor .n{flex:1;min-width:0}.et-sor .n b{display:block;font-weight:500;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.et-sor .n i{display:block;height:7px;border-radius:9px;background:rgba(0,0,0,.07);margin-top:6px;overflow:hidden}.et-sor .n i s{display:block;height:100%;border-radius:9px;text-decoration:none}
.et-sor .r{text-align:right;font-size:14.5px;white-space:nowrap}.et-sor .r small{display:block;opacity:.55;font-size:12.5px}
.t-sotet .et-sor{border-color:rgba(255,255,255,.08)}.t-sotet .et-sor .n i{background:rgba(255,255,255,.1)}
.et-kar{width:100%;background:rgba(0,0,0,.05);border-radius:18px;padding:14px 18px;text-align:left;margin-top:18px}.et-kar small{display:block;font-size:11px;letter-spacing:.14em;font-weight:700;opacity:.6;text-transform:uppercase}.et-kar p{margin:6px 0 0;font-size:15.5px}
.t-sotet .et-kar{background:rgba(255,255,255,.07)}
.et-gy{color:inherit}.et-gyk{position:relative;display:grid;place-items:center;margin-top:20px}.et-gyk div{position:absolute;text-align:center}.et-gyk b{display:block;font-size:76px;font-weight:500;line-height:1}.et-gyk small{opacity:.65}
.et-celr{display:grid;grid-template-columns:1fr 1fr;gap:11px;width:100%;margin-top:22px;text-align:left}
.et-cel{background:#fff;border-radius:20px;padding:14px;box-shadow:0 2px 10px rgba(0,0,0,.04);color:#1f2a2e}.et-cel.top{outline:2.5px solid #5b7a84}
.et-cel .f{display:flex;justify-content:space-between;align-items:flex-start}.et-cel .f b{font-size:26px;font-weight:600}.et-cel .f b small{font-size:14px}
.et-cel h5{margin:10px 0 2px;font-size:15px;font-weight:700;line-height:1.25}.et-cel p{margin:0;font-size:12.5px;opacity:.6;line-height:1.4}
.et-ido{width:100%;margin-top:18px;text-align:left;position:relative}.et-ido:before{content:"";position:absolute;left:62px;top:16px;bottom:16px;width:2px;background:rgba(91,122,132,.35)}
.et-ido-s{display:flex;align-items:center;gap:12px;margin-bottom:10px}.et-ido-s .d{width:44px;text-align:center;flex:none}.et-ido-s .d b{display:block;font-size:24px;font-weight:600;line-height:1}.et-ido-s .d small{font-size:12px;opacity:.6}
.et-ido-s .o{width:14px;height:14px;border-radius:99px;border:3px solid #5b7a84;background:#fbf4ea;flex:none;position:relative;z-index:1}
.et-ido-s .k{flex:1;min-width:0;background:#fff;border-radius:16px;padding:9px;display:flex;align-items:center;gap:10px;box-shadow:0 2px 10px rgba(0,0,0,.04)}
.et-ido-s .k img,.et-ido-s .k .et-arc{width:46px;height:46px;border-radius:11px;object-fit:cover;flex:none}.et-ido-s .k b{display:block;font-weight:500;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.et-ido-s .k small{opacity:.6;font-size:12.5px}
.et-osz{display:flex;align-items:flex-end;gap:5px;height:130px;width:100%;margin-top:26px}.et-osz span{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:5px}
.et-osz i{width:100%;border-radius:6px 6px 2px 2px;display:block}.et-osz em{font-style:normal;font-size:11px;opacity:.55}
.et-tev{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:22px}.et-tev span{background:#fff;border-radius:99px;padding:8px 14px;font-size:15px;font-weight:500;box-shadow:0 2px 8px rgba(0,0,0,.04)}.et-tev span b{margin-left:6px;opacity:.55;font-weight:600}
.et-ures{opacity:.7;font-size:15px}
@media (min-width:900px){
.et-k{width:min(1240px,94vw);height:min(820px,92vh);border-radius:28px}
.et-nyil{background:rgba(20,30,34,.35);backdrop-filter:blur(6px)}.et-nyil.b{left:max(10px,calc(50% - 620px - 66px))}.et-nyil.j{right:max(10px,calc(50% - 620px - 66px))}
.et-pr{padding:18px 26px 0}.et-fej{padding:14px 26px 0;font-size:16px}
.et-tart{padding:4px 70px 0}.et-lap{max-width:1000px}
.et-kicsi{font-size:13px}.et-nagy{font-size:min(130px,14vh)}.et-cim{font-size:min(40px,5vh)}.et-p{font-size:17px;max-width:600px}
.et-dob,.et-sorok,.et-sav,.et-kar,.et-ido{max-width:660px}.et-dob b{font-size:30px}
.et-pix{grid-template-columns:repeat(6,1fr);gap:16px 26px;max-width:960px}.et-pix .h{gap:4px}
.et-celr{grid-template-columns:repeat(4,1fr);max-width:960px;gap:14px}.et-cel{padding:18px}
.et-osz{height:min(240px,26vh);max-width:860px;gap:10px}
.et-tev{max-width:760px}.et-tev span{font-size:16px;padding:9px 16px}
.et-gyk .et-gy{width:min(280px,34vh);height:auto}
.et-also{padding-bottom:26px}
}`;
    document.head.appendChild(st);
}
function etNyit(cim, ikon, lapok){
    etStilus(); etZar();
    ET = { cim, ikon, lapok: lapok.filter(Boolean), i: 0, t0: 0, eltelt: 0, szunet: false, raf: 0 };
    const ov = document.createElement('div'); ov.className = 'et-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', cim);
    ov.innerHTML = `<button type="button" class="et-nyil b" data-etlep="-1" aria-label="Előző">‹</button><div class="et-k"></div><button type="button" class="et-nyil j" data-etlep="1" aria-label="Következő">›</button>`;
    document.body.appendChild(ov); ET.ov = ov; document.documentElement.style.overflow = 'hidden';
    etRajz(); etIdo();
}
function etZar(){
    if(!ET) return; cancelAnimationFrame(ET.raf); ET.ov.remove(); ET = null; document.documentElement.style.overflow = '';
}
function etRajz(){
    const L = ET.lapok[ET.i], k = ET.ov.querySelector('.et-k');
    k.className = 'et-k t-' + (L.tema || 'krem');
    k.innerHTML = `<div class="et-pr">${ET.lapok.map((_, j) => `<i class="${j < ET.i ? 'kesz' : j === ET.i ? 'akt' : ''}"><b></b></i>`).join('')}</div>
        <div class="et-fej"><span class="ik">${ET.ikon}</span>${etE(ET.cim)}<em>Sikerfüzet</em><button type="button" data-etzar aria-label="Bezárás">×</button></div>
        ${L.lebeg || ''}<div class="et-tart"><div class="et-lap">${L.html}</div></div>
        <div class="et-also">${L.gomb || `<button type="button" class="et-gomb" data-etmeg>Megosztás</button>`}</div>`;
    if(typeof nlKepTolt === 'function') try { nlKepTolt(k); } catch(_){}
    ET.t0 = performance.now(); ET.eltelt = 0;
}
function etIdo(){
    if(!ET) return;
    const most = performance.now();
    if(!ET.szunet && !document.hidden && !ET.lapok[ET.i].allo){ ET.eltelt += most - (ET.ut || most); }
    ET.ut = most;
    const b = ET.ov.querySelector('.et-pr i.akt b'); if(b) b.style.width = (ET.lapok[ET.i].allo ? 0 : Math.min(100, ET.eltelt / ET_LAP_MP * 100)) + '%';
    if(ET.eltelt >= ET_LAP_MP){ if(ET.i < ET.lapok.length - 1){ ET.i++; etRajz(); } else { ET.eltelt = ET_LAP_MP; ET.szunet = true; } }
    ET.raf = requestAnimationFrame(etIdo);
}
function etLep(d){ if(!ET) return; const u = ET.i + d; if(u < 0) { ET.eltelt = 0; return; } if(u >= ET.lapok.length){ etZar(); return; } ET.i = u; ET.szunet = false; etRajz(); }
async function etMegoszt(){
    const L = ET && ET.lapok[ET.i]; if(!L) return;
    const szov = `${ET.cim} – ${L.szoveg || ''}`.trim();
    try { if(navigator.share){ await navigator.share({ title: ET.cim, text: szov }); return; } } catch(e){ if(e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(szov); if(typeof sfToast === 'function') sfToast('A szöveg a vágólapra került.'); } catch(_){}
}
// koppintás / nyomva tartás / húzás
let etLe = null;
document.addEventListener('pointerdown', e => { if(!ET || !e.target.closest('.et-k') || e.target.closest('button,a,input')) return; etLe = { x: e.clientX, y: e.clientY, t: Date.now() }; ET.szunet = true; });
document.addEventListener('pointerup', e => {
    if(!ET || !etLe) return; const d = e.clientX - etLe.x, dy = e.clientY - etLe.y, ido = Date.now() - etLe.t; etLe = null; ET.szunet = false;
    if(Math.abs(d) > 50 && Math.abs(d) > Math.abs(dy)) return etLep(d < 0 ? 1 : -1);
    if(ido > 350 || Math.abs(dy) > 30) return;   // nyomva tartás volt
    const r = ET.ov.querySelector('.et-k').getBoundingClientRect();
    etLep(e.clientX - r.left < r.width / 3 ? -1 : 1);
});
document.addEventListener('pointercancel', () => { etLe = null; if(ET) ET.szunet = false; });
document.addEventListener('click', e => {
    if(!ET) return;
    if(e.target.closest('[data-etzar]')) return etZar();
    const l = e.target.closest('[data-etlep]'); if(l) return etLep(+l.dataset.etlep);
    if(e.target.closest('[data-etmeg]')) return etMegoszt();
    if(e.target.closest('[data-etinditas]')) return etLep(1);
    if(e.target === ET.ov) etZar();
});
document.addEventListener('keydown', e => { if(!ET) return; if(e.key === 'Escape') etZar(); else if(e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); etLep(1); } else if(e.key === 'ArrowLeft') etLep(-1); });

// ---------------- közös lapok ----------------
function etNyito(ev, ikon, alcim, szoveg, tema, lebegHtml){
    return { tema: tema || 'krem', allo: true, lebeg: lebegHtml || '', szoveg: `${ev}: ${alcim}`,
        html: `<div class="et-kicsi" style="margin-top:110px">Éves visszatekintés</div><div class="et-serif et-nagy">${ev}</div><div class="et-serif et-cim">${alcim}</div><p class="et-p">${szoveg}</p>`,
        gomb: `<div style="width:100%;text-align:center;padding:0 26px"><button type="button" class="et-gomb fo" data-etinditas>Történetem indítása</button><div class="et-tipp">Koppintás: tovább · Nyomva tartás: szünet</div></div>` };
}
const etLebegArcok = () => `<div class="et-lebeg">${[[5, 74, '11%', '64%'], [4, 70, '12%', '14%'], [3, 46, '20%', '44%'], [5, 32, '9%', '62%'], [2, 52, '30%', '-4%'], [1, 54, '58%', '86%'], [2, 44, '71%', '3%'], [4, 66, '76%', '70%'], [5, 40, '78%', '14%'], [1, 30, '82%', '44%']]
    .map(([h, px, top, left], i) => `<span style="top:${top};left:${left};animation-delay:-${i * .7}s">${etArc(h, px)}</span>`).join('')}</div>`;

// ---------------- NAPLÓ ----------------
async function etNaploLapok(ev){
    const y = String(ev);
    const [B, sz] = await Promise.all([nlBeall(), prvBetolt('szokasok').catch(() => null), nlEv(+y)]);
    const bej = nlEvBej(y).slice().sort((a, b) => (a.d + (a.ido || '')).localeCompare(b.d + (b.ido || '')));
    const H = (typeof NL_HANG_SZO !== 'undefined' ? NL_HANG_SZO : ['', 'szörnyű', 'vacak', 'meh', 'jó', 'király']);
    const napok = [...new Set(bej.map(b => b.d))];
    const napH = new Map(); bej.forEach(b => { if(b.h){ const l = napH.get(b.d) || []; l.push(b.h); napH.set(b.d, l); } });
    const napAtl = d => { const l = napH.get(d); return l ? l.reduce((a, b) => a + b, 0) / l.length : 0; };
    const tevDb = bej.reduce((a, b) => a + (b.tev || []).length, 0);
    const szo = bej.reduce((a, b) => a + String((b.megj || '') + ' ' + (b.cim || '')).split(/\s+/).filter(w => /\p{L}/u.test(w)).length, 0);
    const foto = bej.reduce((a, b) => a + (b.kep || []).length, 0);
    const lapok = [etNyito(y, '📔', 'Az éved,<br>oldalról oldalra.', `${napok.length} rögzített nap és sok apró pillanat. Nézzük, mitől lett ${y} a te éved.`, 'krem', etLebegArcok())];
    if(!bej.length){ lapok.push({ tema: 'zold', html: `<div class="et-kicsi">Napló</div><div class="et-serif et-cim" style="margin-top:20px">Ebben az évben még nincs bejegyzés.</div><p class="et-p">Írj a naplóba – a Quickből is megy: „napló: …”.</p>` }); return lapok; }
    lapok.push({ tema: 'zold', szoveg: `${napok.length} nap, amikor időt szántam magamra – ${tevDb} tevékenység, ${szo} szó, ${foto} fotó.`,
        html: `<div class="et-kicsi">Ott voltál</div><div class="et-serif et-nagy">${napok.length}</div><div class="et-serif et-cim">nap, amikor időt<br>szántál magadra</div>
            <div class="et-dob"><div><b>${etSzam(tevDb)}</b><small>tevékenység</small></div><div><b>${etSzam(szo)}</b><small>szó</small></div><div><b>${etSzam(foto)}</b><small>fotó</small></div></div>
            <p class="et-p">Sok kicsi sokra megy.<br>Így néz ki ${napok.length} nap.</p>` });
    // az év pixelekben
    const hoKir = Array(12).fill(0); napok.forEach(d => { if(Math.round(napAtl(d)) === 5) hoKir[+d.slice(5, 7) - 1]++; });
    const kirMax = Math.max(...hoKir), kirHo = hoKir.indexOf(kirMax);
    const pix = ET_HO_R.map((n, mi) => { const elso = (new Date(+y, mi, 1).getDay() + 6) % 7, hossz = new Date(+y, mi + 1, 0).getDate();
        return `<div><em>${n}</em><div class="h">${'<i style="visibility:hidden"></i>'.repeat(elso)}${Array.from({ length: hossz }, (_, di) => { const d = `${y}-${String(mi + 1).padStart(2, '0')}-${String(di + 1).padStart(2, '0')}`, a = Math.round(napAtl(d));
            return `<i${a ? ` style="background:${ET_HSZ[a]}"` : ''}></i>`; }).join('')}</div></div>`; }).join('');
    lapok.push({ tema: 'sotet', szoveg: `Az évem színekben${kirMax ? ` – ${ET_HO[kirHo]} hozta a legtöbb ${H[5]} napot (${kirMax})` : ''}.`,
        html: `<div class="et-kicsi">Az év pixelekben</div><div class="et-serif et-cim">Az éved színekben.</div><div class="et-pix">${pix}</div>
            <p class="et-p">${kirMax ? `${ET_HO[kirHo][0].toUpperCase() + ET_HO[kirHo].slice(1)} hozta a legtöbb ${etE(H[5])} napot – összesen ${kirMax}.` : 'Minden kocka egy nap, a hangulata színével.'}</p>` });
    // hogy érezted magad
    const db = [0, 0, 0, 0, 0, 0]; bej.forEach(b => { if(b.h) db[b.h]++; }); const ossz = db.reduce((a, b) => a + b, 0);
    if(ossz){
        const fo = [5, 4, 3, 2, 1].reduce((a, h) => db[h] > db[a] ? h : a, 5);
        const joNapok = napok.filter(d => napAtl(d) >= 4).sort(); let leg = 0, akt = 0, vege = '', elo = '';
        for(const d of joNapok){ akt = elo && etPl(elo, 1) === d ? akt + 1 : 1; if(akt > leg){ leg = akt; vege = d; } elo = d; }
        const fej = fo >= 4 ? `Többnyire ${etE(H[fo])}.<br>Ez megünneplést érdemel.` : fo === 3 ? `Többnyire ${etE(H[fo])}.<br>Stabil, nyugodt év.` : `Többnyire ${etE(H[fo])}.<br>Nehéz év volt – de végigcsináltad.`;
        lapok.push({ tema: 'feher', szoveg: `Többnyire ${H[fo]} – ${db[5]} ${H[5]}, ${db[4]} ${H[4]} bejegyzés.`,
            html: `<div class="et-kicsi">Hogy érezted magad</div><div class="et-serif et-cim">${fej}</div>
                <div class="et-sav">${[5, 4, 3, 2, 1].map(h => db[h] ? `<i style="width:${db[h] / ossz * 100}%;background:${ET_HSZ[h]}"></i>` : '').join('')}</div>
                <div class="et-sorok">${[5, 4, 3, 2, 1].map(h => `<div class="et-sor">${etArc(h, 40)}<div class="n"><b>${etE(H[h])}</b><i><s style="width:${etPct(db[h], Math.max(...db))}%;background:${ET_HSZ[h]}"></s></i></div><div class="r">${db[h]} bejegyzés<small>${etPct(db[h], ossz)}%</small></div></div>`).join('')}</div>
                ${leg > 1 ? `<div class="et-kar"><small>Leghosszabb jó sorozat</small><p>${leg} jó nap egymás után, utolsó nap: ${etNapSzo(vege)}</p></div>` : ''}` });
    }
    // leggyakoribb tevékenységek
    const tdb = new Map(); bej.forEach(b => (b.tev || []).forEach(id => tdb.set(id, (tdb.get(id) || 0) + 1)));
    const tl = [...tdb.entries()].map(([id, n]) => [(B.tev || []).find(t => t.id === id), n]).filter(([t]) => t).sort((a, b) => b[1] - a[1]).slice(0, 10);
    if(tl.length) lapok.push({ tema: 'barack', szoveg: `Amivel a legtöbbet foglalkoztam: ${tl.slice(0, 5).map(([t, n]) => `${t.n} (${n})`).join(', ')}.`,
        html: `<div class="et-kicsi">Amivel foglalkoztál</div><div class="et-serif et-nagy" style="font-size:min(76px,18vw)">${etE(tl[0][0].n)}</div><div class="et-serif et-cim">volt a leggyakoribb –<br>${tl[0][1]} napon.</div>
            <div class="et-tev">${tl.slice(1).map(([t, n]) => `<span>${etE((t.ik || '') + ' ' + t.n)}<b>${n}</b></span>`).join('')}</div>` });
    // hangulatstabilitás
    const sorrend = napok.filter(d => napH.has(d)).sort(), kul = sorrend.slice(1).map((d, i) => Math.abs(napAtl(d) - napAtl(sorrend[i])));
    if(kul.length >= 3){
        const stab = Math.round(100 * (1 - kul.reduce((a, b) => a + b, 0) / kul.length / 4));
        const [szo1, szo2] = stab >= 85 ? ['Sziklaszilárd.', 'A hangulatod ritkán mozdult egy foknál többet egyik napról a másikra.'] : stab >= 70 ? ['Kiegyensúlyozott.', 'Voltak hullámok, de hamar visszataláltál önmagadhoz.'] : stab >= 50 ? ['Hullámzó.', 'Sok minden történt – a hangulatod is együtt mozgott veled.'] : ['Hullámvasút.', 'Nagy kilengések – érdemes megnézni, mi billentett ki.'];
        lapok.push({ tema: 'sotet', szoveg: `Hangulatstabilitás: ${stab}/100 – ${szo1}`,
            html: `<div class="et-kicsi">Hangulatstabilitás</div><div class="et-gyk">${etGyuru(stab, '#5fd0c6', 260, 22)}<div><b class="et-serif">${stab}</b><small>a 100-ból</small></div></div>
                <div class="et-serif et-cim" style="margin-top:26px">${szo1}</div><p class="et-p">${szo2}</p>` });
    }
    // fontos napok: cím vagy fotó, a jobb hangulatúak előre
    const fontos = bej.filter(b => b.cim || (b.kep || []).length).sort((a, b) => ((b.h || 0) * 2 + ((b.kep || []).length ? 1 : 0)) - ((a.h || 0) * 2 + ((a.kep || []).length ? 1 : 0))).slice(0, 5).sort((a, b) => a.d.localeCompare(b.d));
    if(fontos.length) lapok.push({ tema: 'krem', szoveg: `Napok, amikre emlékezni fogok: ${fontos.map(b => `${etNapSzo(b.d)} – ${b.cim || String(b.megj || '').slice(0, 30)}`).join('; ')}.`,
        html: `<div class="et-kicsi">Fontos napok</div><div class="et-serif et-cim">Napok, amikre<br>emlékezni fogsz.</div>
            <div class="et-ido">${fontos.map(b => { const tv = (b.tev || []).map(id => (B.tev || []).find(t => t.id === id)).filter(Boolean)[0];
                return `<div class="et-ido-s"><div class="d"><b>${+b.d.slice(8, 10)}</b><small>${ET_HO_K[+b.d.slice(5, 7) - 1]}</small></div><span class="o"></span>
                    <div class="k">${(b.kep || []).length ? `<img data-nlkep="${etE(b.kep[0])}" alt="">` : etArc(b.h || 3, 46)}<div style="min-width:0"><b>${etE(b.cim || String(b.megj || '').slice(0, 40) || H[b.h] || 'Bejegyzés')}</b><small>${tv ? etE((tv.ik || '') + ' ' + tv.n) : b.h ? etE(H[b.h]) : ''}</small></div></div></div>`; }).join('')}</div>` });
    // célok (szokások) – ezek is a naplóhoz tartoznak
    const cel = sz ? etCelLap(sz, y) : null; if(cel) lapok.push(cel);
    // mi tesz jót?
    try { const ma = etMa(), veg = `${y}-12-31` < ma ? `${y}-12-31` : ma, r = (nlHatasok(B, sz, veg) || []).filter(x => x.a - x.b >= .3)[0];
        if(r) lapok.push({ tema: 'lila', szoveg: `Mi tett jót: ${r.nev.replace(/^[^\p{L}\d]+/u, '')}.`,
            html: `<div class="et-kicsi">Mi tesz jót?</div><div class="et-serif et-nagy" style="font-size:min(84px,20vw)">${Math.round(r.joA * 100)}%</div><div class="et-serif et-cim">jó nap, amikor<br>${etE(r.nev.replace(/^[^\p{L}\d]+/u, '').trim())}</div><p class="et-p">Nélküle csak ${Math.round(r.joB * 100)}% volt jó vagy király. Az utolsó 90 nap alapján.</p>` }); } catch(_){}
    lapok.push(etZaro(y, `${napok.length} nap · ${etSzam(szo)} szó · ${foto} fotó`));
    return lapok;
}
function etZaro(y, sor){
    return { tema: 'zold', szoveg: `Ez volt az én ${y}-em. ${sor}`, html: `<div class="et-kicsi">Köszönöm, ${y}</div><div class="et-serif et-nagy" style="font-size:min(84px,20vw)">✨</div><div class="et-serif et-cim">Ez volt a te éved.</div><p class="et-p">${etE(sor)}<br>Jöhet a következő fejezet.</p>`,
        gomb: `<button type="button" class="et-gomb" data-etmeg>Megosztás</button><button type="button" class="et-gomb" data-etzar style="margin-left:10px">Bezárás</button>` };
}
// ---------------- SZOKÁSOK (célok) ----------------
function etCelAdat(sz, y){
    const ma = etMa(), veg = `${y}-12-31` < ma ? `${y}-12-31` : ma, tol = `${y}-01-01`;
    return szAktiv(sz).map(h => {
        if(szHeti(h)){ let het = 0, ok = 0; for(let e = szHetEleje(tol); e <= veg; e = etPl(e, 7)){ if(etPl(e, 6) < (h.uj || '2000-01-01')) continue; het++; let n = 0; for(let i = 0; i < 7; i++) if(szKesz(sz, h, etPl(e, i))) n++; if(n >= h.het) ok++; }
            return { h, ok, ossz: het, egys: 'hét', mod: `Heti ${h.het} nap` }; }
        let ossz = 0, ok = 0; for(let s = tol; s <= veg; s = etPl(s, 1)) if(szEsedekes(h, s)){ ossz++; if(szKesz(sz, h, s)) ok++; }
        return { h, ok, ossz, egys: 'nap', mod: !h.napok || !h.napok.length || h.napok.length === 7 ? 'Minden nap' : `${h.napok.length} nap a héten` };
    }).filter(x => x.ossz > 0).sort((a, b) => b.ok / b.ossz - a.ok / a.ossz);
}
function etCelLap(sz, y){
    const l = etCelAdat(sz, y); if(!l.length) return null;
    const top = l.slice(0, 4), fel = l.filter(x => x.ok / x.ossz > .5).length;
    return { tema: 'zold', szoveg: `Célok, amelyekben kitartottam: ${top.map(x => `${x.h.n} ${etPct(x.ok, x.ossz)}%`).join(', ')}.`,
        html: `<div class="et-kicsi">Top ${top.length} cél</div><div class="et-serif et-cim">Célok, amelyekben<br>kitartottál.</div>
            <div class="et-celr">${top.map((x, i) => `<div class="et-cel${i === 0 ? ' top' : ''}"><div class="f"><span class="et-celgy">${etGyuru(etPct(x.ok, x.ossz), '#5b7a84', 58, 6)}<span class="et-szik">${typeof szIkSvg === 'function' ? szIkSvg(x.h.ik) : ''}</span></span><b>${etPct(x.ok, x.ossz)}<small>%</small></b></div>
                <h5>${etE(x.h.n)}</h5><p>${etE(x.mod)}<br>${x.ok} / ${x.ossz} ${x.egys}</p></div>`).join('')}</div>
            <p class="et-p">${l.length} cél · ebből ${fel} teljesült az idő több mint felében.</p>` };
}
async function etSzokasLapok(ev){
    const y = String(ev), sz = await prvBetolt('szokasok').catch(() => null);
    const lapok = [etNyito(y, '✅', 'Az éved,<br>pipáról pipára.', 'Nézzük, miben tartottál ki – és mennyit.', 'zold')];
    if(!sz || !szAktiv(sz).length){ lapok.push({ tema: 'zold', html: '<div class="et-serif et-cim">Még nincs szokásod.</div>' }); return lapok; }
    const l = etCelAdat(sz, y), pipa = Object.entries(sz.napok || {}).filter(([s]) => s.startsWith(y)).reduce((a, [, v]) => a + (v || []).length, 0);
    const napok = Object.entries(sz.napok || {}).filter(([s, v]) => s.startsWith(y) && (v || []).length).map(([s]) => s).sort();
    let leg = 0, akt = 0, elo = ''; for(const d of napok){ akt = elo && etPl(elo, 1) === d ? akt + 1 : 1; leg = Math.max(leg, akt); elo = d; }
    lapok.push({ tema: 'krem', szoveg: `${pipa} pipa ${napok.length} napon, leghosszabb sorozat ${leg} nap.`,
        html: `<div class="et-kicsi">Kitartás</div><div class="et-serif et-nagy">${etSzam(pipa)}</div><div class="et-serif et-cim">pipa ${napok.length} napon</div>
            <div class="et-dob"><div><b>${l.length}</b><small>szokás</small></div><div><b>${leg}</b><small>nap sorozat</small></div><div><b>${l.length ? etPct(l.reduce((a, x) => a + x.ok, 0), l.reduce((a, x) => a + x.ossz, 0)) : 0}%</b><small>teljesítés</small></div></div>` });
    const hoDb = Array(12).fill(0); Object.entries(sz.napok || {}).forEach(([s, v]) => { if(s.startsWith(y)) hoDb[+s.slice(5, 7) - 1] += (v || []).length; });
    const legHo = hoDb.indexOf(Math.max(...hoDb));
    lapok.push({ tema: 'kek', szoveg: `A legerősebb hónapom: ${ET_HO[legHo]}.`, html: `<div class="et-kicsi">Hónapról hónapra</div><div class="et-serif et-cim">${ET_HO[legHo][0].toUpperCase() + ET_HO[legHo].slice(1)} volt<br>a legerősebb hónapod.</div>${etOszlop(hoDb, '#4f7fb8')}<p class="et-p">${etSzam(hoDb[legHo])} pipa abban a hónapban.</p>` });
    const c = etCelLap(sz, y); if(c) lapok.push(c);
    lapok.push(etZaro(y, `${etSzam(pipa)} pipa · ${leg} nap leghosszabb sorozat`));
    return lapok;
}
// ---------------- PÉNZÜGYEK ----------------
async function etPenzLapok(ev){
    const y = String(ev), ma = etMa(), utHo = y < ma.slice(0, 4) ? 12 : +ma.slice(5, 7);
    const hok = Array.from({ length: utHo }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`);
    const tetelek = (await Promise.all(hok.map(h => pzLoadTranz(h).catch(() => [])))).flatMap(l => Array.isArray(l) ? l : (l && l.tetelek) || []).filter(t => t && !t.kh && t.t !== 'atu');
    const ki = tetelek.filter(t => t.t !== 'bev'), be = tetelek.filter(t => t.t === 'bev');
    const kiO = ki.reduce((a, t) => a + (+t.o || 0), 0), beO = be.reduce((a, t) => a + (+t.o || 0), 0);
    const lapok = [etNyito(y, '💳', 'Az éved,<br>forintról forintra.', `${etSzam(ki.length)} kiadás, ${be.length} bevétel. Nézzük, hová ment a pénz – és mennyi maradt.`, 'lila')];
    if(!tetelek.length){ lapok.push({ tema: 'lila', html: '<div class="et-serif et-cim">Ebben az évben még nincs tétel.</div>' }); return lapok; }
    const kat = new Map(); ki.forEach(t => kat.set(t.k || 'Egyéb', (kat.get(t.k || 'Egyéb') || 0) + (+t.o || 0)));
    const kl = [...kat.entries()].sort((a, b) => b[1] - a[1]);
    const mio = kiO >= 1e6 ? `${(kiO / 1e6).toFixed(1).replace('.', ',')} M Ft` : `${etFt(kiO)} Ft`;
    lapok.push({ tema: 'lila', szoveg: `${y}-ben ${mio} ment el, a legtöbb: ${kl.slice(0, 3).map(([k]) => k).join(', ')}.`,
        html: `<div class="et-kicsi">Ebben az évben</div><div class="et-serif et-nagy" style="font-size:min(72px,16vw)">${mio}</div><div class="et-serif et-cim">ment el – a legtöbb<br>${etE(String(kl[0][0]).toLowerCase())} volt</div>
            <div class="et-sorok">${kl.slice(0, 5).map(([k, o]) => `<div class="et-sor"><div class="n"><b>${etE(k)}</b><i><s style="width:${etPct(o, kl[0][1])}%;background:#7c5cc4"></s></i></div><div class="r">${etFt(o)} Ft<small>${etPct(o, kiO)}%</small></div></div>`).join('')}</div>` });
    const hoKi = hok.map(h => ki.filter(t => String(t.d).startsWith(h)).reduce((a, t) => a + (+t.o || 0), 0));
    const mx = hoKi.indexOf(Math.max(...hoKi)), mn = hoKi.indexOf(Math.min(...hoKi.filter(Boolean).length ? hoKi.filter(Boolean) : [0]));
    lapok.push({ tema: 'kek', szoveg: `A legdrágább hónapom: ${ET_HO[mx]} (${etFt(hoKi[mx])} Ft).`,
        html: `<div class="et-kicsi">Hónapról hónapra</div><div class="et-serif et-cim">${ET_HO[mx][0].toUpperCase() + ET_HO[mx].slice(1)} volt<br>a legdrágább hónap.</div>${etOszlop(hoKi, '#4f7fb8', hok.map(h => ET_HO_R[+h.slice(5) - 1].slice(0, 1)))}
            <p class="et-p">${etFt(hoKi[mx])} Ft · a legolcsóbb: ${ET_HO[mn >= 0 ? mn : 0]} (${etFt(hoKi[mn >= 0 ? mn : 0])} Ft) · havi átlag ${etFt(kiO / hok.length)} Ft</p>` });
    const prt = new Map(); ki.forEach(t => { const n = String(t.m || '').split(/\s+[–—-]\s+/)[0].trim(); if(!n) return; const x = prt.get(n) || { db: 0, o: 0 }; x.db++; x.o += +t.o || 0; prt.set(n, x); });
    const pl = [...prt.entries()].sort((a, b) => b[1].db - a[1].db), leg = ki.slice().sort((a, b) => (+b.o || 0) - (+a.o || 0))[0];
    if(pl.length) lapok.push({ tema: 'barack', szoveg: `Kedvenc helyem: ${pl[0][0]} (${pl[0][1].db} alkalom).`,
        html: `<div class="et-kicsi">Törzsvendég</div><div class="et-serif et-nagy" style="font-size:min(64px,15vw)">${etE(pl[0][0])}</div><div class="et-serif et-cim">${pl[0][1].db} alkalom,<br>${etFt(pl[0][1].o)} Ft</div>
            <div class="et-sorok">${pl.slice(1, 5).map(([n, x]) => `<div class="et-sor"><div class="n"><b>${etE(n)}</b></div><div class="r">${x.db}×<small>${etFt(x.o)} Ft</small></div></div>`).join('')}</div>
            ${leg ? `<div class="et-kar"><small>A legnagyobb kiadás</small><p>${etE(String(leg.m || leg.k || 'Kiadás').split(/\s+[–—-]\s+/)[0])} · ${etFt(leg.o)} Ft · ${etNapSzo(String(leg.d))}</p></div>` : ''}` });
    if(beO){ const rata = Math.round((beO - kiO) / beO * 100);
        lapok.push({ tema: rata >= 0 ? 'zold' : 'barack', szoveg: `Megtakarítási ráta: ${rata}%.`,
            html: `<div class="et-kicsi">Ami megmaradt</div><div class="et-gyk">${etGyuru(Math.max(0, rata), '#2f8f6e', 240, 20)}<div><b class="et-serif">${rata}%</b><small>megtakarítás</small></div></div>
                <div class="et-dob"><div><b>${etRov(beO)}</b><small>Ft bevétel</small></div><div><b>${etRov(kiO)}</b><small>Ft kiadás</small></div><div><b>${etRov(beO - kiO)}</b><small>Ft egyenleg</small></div></div>` }); }
    lapok.push(etZaro(y, `${mio} kiadás · ${etSzam(ki.length)} tétel`));
    return lapok;
}
// ---------------- EDZÉS ----------------
async function etEdzesLapok(ev){
    const y = String(ev), ma = etMa(), veg = `${y}-12-31` < ma ? `${y}-12-31` : ma;
    await ezBetolt('torzs').catch(() => {}); await ezEvekBetolt(`${y}-01-01`);
    const l = ezIdoszakTelj(`${y}-01-01`, veg);
    const km = l.reduce((a, x) => a + (x.km || 0), 0), perc = l.reduce((a, x) => a + (x.perc || 0), 0);
    const lapok = [etNyito(y, '🏃', 'Az éved,<br>lépésről lépésre.', `${l.length} edzés. Nézzük, mennyit mozogtál ${y}-ben.`, 'barack')];
    if(!l.length){ lapok.push({ tema: 'barack', html: '<div class="et-serif et-cim">Ebben az évben még nincs teljesített edzés.</div>' }); return lapok; }
    lapok.push({ tema: 'barack', szoveg: `${l.length} edzés, ${Math.round(perc / 60)} óra, ${Math.round(km)} km.`,
        html: `<div class="et-kicsi">Mozgásban</div><div class="et-serif et-nagy">${l.length}</div><div class="et-serif et-cim">edzés ebben az évben</div>
            <div class="et-dob"><div><b>${etSzam(perc / 60)}</b><small>óra</small></div><div><b>${etSzam(km)}</b><small>km</small></div><div><b>${new Set(l.map(x => x.s)).size}</b><small>aktív nap</small></div></div>` });
    const hoDb = Array(12).fill(0); l.forEach(x => hoDb[+x.s.slice(5, 7) - 1]++); const lh = hoDb.indexOf(Math.max(...hoDb));
    lapok.push({ tema: 'krem', szoveg: `A legaktívabb hónapom: ${ET_HO[lh]} (${hoDb[lh]} edzés).`, html: `<div class="et-kicsi">Hónapról hónapra</div><div class="et-serif et-cim">${ET_HO[lh][0].toUpperCase() + ET_HO[lh].slice(1)} volt<br>a legaktívabb hónapod.</div>${etOszlop(hoDb, '#2f6f5e')}<p class="et-p">${hoDb[lh]} edzés abban a hónapban.</p>` });
    const sp = new Map(); l.forEach(x => { const k = x.sport || 'egyeb', v = sp.get(k) || { db: 0, km: 0, perc: 0 }; v.db++; v.km += x.km || 0; v.perc += x.perc || 0; sp.set(k, v); });
    const sl = [...sp.entries()].sort((a, b) => b[1].db - a[1].db), nev = k => (typeof EZ_SPORT !== 'undefined' && EZ_SPORT[k] ? EZ_SPORT[k][0] : k === 'egyeb' ? 'Egyéb' : k);
    lapok.push({ tema: 'kek', szoveg: `A kedvenc sportom: ${nev(sl[0][0])} (${sl[0][1].db} alkalom).`,
        html: `<div class="et-kicsi">Kedvenc sport</div><div class="et-serif et-nagy" style="font-size:min(72px,17vw)">${etE(nev(sl[0][0]))}</div><div class="et-serif et-cim">${sl[0][1].db} alkalom${sl[0][1].km ? `, ${etSzam(sl[0][1].km)} km` : ''}</div>
            <div class="et-sorok">${sl.map(([k, v]) => `<div class="et-sor"><div class="n"><b>${etE(nev(k))}</b><i><s style="width:${etPct(v.db, sl[0][1].db)}%;background:#4f7fb8"></s></i></div><div class="r">${v.db}×<small>${v.km ? etSzam(v.km) + ' km · ' : ''}${etSzam(v.perc / 60)} óra</small></div></div>`).join('')}</div>` });
    const hetek = [...new Set(l.map(x => szHetEleje(x.s)))].sort(); let leg = 0, akt = 0, elo = ''; for(const h of hetek){ akt = elo && etPl(elo, 7) === h ? akt + 1 : 1; leg = Math.max(leg, akt); elo = h; }
    const hosszu = l.slice().sort((a, b) => (b.km || 0) - (a.km || 0) || (b.perc || 0) - (a.perc || 0))[0];
    lapok.push({ tema: 'sotet', szoveg: `Leghosszabb sorozat: ${leg} hét egymás után.`, html: `<div class="et-kicsi">Kitartás</div><div class="et-gyk">${etGyuru(etPct(hetek.length, 52), '#f0a35e', 250, 20)}<div><b class="et-serif">${leg}</b><small>hét sorozat</small></div></div>
        <p class="et-p">${hetek.length} héten edzettél az évből.</p>${hosszu ? `<div class="et-kar"><small>A leghosszabb edzés</small><p>${etE(hosszu.n || nev(hosszu.sport))} · ${hosszu.km ? etSzam(hosszu.km * 10) / 10 + ' km · ' : ''}${etSzam(hosszu.perc)} perc · ${etNapSzo(hosszu.s)}</p></div>` : ''}` });
    lapok.push(etZaro(y, `${l.length} edzés · ${etSzam(km)} km · ${etSzam(perc / 60)} óra`));
    return lapok;
}
// ---------------- OLVASÁS ----------------
async function etOlvasLapok(ev){
    const y = String(ev), d = await prvBetolt('konyvek'), l = kvLista(d);
    const oldal = kvOldalak(d, `${y}-01-01`, `${y}-12-31`), kesz = l.filter(k => k.st === 'kesz' && String(k.vege || '').startsWith(y));
    const lapok = [etNyito(y, '📚', 'Az éved,<br>lapról lapra.', `${kesz.length} befejezett könyv. Nézzük, mit olvastál ${y}-ben.`, 'krem')];
    const napok = new Set(); l.forEach(k => Object.entries(k.naplo || {}).forEach(([s, o]) => { if(s.startsWith(y) && o > 0) napok.add(s); }));
    lapok.push({ tema: 'krem', szoveg: `${oldal} oldal, ${kesz.length} könyv, ${napok.size} olvasós nap.`,
        html: `<div class="et-kicsi">Olvasás</div><div class="et-serif et-nagy">${etSzam(oldal)}</div><div class="et-serif et-cim">oldalt olvastál el</div>
            <div class="et-dob"><div><b>${kesz.length}</b><small>könyv</small></div><div><b>${napok.size}</b><small>olvasós nap</small></div><div><b>${(d.cel || {})[y] || '–'}</b><small>éves cél</small></div></div>` });
    if(kesz.length) lapok.push({ tema: 'zold', szoveg: `Amit elolvastam: ${kesz.map(k => k.c).join(', ')}.`,
        html: `<div class="et-kicsi">A polcod</div><div class="et-serif et-cim">${kesz.length} könyv,<br>amit befejeztél.</div>
            <div class="et-sorok">${kesz.slice(0, 7).map(k => `<div class="et-sor"><div class="n"><b>${etE(k.c)}</b><small style="opacity:.6">${etE(k.szerzo || '')}</small></div><div class="r">${k.ert ? '★'.repeat(k.ert) : ''}<small>${k.vege ? etNapSzo(k.vege) : ''}</small></div></div>`).join('')}</div>` });
    const hoO = Array(12).fill(0); l.forEach(k => Object.entries(k.naplo || {}).forEach(([s, o]) => { if(s.startsWith(y)) hoO[+s.slice(5, 7) - 1] += o || 0; }));
    if(oldal){ const lh = hoO.indexOf(Math.max(...hoO)); lapok.push({ tema: 'kek', szoveg: `A legolvasósabb hónapom: ${ET_HO[lh]}.`, html: `<div class="et-kicsi">Hónapról hónapra</div><div class="et-serif et-cim">${ET_HO[lh][0].toUpperCase() + ET_HO[lh].slice(1)} volt<br>a legolvasósabb.</div>${etOszlop(hoO, '#b8834f')}<p class="et-p">${etSzam(hoO[lh])} oldal abban a hónapban.</p>` }); }
    lapok.push(etZaro(y, `${etSzam(oldal)} oldal · ${kesz.length} könyv`));
    return lapok;
}
// ---------------- CÉLOK ----------------
async function etCelokLapok(ev){
    const y = String(ev), kov = String(+y + 1);
    const l = typeof window.clEvAdat === 'function' ? window.clEvAdat() : [];
    const idei = l.filter(g => g.stat !== 'arch' && (g.ev === y || (!g.ev && String(g.start || y).slice(0, 4) <= y)));
    const kesz = idei.filter(g => g.stat === 'kesz'), fut = idei.filter(g => g.stat === 'fut' || g.stat === 'nincs');
    const lapok = [etNyito(y, '🎯', 'Az éved,<br>célról célra.', `${idei.length} cél, ${kesz.length} elérve. Nézzük, merre jártál ${y}-ben.`, 'kek')];
    if(!idei.length){ lapok.push({ tema: 'kek', html: `<div class="et-kicsi">Célok</div><div class="et-serif et-cim" style="margin-top:20px">${l.length ? 'Ehhez az évhez nincs cél rendelve.' : 'Nyisd meg egyszer a Célok oldalt, és itt is megjelennek.'}</div>` }); return lapok; }
    lapok.push({ tema: 'kek', szoveg: `${kesz.length} elért cél ${y}-ben – ${idei.length}-ból.`,
        html: `<div class="et-kicsi">Amit elértél</div><div class="et-serif et-nagy">${kesz.length}</div><div class="et-serif et-cim">cél pipálva<br>${idei.length} célból</div>
            <div class="et-dob"><div><b>${etPct(kesz.length, idei.length)}%</b><small>teljesítés</small></div><div><b>${fut.length}</b><small>folyamatban</small></div><div><b>${new Set(idei.flatMap(g => g.ter.map(t => t.n))).size}</b><small>terület</small></div></div>` });
    const ter = new Map(); idei.forEach(g => g.ter.forEach(t => { const x = ter.get(t.n) || { c: t.c, db: 0, kesz: 0 }; x.db++; if(g.stat === 'kesz') x.kesz++; ter.set(t.n, x); }));
    const tl = [...ter.entries()].sort((a, b) => b[1].kesz - a[1].kesz || b[1].db - a[1].db);
    lapok.push({ tema: 'krem', szoveg: `A legerősebb területem: ${tl[0][0]}.`,
        html: `<div class="et-kicsi">Életterületek</div><div class="et-serif et-cim">${etE(tl[0][0])} volt<br>a legerősebb területed.</div>
            <div class="et-sorok">${tl.slice(0, 6).map(([n, x]) => `<div class="et-sor"><div class="n"><b>${etE(n)}</b><i><s style="width:${etPct(x.kesz, x.db)}%;background:${x.c}"></s></i></div><div class="r">${x.kesz} / ${x.db}<small>elérve</small></div></div>`).join('')}</div>` });
    if(kesz.length) lapok.push({ tema: 'zold', szoveg: `Amit elértem: ${kesz.slice(0, 6).map(g => g.n).join(', ')}.`,
        html: `<div class="et-kicsi">Sikerült</div><div class="et-serif et-cim">Célok, amelyeket<br>elértél.</div>
            <div class="et-sorok">${kesz.slice(0, 7).map(g => `<div class="et-sor"><span class="et-arc" style="--c:${(g.ter[0] || {}).c || '#5b7a84'};width:36px;height:36px"><svg viewBox="0 0 24 24"><path d="M6 12l4 4 8-9"/></svg></span><div class="n"><b>${etE(g.n)}</b><small style="opacity:.6">${etE(g.ter.map(t => t.n).join(' · '))}</small></div><div class="r">${g.due ? etNapSzo(String(g.due).slice(0, 10)) : ''}</div></div>`).join('')}</div>
            ${kesz.length > 7 ? `<p class="et-p">…és még ${kesz.length - 7}.</p>` : ''}` });
    const mert = idei.filter(g => g.pct != null).sort((a, b) => b.pct - a.pct).slice(0, 4);
    if(mert.length) lapok.push({ tema: 'lila', szoveg: `Mérhető célok: ${mert.map(g => `${g.n} ${Math.round(g.pct)}%`).join(', ')}.`,
        html: `<div class="et-kicsi">Mérhető célok</div><div class="et-serif et-cim">Ahol a számok<br>beszélnek.</div>
            <div class="et-celr">${mert.map((g, i) => `<div class="et-cel${i === 0 ? ' top' : ''}"><div class="f">${etGyuru(g.pct, (g.ter[0] || {}).c || '#5b7a84', 58, 6)}<b>${Math.round(Math.min(100, g.pct))}<small>%</small></b></div><h5>${etE(g.n)}</h5><p>${etE(g.ter.map(t => t.n).join(' · '))}</p></div>`).join('')}</div>` });
    const jovo = l.filter(g => g.stat !== 'kesz' && g.stat !== 'arch' && (g.ev === kov || (!g.ev || g.ev === y))).slice(0, 5);
    if(jovo.length) lapok.push({ tema: 'barack', szoveg: `${kov}-re vár: ${jovo.map(g => g.n).join(', ')}.`,
        html: `<div class="et-kicsi">Következő fejezet</div><div class="et-serif et-cim">Ami ${kov}-re vár.</div>
            <div class="et-tev">${jovo.map(g => `<span>${etE(g.n)}</span>`).join('')}</div><p class="et-p">Ami idén nem jött össze, az a következő év lendülete.</p>` });
    lapok.push(etZaro(y, `${kesz.length} elért cél · ${idei.length} cél összesen`));
    return lapok;
}
// ---------------- indítás ----------------
const ET_MOD = { cel: ['Célok', '🎯', etCelokLapok], naplo: ['Napló', '📔', etNaploLapok], szokas: ['Szokások', '✅', etSzokasLapok], penz: ['Pénzügyek', '💳', etPenzLapok], edzes: ['Edzés', '🏃', etEdzesLapok], olvas: ['Olvasás', '📚', etOlvasLapok] };
async function evTortenetNyit(mod, ev){
    ev = ev || +etMa().slice(0, 4);
    try {
        if(mod === 'mind'){
            const reszek = [];
            for(const k of ['naplo', 'cel', 'szokas', 'penz', 'edzes', 'olvas']){ try { const l = await ET_MOD[k][2](ev); reszek.push(...l.slice(1, -1).map(x => ({ ...x, html: `<div class="et-kicsi" style="opacity:.45;margin-bottom:6px">${ET_MOD[k][1]} ${ET_MOD[k][0]}</div>` + x.html }))); } catch(e){ console.warn('Éves visszatekintés:', k, e); } }
            return etNyit(`Az éved: ${ev}`, '✨', [etNyito(ev, '✨', 'Az éved,<br>oldalról oldalra.', 'Napló, célok, szokások, pénzügyek, edzés, olvasás – nézzük, mitől lett ez a te éved.', 'krem', etLebegArcok()), ...reszek, etZaro(ev, 'Napló · célok · szokások · pénzügyek · edzés · olvasás')]);
        }
        const m = ET_MOD[mod]; if(!m) return;
        etNyit(`${m[0]}: ${ev}`, m[1], await m[2](ev));
    } catch(e){ console.warn('Éves visszatekintés', e); if(typeof sfToast === 'function') sfToast('A visszatekintést most nem sikerült összeállítani.'); }
}
window.evTortenetNyit = evTortenetNyit;
// indító gomb (a modulok statisztika oldalán)
window.evTortenetGomb = (mod, ev) => { ev = ev || +etMa().slice(0, 4);
    if(!document.body.classList.contains('sf-privat')) return '';   // csak a magán oldalon
    return `<button type="button" class="et-indito" data-evtort="${mod}" data-evtortev="${ev}"><span>✨</span><b>Az éved: ${ev}</b><em>${mod === 'mind' ? 'teljes visszatekintés' : 'éves visszatekintés'} ›</em></button>`; };
document.addEventListener('click', e => { const b = e.target.closest('[data-evtort]'); if(b){ e.preventDefault(); evTortenetNyit(b.dataset.evtort, +b.dataset.evtortev || 0); } });
const st2 = document.createElement('style');
st2.textContent = `.et-indito{display:flex;align-items:center;gap:10px;width:100%;border:0;border-radius:16px;padding:12px 16px;margin:0 0 14px;background:linear-gradient(135deg,#fdf4e7,#e3f3ee);color:#1f2a2e;font:inherit;cursor:pointer;text-align:left}
.et-indito-sor{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}.et-indito-sor .et-indito{flex:1 1 220px;width:auto;margin:0}
.et-indito span{font-size:20px}.et-indito b{font-size:15px}.et-indito em{margin-left:auto;font-style:normal;font-size:13px;opacity:.65;font-weight:600}`;
document.head.appendChild(st2);
})();
