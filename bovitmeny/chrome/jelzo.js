// A Sikerfüzet lapján fut.
// 1) Jelzi, hogy a bővítmény telepítve van (és melyik verzió) – így a „Kitöltés az Erfolgsjournalban”
//    gomb tudja, hogy rögtön indulhat, vagy előbb le kell tölteni.
// 2) A Sikerfüzet ide adja át a havi terv számait (window.postMessage), mi elmentjük a bővítmény tárhelyére –
//    így az Erfolgsjournal akkor is megkapja őket, ha a cím # része útközben elveszne.
document.documentElement.dataset.sfejBov = chrome.runtime.getManifest().version;
window.addEventListener('message', e => {
  if (e.source !== window || !e.data || !e.data.sfejMent) return;
  const o = { sfejAdat: e.data.sfejMent, sfejIdo: Date.now() };
  // ha ebben az átadásban még nincsenek időpontok (a Sikerfüzet épp most kéri le őket), a korábban átadottakat megtartjuk
  if (!Array.isArray(o.sfejAdat.esem)) { chrome.storage.local.get('sfejAdat').then(r => { const reg = r && r.sfejAdat; if (reg && Array.isArray(reg.esem)) o.sfejAdat.esem = reg.esem; mentes(e, o); }, () => mentes(e, o)); return; }
  mentes(e, o);
});
function mentes(e, o) {
  if (e.data.ut) o.sfejAuto = { ut: e.data.ut, ido: Date.now() };
  // Erfolgsjournal belépés (Sikerfüzet → Beállítások → Kapcsolatok); ha ott törölték, itt is töröljük
  if (e.data.belep && e.data.belep.email && e.data.belep.jelszo) o.sfejBelep = { email: e.data.belep.email, jelszo: e.data.belep.jelszo };
  else if ('belep' in e.data) { try { chrome.storage.local.remove('sfejBelep'); } catch (_) {} }
  try { chrome.storage.local.set(o); } catch (_) {}
}

// ---- KGFB / Casco kalkulátor (biztositasbazis.net) ----
// A Tervezet-készítő átadja a kitöltendő adatokat (sfkgfbInd) – a kgfb.js a kalkulátor oldalán olvassa;
// a kalkulátor eredményét (sfkgfbEredmeny) visszaadjuk a Sikerfüzet lapjának, amíg át nem veszi (sfkgfbAtvett).
window.addEventListener('message', e => {
  if (e.source !== window || !e.data) return;
  if (e.data.sfkgfbInd) { try { chrome.storage.local.set({ sfkgfbAdat: Object.assign({}, e.data.sfkgfbInd, { ido: Date.now(), indul: true }) }); } catch (_) {} }
  if (e.data.sfkgfbAtvett) { try { chrome.storage.local.get('sfkgfbEredmeny').then(r => { if (r.sfkgfbEredmeny && r.sfkgfbEredmeny.ido === e.data.sfkgfbAtvett) chrome.storage.local.remove('sfkgfbEredmeny'); }); } catch (_) {} }
  if (e.data.sfkgfbKer) kgfbAtad();
});
function kgfbAtad() { try { chrome.storage.local.get('sfkgfbEredmeny').then(r => { if (r.sfkgfbEredmeny) window.postMessage({ sfkgfbEredmeny: r.sfkgfbEredmeny }, location.origin); }); } catch (_) {} }
try { chrome.storage.onChanged.addListener((ch, ter) => { if (ter === 'local' && ch.sfkgfbEredmeny && ch.sfkgfbEredmeny.newValue) kgfbAtad(); }); } catch (_) {}
window.addEventListener('load', () => setTimeout(kgfbAtad, 1500));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') kgfbAtad(); });
