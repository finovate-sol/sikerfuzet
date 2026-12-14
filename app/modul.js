// A Sikerfüzet index.html-jéből kiszervezve – a betöltési sorrend az index.html-ben számít.
    import { requireAuth, logout, isConfigured, getCalendarToken, silentCalendarToken, hasAutoConnect, reconnectCalendar, reconnectCalendarTartalek, gcalVisszateresFeldolgoz, disconnectCalendar, gcalTorolEmail, connectTasks, connectCalendarList, getBedolgozas, saveBedolgozas, deleteBedolgozas, getBedSablon, saveBedSablon, getBedVezetoi, saveBedVezetoi, saveEmployeeName, getAppConfig, saveInfoDates, saveAppConfig, getConfigDoc, saveConfigDoc, getRegiSzemUidok, isAdmin, getAllowedUsers, addAllowedUser, removeAllowedUser, getMyTeamInfo, listTeamUsers, setAllowedUser, getTeams, saveTeam, deleteTeam, getTeamAppConfig, getAllEmployees, setEmployeeTorolve, migralCsapat3, csapatIgazitas, setAllowedZarolas, getClientsOf, atadUgyfelek, getStructure, saveStructure, getStructureHonapok, saveStructureHonap, getKarrierLetra, saveKarrierLetraMezok, saveKarrierTerv, getKovQuarter, saveKovQuarter, getClients, addClient, saveClient, deleteClient, addClientVerzio, getClientVerziok, addNaplo, getNaplo, getKuka, addSiker, getSikerekNekem, getSikereim, setSikerLatta, updateSiker, deleteSiker, getEmployees, saveActivityTimer, addActivityNap, addPreziNap, addLapNap, listActivityByCol, getActivityTimer, getAccessMap, getOsszesAccess, setKulsoTagok, getEmployeesByUids, saveAccessMap, isLeaderByAccess, getSubordinateUids, getHaviTerv, saveHaviTerv, getEvesTerv, saveEvesTerv, getPenzugyek, getPenzugyekStrict, savePenzugyek, getPzTranz, getPzTranzStrict, savePzTranz, getEdzesStrict, saveEdzes, stravaHivas, getPGs, addPG, savePG, deletePG, getAkciok, addAkcio, saveAkcio, deleteAkcio, getCelok, saveCelok, getPrivatStrict, savePrivat, deletePrivat, uploadCelKep, deleteCelKep, addCelImage, getCelImage, deleteCelImageDoc, getTaskMeta, saveTaskMeta, getNotes, addNote, saveNote, deleteNote, uploadNoteImage, deleteNoteImage, addNoteImage, getNoteImage, deleteNoteImageDoc, addPzSzamla, getPzSzamla, deletePzSzamla, getOnismeret, deleteOnismeret } from "../auth.js?v=112";
    const DEFAULT_RANKS = { R1:225, R2:425, R3:675, GST:1012 };
    const RANK_ORDER = ["R1","R2","R3","GST"];

    // Híd a klasszikus <script>-hez (a "Ki lesz a következő" oldal ott van definiálva,
    // de a Firestore-t csak ez a modul-script éri el importtal).
    window.sfIsConfigured = isConfigured;
    window.sfGetKovQuarter = getKovQuarter;
    window.sfSaveKovQuarter = saveKovQuarter;
    window.sfGetHaviTerv = getHaviTerv;
    window.sfSaveHaviTerv = saveHaviTerv;
    window.sfGetEvesTerv = getEvesTerv;
    window.sfSaveEvesTerv = saveEvesTerv;
    window.sfGetPenzugyek = getPenzugyek;
    window.sfGetPenzugyekStrict = getPenzugyekStrict;
    window.sfSavePenzugyek = savePenzugyek;
    window.sfGetPzTranz = getPzTranz;
    window.sfGetPzTranzStrict = getPzTranzStrict;
    window.sfSavePzTranz = savePzTranz;
    window.sfNlKep = {
        add: d => addNoteImage({ ...d, ownerUid: (window.sfCurrentUser && window.sfCurrentUser.uid) || "", created: new Date().toISOString() }),
        get: getNoteImage, del: deleteNoteImageDoc,
    };
    window.sfPzSzamla = {
        add: d => addPzSzamla({ ...d, ownerUid: (window.sfCurrentUser && window.sfCurrentUser.uid) || "", created: new Date().toISOString() }),
        get: getPzSzamla, del: deletePzSzamla,
    };
    window.sfGetEdzesStrict = getEdzesStrict;
    window.sfSaveEdzes = saveEdzes;
    window.sfGetPrivatStrict = getPrivatStrict;
    window.sfGetConfigDoc = getConfigDoc; window.sfSaveConfigDoc = saveConfigDoc; window.sfRegiSzemUidok = getRegiSzemUidok;
    window.sfGetOnismeret = getOnismeret;
    window.sfDeleteOnismeret = deleteOnismeret;
    window.sfSavePrivat = savePrivat;
    window.sfDeletePrivat = (uid, k) => deletePrivat(uid, k);   // pl. a Gardrób képei (privat/{uid}_gk_…)
    window.sfStravaHivas = stravaHivas;

    function initials(name, email){
        const src = (name || email || "?").trim();
        const parts = src.split(/\s+/);
        return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || src[0].toUpperCase();
    }

    // Ha a Firebase be van állítva: csak engedélyezett, belépett user maradhat.
    requireAuth((user) => {
        if (!user) return; // demó mód (nincs config)
        // Más felhasználó adatai ne maradjanak a böngészőben: ha itt korábban más volt belépve,
        // a helyben tárolt (nem felhasználóhoz kötött) adatokat töröljük, és újratöltünk.
        try {
            const elozo = localStorage.getItem("sf_uid");
            let idegen = !!(elozo && elozo !== user.uid);
            if (!elozo){
                const reg = JSON.parse(localStorage.getItem("sf_registry") || "[]");
                const tulaj = Array.isArray(reg) ? reg.map(r => r && r.ownerUid).filter(Boolean) : [];
                idegen = tulaj.length > 0 && !tulaj.includes(user.uid);
            }
            if (idegen){
                const marad = new Set(["sf_belepve", "sf_app_icon"]);
                Object.keys(localStorage).filter(k => k.startsWith("sf_") && !marad.has(k)).forEach(k => localStorage.removeItem(k));
                try { Object.keys(sessionStorage).filter(k => k.startsWith("sf_")).forEach(k => sessionStorage.removeItem(k)); } catch(_){}
                localStorage.setItem("sf_uid", user.uid);
                location.reload(); return;
            }
            if (elozo !== user.uid) localStorage.setItem("sf_uid", user.uid);
        } catch(e){ console.warn("Felhasználóváltás-ellenőrzés:", e); }
        const nameEl = document.getElementById("userName");
        const avatarEl = document.getElementById("userAvatar");
        const logoutBtn = document.getElementById("logoutBtn");
        // Az ikonsor mellett csak a keresztnév fér el; a teljes név a buborékban.
        if (nameEl){ const tel = user.displayName || user.email || ""; nameEl.textContent = (user.displayName ? tel.split(/\s+/)[0] : tel.split("@")[0]) || tel; nameEl.title = tel; }
        if (avatarEl) avatarEl.textContent = initials(user.displayName, user.email);
        if (logoutBtn){ logoutBtn.hidden = false; logoutBtn.addEventListener("click", logout); }
        initCalendar();
        window.sfUserName = user.displayName || user.email || "";
        window.sfCurrentUser = { uid: user.uid, email: user.email || "", name: user.displayName || user.email || "" };
        // a vezető által felvitt, még nem látott sikerek: egész képernyős ünneplés (12-kozos-vege.js)
        setTimeout(() => { if (typeof window.sfSikerEllenor === "function") window.sfSikerEllenor(); }, 2500);
        // visszatérés a Google átirányításos naptár-összekötéséből
        gcalVisszateresFeldolgoz().then(r => { if (!r) return; if (r.ok){ silentState = null; initCalendar(); } else alert("Nem sikerült összekötni a naptárat: " + r.hiba); }).catch(() => {});
        setTimeout(() => { try { calFelhoBetolt(); } catch(e){} }, 0);
        window.sfIsAdmin = isAdmin(user); document.body.classList.toggle('sf-adm', !!window.sfIsAdmin);
        // csapat: a belépéskor olvasott allowlist-bejegyzésből (team, szerep: 'admin' = csapat-admin)
        { const ti = getMyTeamInfo(); window.sfTeam = ti.team; window.sfIsTeamAdmin = !!window.sfIsAdmin || ti.szerep === 'admin'; }   // már itt kell (pl. a Pénzügyek kategória-szűrője), nem csak a hozzáférés-térkép után
        getAppConfig().then(cfg => {
            currentConfig = cfg || {};
            window._admCfg = currentConfig;
            // A közös naptárak listája innen jön, a config viszont az első
            // naptár-renderelés UTÁN érkezik meg – ezért itt is feltöltjük.
            renderCalPicker();
            if (calOwnId) initCalendar();
            if (typeof window.sfApplyPageAccess === "function") window.sfApplyPageAccess(cfg && cfg.pageAccess);
            if (typeof window.sfBedMenuBetolt === "function") window.sfBedMenuBetolt();
            if (typeof window.sfLinkekBetolt === "function") window.sfLinkekBetolt();
            if (typeof window.sfSzemCfgBetolt === "function") window.sfSzemCfgBetolt();
            window.sfRankRates = (cfg && cfg.ranks) || DEFAULT_RANKS;
            updateInfoCard((cfg && cfg.infoDates) || []);
            // a Felvételi prezentáció „Mi a következő lépés?” diája ezekből veszi a következő INFO és Starter időpontot
            window.sfInfoIdo = (cfg && cfg.infoIdo) || { tol: '19:00', ig: '21:00' };
            window.sfStarterDatumok = (cfg && Array.isArray(cfg.starterDatumok)) ? cfg.starterDatumok : [];
            updateImportantInfos((cfg && cfg.importantInfos) || []);
            if (typeof window.sfSetInfo === "function") window.sfSetInfo((cfg && cfg.infoParticipants) || []);
            // CAL_STYLES lentebb (Admin → Naptár) definiálja az érvényes kulcsokat –
            // mire ez a callback lefut, a szinkron szkript már inicializálta.
            // Az Apple-stílus bevezetésekor új kulcs (naptarStilus): a korábbi calendarStyle-t
            // nem vesszük át, így mindenkinél az Apple-nézet az alap, amíg az Adminban mást nem választ.
            const cs = (cfg && CAL_STYLES.some(s => s.key === cfg.naptarStilus)) ? cfg.naptarStilus : "apple";
            if (cs !== calStyle){ calStyle = cs; initCalendar(); }
            // Az app-ikon (Admin → Ikon). A fejben lévő szkript a helyi másolatból
            // már beállította valamelyiket; ez a közös, mérvadó értékkel írja felül.
            if (typeof window.sfApplyIconLinks === "function") window.sfApplyIconLinks(cfg && cfg.appIcon);
            if (isAdmin(user)){ setupAdminPanel();
                // csapatok 3. lépés: a régi (csapat nélküli) ügyfelek és munkatársak az alap csapatba – egyszer
                migralCsapat3().then(r => { if(r && !r.kesz) console.info('Csapat-átköltöztetés kész:', r); })
                    // utána: profilok és ügyfelek csapata a belépési lista szerint (áthelyezett / eltávolított munkatársak)
                    .then(() => csapatIgazitas()).then(r => { if(r && r.iras){ console.info('Csapat-igazítás:', r); loadAndDistributeClients().catch(() => {}); } })
                    .catch(e => console.warn('Csapat-átköltöztetés / igazítás sikertelen:', e)); }
            if (typeof window.sfOnConfig === "function") window.sfOnConfig();
        });
        // Vezető-jogosultság megállapítása a megosztott hozzáférés-térképből
        // (Admin → "Hozzáférés" fül) – ez teljesen független a Struktúra rajztól,
        // ami mostantól csak vizuális tervező modul.
        getAccessMap().then(async accessMap => {
            window.sfAccessMap = accessMap;
            window.sfIsAdmin = isAdmin(user);
            // a meghíváskor megadott felettes / szint azoknál, akik azóta beléptek (csak admin / csapat-admin írhatja a térképet)
            if ((window.sfIsAdmin || window.sfIsTeamAdmin) && typeof window.sfFuggoFelettes === "function")
                setTimeout(() => window.sfFuggoFelettes().catch(e => console.warn("Függő felettesek:", e)), 4000);
            // egy oldaljog-hiba se akassza el a vezető-felismerést (szem ikon, Telefonparty, Kiértékelő)
            try { if (typeof window.sfApplyPageAccess === "function") window.sfApplyPageAccess(); } catch(e){ console.warn("Oldaljogok:", e); }
            // Csapatokon átívelő lánc: a más csapatban lévő beosztottak (és az ő csapatuk) is látszanak –
            // attól, hogy valakinek saját csapata van, a felettese továbbra is látja őt és a csapatát.
            // A szerkeszthető (saját csapat) térkép a window.sfAccessMap marad; a láthatóság az összefésültből jön.
            let lathatoMap = accessMap;
            window.sfKulsoTagok = new Map(); window.sfKulsoEmps = []; window.sfKulsoFelettesek = [];
            const diag = window.sfLatDiag = { csapat: getMyTeamInfo().team, sajatTerkep: Object.keys(accessMap || {}).length, hibak: [] };
            try {
                const [o, sajatEmL] = await Promise.all([getOsszesAccess(), getEmployees().catch(e => { diag.hibak.push("saját csapat: " + (e.message || e)); return []; })]), sajatT = getMyTeamInfo().team;
                diag.terkepek = Object.keys(o.maps || {}).length; diag.sajatCsapatTag = (sajatEmL || []).length;
                const sz = lathatoSzamol(user.uid, sajatT, accessMap, new Set((sajatEmL || []).map(e => e.uid)), o.maps || {});
                diag.beosztott = sz.beosztottak.size; diag.masCsapatban = sz.kt.size;
                const valodiT = sz.valodiT, kt = sz.kt; lathatoMap = sz.lathatoMap;
                // a más csapatban lévő felettes(ek) neve a „felettes” kapcsolathoz
                const fel = []; let f = lathatoMap[user.uid], lep = 0;
                while (f && lep < 10 && !fel.includes(f)){ if (valodiT[f] && valodiT[f] !== sajatT) fel.push(f); f = lathatoMap[f]; lep++; }
                setKulsoTagok(kt); window.sfKulsoTagok = kt;
                if (kt.size || fel.length){
                    const em = await getEmployeesByUids([...kt.keys(), ...fel]);
                    em.forEach(e => { e.team = kt.get(e.uid) || valodiT[e.uid] || e.team || "alap"; e.kulso = true; });
                    window.sfKulsoEmps = em.filter(e => kt.has(e.uid));
                    window.sfKulsoFelettesek = em.filter(e => !kt.has(e.uid));
                    diag.masCsapatProfil = window.sfKulsoEmps.length;
                }
            } catch(e){ console.warn("A más csapatban lévő beosztottak betöltése sikertelen:", e); diag.hibak.push("lánc: " + (e.message || e)); }
            window.sfLathatoMap = lathatoMap;
            const leader = isLeaderByAccess(user, lathatoMap);
            window.sfIsLeader = leader;
            window.sfVisibleUids = leader ? getSubordinateUids(user.uid, lathatoMap) : new Set();
            window.sfViewedUid = user.uid;   // alapból a saját nézet
            const nav = document.getElementById("navKiertekelo");
            if (nav) nav.hidden = !leader || !!(window.sfBlockedPages && window.sfBlockedPages.has("kiertekelo"));
            const navTp = document.getElementById("navTelefonparty");
            if (navTp) navTp.hidden = !(leader || window.sfIsAdmin) || !!(window.sfBlockedPages && window.sfBlockedPages.has("telefonparty"));
            // a struktúrában fölöttem és alattam lévők (meghíváskor gyors hozzáadáshoz)
            (async () => { try {
                const emps = (await getEmployees()).concat(window.sfKulsoEmps || [], window.sfKulsoFelettesek || []), byUid = new Map(emps.map(e => [e.uid, e])), kap = [];
                let f = lathatoMap[user.uid], lep = 0; const lat = new Set([user.uid]);
                while (f && !lat.has(f) && lep < 10){ lat.add(f); const e = byUid.get(f); if (e && e.email) kap.push({ uid: f, nev: e.name || e.email, email: e.email, rel: lep === 0 ? "felettes" : "felettes+" }); f = lathatoMap[f]; lep++; }
                getSubordinateUids(user.uid, lathatoMap).forEach(u => { const e = byUid.get(u); if (e && e.email && u !== user.uid) kap.push({ uid: u, nev: e.name || e.email, email: e.email, rel: lathatoMap[u] === user.uid ? "beosztott" : "beosztott+" }); });
                window.sfStrukturaKapcsolatok = kap;
            } catch(e){ window.sfStrukturaKapcsolatok = []; } })();
            // az ügyfelek betöltésének hibája ne vigye el a ránézés-választót (szem ikon) is
            try { await loadAndDistributeClients(); } catch(e){ console.warn("Ügyfelek betöltése:", e); }
            try { if (typeof window.sfTpCiklusEllenoriz === "function") window.sfTpCiklusEllenoriz(); } catch(e){}
            if (leader){
                // a munkatárslista a betöltés közben készül; ha az elakadt, itt pótoljuk
                if (!(window.sfEmployeesList || []).length) try {
                    const sajatEm = await getEmployees(), vanEm = new Set(sajatEm.map(e => e.uid));
                    window.sfEmployeesList = sajatEm.concat((window.sfKulsoEmps || []).filter(e => !vanEm.has(e.uid))).filter(e => e.email)
                        .sort((a, b) => String(a.name || a.email).localeCompare(String(b.name || b.email), "hu"));
                } catch(e){ console.warn("Munkatárslista:", e); diag.hibak.push("munkatárslista: " + (e.message || e)); }
                try { setupViewAsSwitcher(); } catch(e){ diag.hibak.push("választó: " + (e.message || e)); }
            }
            diag.vezeto = leader; diag.lista = (window.sfEmployeesList || []).length; diag.szem = !(document.getElementById("viewAsBtn") || {}).hidden;
            diag.tpTiltva = !!(window.sfBlockedPages && window.sfBlockedPages.has("telefonparty"));
            // ?diag=1 – a munkatárs gépén is látszik, mit számolt az app (képernyőképhez)
            if (/[?&]diag=1/.test(location.search)) {
                const d = document.createElement("div"); d.style.cssText = "position:fixed;left:12px;right:12px;top:12px;z-index:99999;background:#fff;border:2px solid #2f55a4;border-radius:14px;padding:14px 16px;font:14px/1.5 system-ui,sans-serif;color:#1b2a4a;box-shadow:0 10px 30px rgba(0,0,0,.2)";
                const sor = (k, v) => `<div><b>${k}:</b> ${escM(String(v))}</div>`;
                d.innerHTML = `<div style="font-weight:800;margin-bottom:6px">Ránézés – állapot ezen az eszközön</div>`
                    + sor("Csapat", diag.csapat) + sor("Saját csapat felettes-listája", diag.sajatTerkep + " bejegyzés") + sor("Betöltött csapat-listák", diag.terkepek ?? "–")
                    + sor("Saját csapat tagjai", diag.sajatCsapatTag ?? "–") + sor("Beosztottak (lánc)", diag.beosztott ?? "–") + sor("Ebből más csapatban", diag.masCsapatban ?? "–")
                    + sor("Más csapatból betöltött profil", diag.masCsapatProfil ?? 0) + sor("Vezető", diag.vezeto ? "igen" : "nem") + sor("Ránézhető munkatárs", diag.lista)
                    + sor("Szem ikon", diag.szem ? "látszik" : "rejtve") + sor("Telefonparty oldal tiltva", diag.tpTiltva ? "igen" : "nem")
                    + sor("Hibák", diag.hibak.join(" | ") || "nincs") + `<button type="button" style="margin-top:10px;padding:8px 14px;border:0;border-radius:10px;background:#2f55a4;color:#fff;font-weight:700">Bezárás</button>`;
                d.querySelector("button").onclick = () => d.remove(); document.body.appendChild(d);
            }
            // a fő admin minden csapat tagjára ránézhet – a lista csapatonként csoportosítva
            // (csak aki a belépési listán is rajta van – a korábban eltávolítottak nem)
            if (window.sfIsAdmin) Promise.all([getAllEmployees(), getTeams().catch(() => []), listTeamUsers(null).catch(() => null)]).then(([e, t, al]) => {
                const bent = al ? new Map(al.map(u => [u.email, u.team || "alap"])) : null;
                // a csapat a belépési lista szerint (a profilban tárolt érték lehet még régi)
                window.sfAdminMindenki = (e || []).filter(x => x.email && (!bent || bent.has(String(x.email).toLowerCase())))
                    .map(x => bent ? Object.assign({}, x, { team: bent.get(String(x.email).toLowerCase()) }) : x);
                window.sfAdminCsapatok = t || []; setupViewAsSwitcher(); }).catch(() => {});
        }).catch(e => { console.warn("Vezető-felismerés:", e);
            if (/[?&]diag=1/.test(location.search)) alert("Ránézés – a vezető-felismerés megszakadt: " + (e && e.message || e)); });
    });
    let currentConfig = {};

    // ===== MEGOSZTOTT ÜGYFÉLLISTA (Firestore) =====
    // A munkatárs csak a saját (ownerUid) ügyfeleit látja; a vezető/admin mindet.
    // window.sfAllClients mindig a leader/admin-nézetnek megfelelő, szűretlen listát
    // tartja (a Kiértékelő telefon oldal ebből dolgozik).
    async function loadAndDistributeClients(){
        const cu = window.sfCurrentUser;
        if (!cu) return;
        let list = [];
        if (isConfigured){
            list = await getClients();
            // Egyszeri migráció: a korábban csak ebben a böngészőben létező
            // ügyféllista átvitele a közös Firestore-ba, ennek a felhasználónak
            // a nevén – hogy a korábbi (helyi) munka ne vesszen el.
            if (!store.load("sf_registry_migrated", false)){
                const legacy = store.load("sf_registry", []);
                for (const r of (legacy || [])){
                    if (r.id) continue;
                    const payload = Object.assign({}, r, { ownerUid: cu.uid, ownerEmail: cu.email, ownerName: cu.name });
                    delete payload.id;
                    try { const id = await addClient(payload); list.push(Object.assign({ id }, payload)); }
                    catch(e){ console.warn("Ügyfél migrálása sikertelen:", e); }
                }
                store.save("sf_registry_migrated", true);
            }
        } else {
            list = store.load("sf_registry", []);
        }
        window.sfAllClients = list;
        // A "Kezelő" oszlop áthelyezés-választójához: csak vezetőnek kell,
        // a teljes (valaha bejelentkezett) munkatárslista.
        if (isConfigured && window.sfIsLeader){
            try {
                const sajatEm = await getEmployees(), vanEm = new Set(sajatEm.map(e => e.uid));
                window.sfEmployeesList = sajatEm.concat((window.sfKulsoEmps || []).filter(e => !vanEm.has(e.uid)))
                    .filter(e => e.email)
                    .sort((a,b) => String(a.name||a.email).localeCompare(String(b.name||b.email), "hu"));
            } catch(e){ window.sfEmployeesList = []; }
        }
        // "Ránézés" (view-as): mindenki – vezető is – alapból csakis a saját
        // ügyfeleit látja itt; egy beosztott adatait kizárólag a "ránézés" váltón
        // keresztül, egyszerre egyet. A teljes, szűretlen csapat-rálátás külön,
        // a Kiértékelő telefon oldalon él (window.sfAllClients-ből dolgozik).
        const viewedUid = window.sfViewedUid || cu.uid;
        let visible = list.filter(c => c.ownerUid === viewedUid);
        const vCs = sfNezettCsapat();
        if (isConfigured && vCs !== (window.sfTeam || "alap")){ try { visible = (await getClientsOf(viewedUid, vCs)).filter(c => !c.torolve); } catch(e){ console.warn("A ránézett munkatárs ügyfelei:", e); } }
        // a mostani (mentett) állapot a verziózás alapja: a következő módosításnál ehhez hasonlítunk
        if (typeof window.sfVedelemAlap === "function") window.sfVedelemAlap(list.concat(visible));
        if (typeof window.sfSetRegistry === "function") window.sfSetRegistry(visible);
        // A bal menü "új jegyzet" számlálói a teljes (látható) listából dolgoznak,
        // nem csak a most megnyitott munkatárséból.
        if (typeof window.sfRefreshCliBadges === "function") window.sfRefreshCliBadges();
    }
    window.sfShowUgyfelek = function(){ loadAndDistributeClients(); };
    // a ránézett munkatárs csapata (a fő admin más csapat tagjára is ránézhet)
    function sfNezettCsapat(){
        const cu = window.sfCurrentUser, v = window.sfViewedUid;
        if (cu && v && v !== cu.uid && window.sfKulsoTagok && window.sfKulsoTagok.has(v)) return window.sfKulsoTagok.get(v);
        if (!window.sfIsAdmin || !cu || !v || v === cu.uid) return window.sfTeam || "alap";
        const e = (window.sfAdminMindenki || []).find(x => x.uid === v);
        return (e && e.team) || window.sfTeam || "alap";
    }
    window.sfAddClient = function(data){
        if (!isConfigured) return Promise.resolve(null);
        // új bejegyzés a gazdája csapatába (más csapat tagjára ránézve az övébe)
        if (data && !data.team && sfNezettCsapat() !== (window.sfTeam || "alap")) data = Object.assign({}, data, { team: sfNezettCsapat() });
        return addClient(data).catch(e => { console.warn("Ügyfél mentése sikertelen:", e); return null; });
    };
    // Mentés előtt az adatvédelem (09-ugyfelek.js: sfVedelemMentes) eldönti, kell-e verziót és naplóbejegyzést írni.
    window.sfSaveClient = function(id, data){
        if (!isConfigured) return;
        try { if (typeof window.sfVedelemMentes === "function") window.sfVedelemMentes(id, data); } catch(e){ console.warn("Verziózás kimaradt:", e); }
        saveClient(id, data).catch(e => { console.warn("Ügyfél mentése sikertelen:", e); sfMentHiba("Az ügyfél mentése nem sikerült: " + ((e && e.message) || e)); });
    };
    // megvárható változat (az importnál kell, hogy tudjuk, sikerült-e)
    window.sfSaveClientAsync = (id, data) => { if (!isConfigured) return Promise.resolve();
        try { if (typeof window.sfVedelemMentes === "function") window.sfVedelemMentes(id, data); } catch(e){}
        return saveClient(id, data); };
    // „Törlés” = Kukába tétel: az adat megmarad, a vezető visszaállíthatja; véglegesen csak az admin törölhet (sfVeglegesTorles)
    window.sfDeleteClient = function(id){
        if (!isConfigured) return;
        if (typeof window.sfKukaba === "function") return window.sfKukaba(id);
        sfMentHiba("A törlés most nem érhető el – frissítsd az oldalt.");
    };
    window.sfVeglegesTorles = id => isConfigured ? deleteClient(id) : Promise.resolve();
    window.sfAddClientVerzio = d => isConfigured ? addClientVerzio(d) : Promise.resolve(null);
    window.sfGetClientVerziok = (id, team) => isConfigured ? getClientVerziok(id, team) : Promise.resolve([]);
    window.sfAddNaplo = d => isConfigured ? addNaplo(d) : Promise.resolve(null);
    window.sfGetNaplo = (napok, team) => isConfigured ? getNaplo(napok, team) : Promise.resolve([]);
    window.sfGetKuka = team => isConfigured ? getKuka(team) : Promise.resolve([]);
    // Sikerek (egész képernyős ünneplés) – a felület a 12-kozos-vege.js-ben (sfSikerekPanel, sfUnnepel)
    window.sfAddSiker = d => isConfigured ? addSiker(d) : Promise.resolve(null);
    window.sfGetSikerekNekem = uid => isConfigured ? getSikerekNekem(uid) : Promise.resolve([]);
    window.sfGetSikereim = uid => isConfigured ? getSikereim(uid) : Promise.resolve([]);
    window.sfSikerLatta = id => isConfigured ? setSikerLatta(id) : Promise.resolve();
    window.sfUpdateSiker = (id, m) => isConfigured ? updateSiker(id, m) : Promise.resolve();
    window.sfDeleteSiker = id => isConfigured ? deleteSiker(id) : Promise.resolve();
    window.sfSaveClientNyers = (id, data) => isConfigured ? saveClient(id, data) : Promise.resolve();
    // Az "INFO résztvevők" megosztott lista mentése a felhőbe (config/app.infoParticipants).
    window.sfSaveInfoParticipants = function(list){
        if (!isConfigured) return;
        saveAppConfig({ infoParticipants: list || [] }).catch(e => console.warn("INFO résztvevők mentése sikertelen:", e));
    };
    window.sfAktivitasKuld = function(ho, nap, d){
        const owner = window.sfCurrentUser;
        if (!isConfigured || !owner || !owner.uid) return Promise.reject(new Error("nincs belépve"));
        return addActivityNap(owner.uid, owner.name || owner.email || "", ho, nap, d);
    };
    // Telefonparty: a csapat ügyfeleinek friss állapota (a 3-2-1 eredményei) – csak ehhez az oldalhoz, a többi lista érintetlen
    // Telefonparty eredmények: heti pillanatképek a vezető saját dokumentumában (activity_timers/{uid}_tp_{év})
    window.sfTpEredMent = function(ev, het, adat){ const u = window.sfCurrentUser; if (!isConfigured || !u || !u.uid) return Promise.resolve();
        return saveActivityTimer(`${u.uid}_tp_${ev}`, { uid: u.uid, col: "tp", period: String(ev), hetek: { [het]: adat }, updatedAt: Date.now() }); };
    window.sfTpEredOlvas = function(ev){ const u = window.sfCurrentUser; return isConfigured && u && u.uid ? getActivityTimer(`${u.uid}_tp_${ev}`) : Promise.resolve(null); };
    window.sfTpCsapatTolt = async function(){ if (isConfigured) window.sfTpCsapat = await getClients(); };
    window.sfLapKuld = function(ho, nap, d){
        const owner = window.sfCurrentUser;
        if (!isConfigured || !owner || !owner.uid) return Promise.reject(new Error("nincs belépve"));
        return addLapNap(owner.uid, owner.name || owner.email || "", ho, nap, d);
    };
    window.sfPreziKuld = function(ho, nap, kulcs, nev, darab, sec){
        const owner = window.sfCurrentUser;
        if (!isConfigured || !owner || !owner.uid) return Promise.reject(new Error("nincs belépve"));
        return addPreziNap(owner.uid, owner.name || owner.email || "", ho, nap, kulcs, nev, darab, sec);
    };
    // Tervezet-jóváhagyás: írás a saját kulcs alá (a szabály csak a gazdát engedi), lista típus szerint
    window.sfTvjIr = function(kulcs, adat){ const u = window.sfCurrentUser; if (!isConfigured || !u || !u.uid) return Promise.reject(new Error("nincs belépve"));
        return saveActivityTimer(u.uid + "_" + kulcs, Object.assign({ uid: u.uid }, adat)); };
    window.sfTvjLista = function(col){ return isConfigured ? listActivityByCol(col) : Promise.resolve([]); };
    window.sfAktivitasOlvas = function(key){ return isConfigured ? getActivityTimer(key) : Promise.resolve(null); };
    // Statisztika: a saját naptár és telefonparty havi pillanatképe a vezetőnek (activity_timers/{uid}_stat_{YYYY-MM})
    window.sfStatIr = function(ho, adat){ const u = window.sfCurrentUser; if (!isConfigured || !u || !u.uid) return Promise.resolve();
        return saveActivityTimer(`${u.uid}_stat_${ho}`, Object.assign({ uid: u.uid, name: u.name || "", col: "stat", period: ho, updatedAt: Date.now() }, adat)); };
    // Elemzőfüzet → Következő lépések: a tanácsadás a fő naptárba („Név (TA)”). Van id-val frissít, ha az esemény már nincs meg, újat ír.
    window.sfTaNaptarba = async function({ nev, start, perc, hely, id }){
        if (!getCalendarToken() && !(await silentOnce())) throw new Error("A naptár nincs összekötve.");
        const summary = `${nev || "Ügyfél"} (TA)`, tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Budapest";
        if (id){
            // a fő naptárban frissítjük (oda írtuk), nem az éppen aktív naptárban
            const patch = { summary, location: hely || "", start: { dateTime: localIso(start), timeZone: tz }, end: { dateTime: localIso(new Date(start.getTime() + (perc || 60) * 60000)), timeZone: tz } };
            const hiv = tok => fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events/" + encodeURIComponent(id),
                { method: "PATCH", headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" }, body: JSON.stringify(patch) });
            let res = await hiv(getCalendarToken() || await silentOnce());
            if (res.status === 401 || res.status === 403) res = await hiv(await reconnectCalendar());
            if (res.ok){ try { calCacheEsemeny(await res.json(), { calId: null }); } catch(_){} return id; }
            if (res.status !== 404 && res.status !== 410) throw await apiError(res, "Naptár-frissítés hiba");
        }
        const ev = await createCalendarEvent({ summary, location: hely || "", colorId: "2", start, durationMin: perc || 60, calId: "primary" });
        return ev && ev.id;
    };
    window.sfSaveTimer = function(col, periodKey, seconds){
        if (!isConfigured) return;
        const owner = (typeof window.sfCurrentUser === 'object' && window.sfCurrentUser) || {};
        if (!owner.uid) return;
        const key = `${owner.uid}_${col}_${periodKey}`;
        saveActivityTimer(key, { uid: owner.uid, name: owner.name || owner.email || '', col, period: periodKey, seconds, updatedAt: Date.now() })
            .catch(e => console.warn("Számláló mentése sikertelen:", e));
    };

    // ===== "RÁNÉZÉS" (view-as): vezető átválthat egy beosztottja nézetére =====
    // Csak azokra a modulokra terjed ki, amik ténylegesen elérhetők ehhez:
    // ügyfelek (Firestore), Havi/Éves terv (Firestore), Naptár (ha a munkatárs
    // valóban megosztotta Google Naptárát a vezető fiókjával). A PG Modul
    // (Google Tasks) nem támogat fiókok közötti megosztást, ott letiltjuk.
    // Csapatokon átívelő láthatóság: kiket lát (ránézésben) a uid. Egy uid több csapat térképében is kulcs lehet
    // (pl. áthelyezés után a régi csapat térképében bent maradt bejegyzés) – a felettesét mindig a valódi csapata
    // térképéből vesszük: aki a saját csapat profiljai között van, annak a saját térképből, a többieknek egy másikéból.
    // maps: { csapat: { uid: felettes } }, sajatMap: a saját csapat (szerkeszthető) térképe, sajatEm: a saját csapat uid-jai.
    function lathatoSzamol(uid, sajatT, sajatMap, sajatEm, maps){
        const valodiT = {};
        Object.entries(maps || {}).forEach(([t, m]) => Object.keys(m || {}).forEach(u => {
            if (sajatEm.has(u)) { if (t === sajatT || !valodiT[u]) valodiT[u] = t; }
            else if (t !== sajatT || !valodiT[u]) valodiT[u] = t; }));
        Object.keys(sajatMap || {}).forEach(u => { if (!valodiT[u]) valodiT[u] = sajatT; });
        const lathatoMap = {};
        Object.entries(valodiT).forEach(([u, t]) => { const v = t === sajatT ? (sajatMap || {})[u] : ((maps || {})[t] || {})[u]; if (v) lathatoMap[u] = v; });
        const kt = new Map();
        getSubordinateUids(uid, lathatoMap).forEach(u => { const t = valodiT[u]; if (t && t !== sajatT) kt.set(u, t); });
        return { valodiT, lathatoMap, kt, beosztottak: getSubordinateUids(uid, lathatoMap) };
    }
    function setupViewAsSwitcher(){
        const wrap = document.getElementById("sidebarViewAs");
        const lista = document.getElementById("viewAsLista");
        const btn = document.getElementById("viewAsBtn");
        if (!wrap || !lista || !btn) return;
        // Admin bárkire ránézhet; egyéb vezetők csak a hozzáférés-térkép szerinti beosztottjaikra.
        const forras = (window.sfIsAdmin && window.sfAdminMindenki) ? window.sfAdminMindenki : (window.sfEmployeesList || []);
        const employees = forras.filter(e =>
            e.uid !== window.sfCurrentUser.uid && (window.sfIsAdmin || (window.sfVisibleUids && window.sfVisibleUids.has(e.uid))));
        if (!employees.length) return;   // nincs (még) beosztott – nincs mit váltani
        // a többi oldal (Telefonparty, Feladatok MT-listája) csak a saját csapat tagjait kapja;
        // a fő admin más csapatra is ránézhet – a ránézett munkatárs adatai a sfViewAsMind-ből
        window.sfViewAsMind = employees;
        // a más csapatban lévő saját beosztottak (csapaton átívelő felettesi lánc) ide is bekerülnek
        window.sfViewAsEmployees = employees.filter(e => (e.team || "alap") === (window.sfTeam || "alap") || (window.sfKulsoTagok && window.sfKulsoTagok.has(e.uid)));
        btn.hidden = false;
        // A lábléc szem-ikonja nyitja a listát. Ha valaki más nézetét nézed,
        // a szem borostyánszínű (és a buborékja megmondja, kiét) – így nem
        // felejted el, hogy nem a saját adataidat látod. Ez a függvény minden
        // bejelentkezés-ellenőrzéskor lefut; ilyenkor a saját nézet áll vissza
        // (sfViewedUid = user.uid a hívás előtt), ezért mindent újrarajzolunk.
        const own = window.sfCurrentUser.uid;
        const monogram = e => initials(e.name, e.email);
        const rajz = () => {
            const cur = window.sfViewedUid || own;
            const sor = (uid, nev, mono) => `<button type="button" class="viewas-elem${cur === uid ? " on" : ""}" data-viewas="${uid}">
                <i>${escM(mono)}</i><span>${escM(nev)}</span>${cur === uid ? "<b>✓</b>" : ""}</button>`;
            // a fő adminnál csapatonként (a saját csapat elöl), ha több csapat van
            const sajatCs = window.sfTeam || "alap", csNev = id => ((window.sfAdminCsapatok || []).find(t => t.id === id) || {}).nev || (id === "alap" ? "Alap csapat" : id);
            const csl = [...new Set(employees.map(e => e.team || "alap"))].sort((a, b) => (b === sajatCs) - (a === sajatCs) || csNev(a).localeCompare(csNev(b), "hu"));
            const nevSor = (a, b) => String(a.name || a.email).localeCompare(String(b.name || b.email), "hu");
            lista.innerHTML = sor(own, "Saját nézet", initials(window.sfCurrentUser.name, window.sfCurrentUser.email))
                + (window.sfIsAdmin && csl.length > 1
                    ? csl.map(id => `<div class="viewas-csop">${escM(csNev(id))}</div>` + employees.filter(e => (e.team || "alap") === id).sort(nevSor).map(e => sor(e.uid, e.name || e.email || "", monogram(e))).join("")).join("")
                    : employees.map(e => sor(e.uid, e.name || e.email || "", monogram(e))).join(""));
            const mas = employees.find(e => e.uid === cur);
            btn.classList.toggle("mas", !!mas);
            btn.title = mas ? `${mas.name || mas.email} nézete – kattints a váltáshoz` : "Nézet";
        };
        const nyit = open => { wrap.hidden = !open; btn.setAttribute("aria-expanded", open ? "true" : "false"); };
        // A hozzáférés (melyik oldalt látja) csapatonként van tárolva: ránézéskor a munkatárs SAJÁT csapatának
        // beállítását kell alkalmazni (pl. amit a csapatvezetője adott neki), nem a nézőét.
        const nezettHozz = async uid => {
            window.sfNezettAccess = null;
            const e = uid && uid !== own && employees.find(x => x.uid === uid);
            const t = e && (e.team || "alap");
            if (e && t !== (window.sfTeam || "alap")){
                try { const c = await getTeamAppConfig(t); if ((window.sfViewedUid || own) === uid) window.sfNezettAccess = { uid, map: (c && c.pageAccess) || {} }; }
                catch(err){ console.warn("A munkatárs csapatának hozzáférés-beállítása nem olvasható:", err); }
            }
            if (typeof window.sfApplyPageAccess === "function") window.sfApplyPageAccess();
        };
        const applyView = (uid) => {
            // a SZEM privát: ott nincs ránézés, csak a saját nézet
            if (uid && window.sfTer === 'priv') uid = '';
            window.sfViewedUid = uid || own;
            rajz(); nyit(false);
            loadAndDistributeClients();
            if (typeof window.sfOnViewSwitch === "function") window.sfOnViewSwitch();
            nezettHozz(window.sfViewedUid);
            if (typeof window.sfMai === "function") window.sfMai();
            if (typeof window.sfSbFd === "function") window.sfSbFd();
            initCalendar();
        };
        window.sfViewAsSajat = () => { if ((window.sfViewedUid || own) !== own) applyView(''); };
        // a Kiértékelő telefon oldalról: egy munkatárs ügyfelének adatlapjához előbb az ő nézetére váltunk (megvárva a betöltést)
        window.sfViewAsUid = async uid => {
            if (uid && !employees.some(e => e.uid === uid)) throw new Error("Ennek a munkatársnak a nézete nem érhető el.");
            window.sfViewedUid = uid || own; rajz(); nyit(false);
            await loadAndDistributeClients();
            if (typeof window.sfOnViewSwitch === "function") window.sfOnViewSwitch();
            nezettHozz(window.sfViewedUid);
            if (typeof window.sfMai === "function") window.sfMai();
            if (typeof window.sfSbFd === "function") window.sfSbFd();
            initCalendar();
        };
        rajz(); nyit(false);
        // Újrahíváskor a kezelők is cserélődnek (onclick, ill. a korábbi levétele),
        // hogy mindig a friss munkatárslistával dolgozzanak.
        btn.onclick = e => { e.stopPropagation(); nyit(wrap.hidden); };
        lista.onclick = e => {
            const b = e.target.closest("[data-viewas]"); if (!b) return;
            applyView(b.dataset.viewas === own ? "" : b.dataset.viewas);
        };
        if (window.__viewAsKint){ document.removeEventListener("click", window.__viewAsKint); document.removeEventListener("keydown", window.__viewAsKint); }
        window.__viewAsKint = e => {
            if (wrap.hidden) return;
            if (e.type === "click" && !wrap.contains(e.target)) nyit(false);
            if (e.type === "keydown" && e.key === "Escape"){ nyit(false); btn.focus(); }
        };
        document.addEventListener("click", window.__viewAsKint);
        document.addEventListener("keydown", window.__viewAsKint);
    }

    const KT_ARCH_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8M10 12h4"/></svg>';
    // ===== KIÉRTÉKELŐ TELEFON (csak vezetőknek/adminnak) =====
    // Az elvégzett hívások archívumba kerülnek: a listán csak a nyitott kérések
    // maradnak. Nem néma elrejtés – a lista fölött mindig ott a darabszám és a
    // "Megmutatom" gomb (ugyanaz a minta, mint a 10 perces archiválásánál).
    // A lista a 10 perces füzet kártyasoros táblázatának mintájára épül: avatar + név, kis címkés
    // mezők, és a sorra kattintva az ügyfél adatlapja nyílik (a 10 perces füzetben, a Kiértékelő fülön).
    // Az eredmény rögzítése a sor „Eredmény” gombjával lenyíló részben történik.
    let ktSzuro = "nyitott", ktKeres = "";
    const ktNyitott = new Set();
    const KT_CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
    const KT_KERESO = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
    const ktNorm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    // Ügyfél adatlapja: ha másik munkatársé, előbb az ő nézetére váltunk (ránézés), aztán a 10 perces füzetben kinyitjuk.
    // (a Csapatterv ügyfél-ablakából is: sfUgyfelAdatlap(id, 'adatok'))
    window.sfKtAdatlap = (cid) => window.sfUgyfelAdatlap(cid, "kiertekelo");
    window.sfUgyfelAdatlap = async function(cid, ful){
        const c = (window.sfAllClients || []).find(x => x.id === cid);
        const own = window.sfCurrentUser && window.sfCurrentUser.uid;
        const cel = c && c.ownerUid;
        if (cel && cel !== (window.sfViewedUid || own)){
            if (typeof window.sfViewAsUid !== "function"){ alert("Ennek az ügyfélnek az adatlapját a Nézet (ránézés) váltóval, a munkatárs nézetében tudod megnyitni."); return; }
            await window.sfViewAsUid(cel === own ? "" : cel);
        }
        const idx = registry.findIndex(r => r && r.id === cid);
        if (idx < 0){ alert("Az ügyfél adatlapja nem érhető el (lehet, hogy azóta törölték vagy átkerült)."); return; }
        if (typeof regSorNyit === "function") regSorNyit(idx, ful || "adatok");
    };
    async function renderKiertekeloPage(){
        const body = document.getElementById("kiertekeloBody");
        if (!body) return;
        if (!window.sfIsLeader){
            body.innerHTML = `<div class="card"><div class="card-body" style="padding:40px 20px;text-align:center;color:var(--muted);">Ehhez az oldalhoz nincs jogosultságod.</div></div>`;
            return;
        }
        if (!body.querySelector(".kt-rows")) body.innerHTML = '<div class="card pg-loading">Kiértékelő telefonok betöltése…</div>';
        const list = isConfigured ? await getClients() : store.load("sf_registry", []);
        window.sfAllClients = list;
        if (typeof window.sfRefreshCliBadges === "function") window.sfRefreshCliBadges();   // a menü számlálója is frissül
        // a munkatárs által kézzel (utólag) elvégzettnek jelölt, kérés nélküli telefonok nem a vezető listájába valók
        const all = list.filter(c => c.kiertekelo && c.kiertekelo.status !== 'nem_kell' && !(c.kiertekelo.kezi && !c.kiertekelo.advisor && !c.kiertekelo.topic && c.kiertekelo.status === 'elvegezve'));
        const kesz = c => c.kiertekelo.status === "elvegezve";
        const doneN = all.filter(kesz).length, openN = all.length - doneN;
        const kulcs = c => ktNorm([c.kiertekelo.name, c.name, c.ownerName, c.munkatars, c.kiertekelo.advisor, c.kiertekelo.topic, c.kiertekelo.contact].join(" "));
        const szo = ktNorm(ktKeres).split(/\s+/).filter(Boolean);
        const requests = all.filter(c => (ktSzuro === "mind" || (ktSzuro === "kesz") === kesz(c)) && szo.every(s => kulcs(c).includes(s)));
        // nyitottak elöl, azon belül a legkorábbi időpont elöl
        requests.sort((a, b) => (kesz(a) - kesz(b)) || String(a.kiertekelo.date || "9").localeCompare(String(b.kiertekelo.date || "9")));
        const ido = d => { if (!d) return ""; const x = new Date(d); return isNaN(x) ? String(d).replace("T", " ") : x.toLocaleString("hu-HU", { month: "short", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit" }); };
        const mezo = (cim, ert, extra) => `<div class="rc-mezo${extra ? " " + extra : ""}"><small>${cim}</small><span class="kt-ert${ert ? "" : " ures"}">${ert || "—"}</span></div>`;
        const rowHtml = c => {
            const k = c.kiertekelo, er = k.eredmeny || {}, isDone = kesz(c), open = ktNyitott.has(c.id);
            const nev = k.name || c.name || "";
            const ac = nev ? avatarColor(nev) : null;
            const tel = String(k.contact || "").replace(/[^\d+]/g, "");
            return `<div class="rc kt-rc${open ? " open" : ""}${isDone ? " kesz" : ""}" data-ktadatlap="${escM(c.id)}" data-cid="${escM(c.id)}">
                <div class="rc-line">
                    <div class="reg-person">
                        <span class="reg-avatar${nev ? "" : " empty"}"${ac ? ` style="background:${ac.bg};color:${ac.fg};"` : ""}>${nev ? escM(regInitials(nev)) : "?"}${isDone ? '<i class="reg-av-pipa" title="Kiértékelő telefon elvégezve">✓</i>' : ""}</span>
                        <div class="reg-person-meta">
                            <div class="reg-name-cell"><button type="button" class="reg-name${nev ? "" : " empty"}" title="Az ügyfél adatlapja">${nev ? escM(nev) : "Nincs név megadva"}</button></div>
                            <div class="kt-alsor">${escM(ido(k.date) || "nincs időpont")}</div>
                        </div>
                    </div>
                    ${mezo("Munkatárs", escM(c.ownerName || c.munkatars || ""))}
                    ${mezo("Tanácsadó", escM(k.advisor || ""))}
                    <div class="rc-mezo"><small>Elérhetőség</small>${tel.length >= 6 ? `<a class="kt-ert kt-tel" href="tel:${escM(tel)}">${escM(k.contact)}</a>` : `<span class="kt-ert${k.contact ? "" : " ures"}">${escM(k.contact || "—")}</span>`}</div>
                    ${mezo("Téma", escM(k.topic || ""))}
                    ${mezo("Összeg", escM(k.amount || ""))}
                    <div class="rc-mezo"><small>Állapot</small><span class="kt-status-badge${isDone ? " done" : ""}">${isDone ? "Elvégezve" : "Függő"}</span></div>
                    <button type="button" class="btn kt-eredm-gomb${open ? " on" : ""}" data-kteredm="${escM(c.id)}" aria-expanded="${open}" title="A kiértékelő telefon eredményének rögzítése">${er.at ? "Eredmény ✓" : "Eredmény"}<i>${KT_CHEV}</i></button>
                </div>
                ${open ? `<div class="kt-result">
                    ${k.other ? `<div class="kt-egyeb"><label>Egyéb (a munkatárstól)</label><p>${escM(k.other)}</p></div>` : ""}
                    <div class="kt-result-title">Kiértékelő telefon eredménye</div>
                    <div class="kt-result-grid">
                        <label>Értékelés<input class="kt-inp" data-kf="pont" value="${escM(er.pont || "")}" placeholder="pl. 10/9"></label>
                        <label>Téma<input class="kt-inp" data-kf="tema" value="${escM(er.tema || "")}" placeholder="miről volt szó valójában"></label>
                        <label>Összeg<input class="kt-inp" data-kf="osszeg" value="${escM(er.osszeg || "")}" placeholder="pl. 100e"></label>
                    </div>
                    <label class="kt-fb-label">Megjegyzés a munkatársnak</label>
                    <textarea class="kt-feedback-inp" data-kf="feedback" rows="2" placeholder="Amit ezen felül tudnia kell…">${escM(k.feedback || "")}</textarea>
                    <div class="kt-result-lab">
                        <label class="kt-allapot">Állapot<select class="kt-status-sel" data-kf="status">
                            <option value="fuggo"${!isDone ? " selected" : ""}>Függő</option>
                            <option value="elvegezve"${isDone ? " selected" : ""}>Elvégezve</option>
                        </select></label>
                        ${er.at ? `<div class="kt-result-meta">Rögzítve: ${escM(ktDateLabel(er.at))}${er.byName ? " · " + escM(er.byName) : ""}</div>` : ""}
                        <button type="button" class="btn primary kt-save-btn">Mentés</button>
                    </div>
                </div>` : ""}
            </div>`;
        };
        const ures = szo.length ? `Nincs találat erre: „${escM(ktKeres.trim())}”.`
            : ktSzuro === "nyitott" ? (doneN ? "Nincs nyitott kiértékelő telefon kérés – minden elvégzett." : "Nincs kiértékelő telefon kérés.")
            : ktSzuro === "kesz" ? "Még nincs elvégzett kiértékelő telefon." : "Nincs kiértékelő telefon kérés.";
        const rows = requests.map(rowHtml).join("") || `<div class="rc-empty">${ures}</div>`;
        const ful = (k, n, db) => `<button type="button" role="tab" data-ktszuro="${k}" class="${ktSzuro === k ? "on" : ""}" aria-selected="${ktSzuro === k}">${n}${db != null ? ` <span class="kt-db">${db}</span>` : ""}</button>`;
        const sor = body.querySelector(".kt-rows .rc-body");
        if (sor){
            // csak a lista frissül – a keresőmező (és benne a kurzor) a helyén marad
            sor.innerHTML = rows;
            const seg = body.querySelector(".kt-bar .sf-seg"); if (seg) seg.innerHTML = ful("nyitott", "Nyitott", openN) + ful("kesz", "Elvégzett", doneN) + ful("mind", "Mind");
        } else {
            body.innerHTML = `<div class="card reg-bar kt-bar">
                    <h2 title="A „Portálon fent” jelölésnél rögzített kérések – itt adható rájuk visszajelzés">Kiértékelő telefon</h2>
                    <div class="reg-search">${KT_KERESO}<input type="text" id="ktKeres" placeholder="Keresés: ügyfél, munkatárs, tanácsadó, téma…" value="${escM(ktKeres)}" autocomplete="off"></div>
                    <div class="reg-tools"><div class="sf-seg" role="tablist">${ful("nyitott", "Nyitott", openN) + ful("kesz", "Elvégzett", doneN) + ful("mind", "Mind")}</div></div>
                </div>
                <div class="rc-wrap"><div class="rc-rows kt-rows"><div class="rc-body">${rows}</div></div></div>`;
            const inp = body.querySelector("#ktKeres");
            inp.addEventListener("input", () => { ktKeres = inp.value; clearTimeout(window.__ktT); window.__ktT = setTimeout(renderKiertekeloPage, 150); });
            if (!body.dataset.ktkot){ body.dataset.ktkot = "1"; body.addEventListener("click", ktKattintas); }
        }
    }
    // A lista kattintásai (egyszer kötve a body-ra): szűrő, Eredmény lenyitása, mentés, különben az adatlap.
    async function ktKattintas(e){
        const body = document.getElementById("kiertekeloBody");
        const sz = e.target.closest("[data-ktszuro]");
        if (sz){ ktSzuro = sz.dataset.ktszuro; renderKiertekeloPage(); return; }
        const eg = e.target.closest("[data-kteredm]");
        if (eg){ const id = eg.dataset.kteredm; ktNyitott.has(id) ? ktNyitott.delete(id) : ktNyitott.add(id); renderKiertekeloPage(); return; }
        const saveBtn = e.target.closest(".kt-save-btn");
        if (saveBtn){ await ktMent(saveBtn.closest(".kt-rc"), saveBtn); return; }
        if (e.target.closest(".kt-result, a, input, select, textarea")) return;
        const sorEl = e.target.closest("[data-ktadatlap]");
        if (sorEl && body.contains(sorEl)) window.sfKtAdatlap(sorEl.dataset.ktadatlap);
    }
    async function ktMent(rowEl, saveBtn){
        if (!rowEl) return;
        const cid = rowEl.dataset.cid;
        const client = (window.sfAllClients || []).find(c => c.id === cid);
        if (!client) return;
        const val = f => (rowEl.querySelector(`[data-kf="${f}"]`) || {}).value || '';
        const status = val('status') || 'fuggo', feedback = val('feedback').trim();
        const pont = val('pont').trim(), tema = val('tema').trim(), osszeg = val('osszeg').trim();
        // A vezető eredménye külön blokk: a munkatárs által beküldött
        // Téma/Összeg megmarad, mellette látszik, mit derített ki a hívás.
        const prev = (client.kiertekelo && client.kiertekelo.eredmeny) || {};
        const filled = !!(pont || tema || osszeg);
        const changed = pont !== (prev.pont||'') || tema !== (prev.tema||'') || osszeg !== (prev.osszeg||'');
        const eredmeny = filled
            ? { pont, tema, osszeg,
                at: (changed || !prev.at) ? new Date().toISOString() : prev.at,
                byName: (window.sfCurrentUser && (window.sfCurrentUser.name || window.sfCurrentUser.email)) || '' }
            : {};
        client.kiertekelo = Object.assign({}, client.kiertekelo, { status, feedback, eredmeny });
        saveBtn.disabled = true; saveBtn.textContent = "Mentés…";
        try {
            if (isConfigured) await saveClient(cid, { kiertekelo: client.kiertekelo });
            const ri = registry.findIndex(r => r && r.id === cid); if (ri >= 0) registry[ri].kiertekelo = client.kiertekelo;
            saveBtn.textContent = "Mentve ✓";
            // mentés után a sor becsukódik; „Elvégezve”-re állítva átkerül az Elvégzett fülre
            setTimeout(() => { ktNyitott.delete(cid); renderKiertekeloPage(); }, 700);
        } catch(e){
            alert("Mentés sikertelen: " + (e.message || e));
            saveBtn.disabled = false; saveBtn.textContent = "Mentés";
        }
    }
    window.sfShowKiertekelo = function(){ renderKiertekeloPage(); };

    // ===== KÖVETKEZŐ INFO KÁRTYA + ADMIN =====
    const PHASE_LABELS = ["Potenciál Gyűjtés", "Potenciál Gyűjtés / Felvételi Egyeztetés", "Felvételi Egyeztetés / Felvételi", "Felvételi / Info"];
    function mondayOf(d){ const x=new Date(d); x.setHours(0,0,0,0); x.setDate(x.getDate()-((x.getDay()+6)%7)); return x; }
    let currentInfoDates = [];
    const IMP_HM = ["jan.","febr.","márc.","ápr.","máj.","jún.","júl.","aug.","szept.","okt.","nov.","dec."];
    function impFmt(s){ const d=new Date(s+"T00:00:00"); return isNaN(d) ? s : `${d.getFullYear()}. ${IMP_HM[d.getMonth()]} ${d.getDate()}.`; }
    function updateImportantInfos(list){
        const el=document.getElementById("importantInfos"); if(!el) return;
        const items=(list||[]).filter(x=>x && x.label);
        { const ma = new Date(); ma.setHours(0,0,0,0); const van = items.some(it => !it.to && !it.from ? true : new Date((it.to || it.from) + "T23:59:59") >= ma);
          const g = document.getElementById("navFontos"); if(g) g.classList.toggle("van", van); }
        if(!items.length){ el.innerHTML=`<div style="padding:14px 20px;color:var(--muted);font-size:12px;">Nincs fontos infó.</div>`; return; }
        const sod=d=>{const x=new Date(d);x.setHours(0,0,0,0);return x;};
        const now=new Date();
        items.sort((a,b)=>String(a.from||"").localeCompare(String(b.from||"")));
        el.innerHTML=items.map(it=>{
            let cd='', past=false;
            if(it.from){ const d=new Date(it.from+"T00:00:00"); if(!isNaN(d)){ const diff=Math.round((sod(d)-sod(now))/86400000); past=diff<0; cd=diff>0?`${diff} nap múlva`:(diff===0?'Ma':`${Math.abs(diff)} napja`); } }
            const range=it.from ? (it.to && it.to!==it.from ? `${impFmt(it.from)} – ${impFmt(it.to)}` : impFmt(it.from)) : '';
            return `<div class="imp-item">
                <div class="imp-main"><div class="imp-label">${escM(it.label)}</div>${range?`<div class="imp-date">${range}</div>`:''}</div>
                ${cd?`<span class="imp-cd${past?' past':''}">${cd}</span>`:''}
            </div>`;
        }).join('');
    }

    function updateInfoCard(infoDates){
        currentInfoDates = infoDates || []; window.sfInfoDatumok = currentInfoDates.slice();
        if(typeof ketInfoChipsRajz === 'function') try { ketInfoChipsRajz(); } catch(_){}
        const num=document.getElementById("niBigNum"), txt=document.getElementById("niBigText"),
              dateEl=document.getElementById("niBigDate"), hero=document.getElementById("niHero"),
              phaseEl=document.getElementById("niPhase");
        const dates = currentInfoDates.map(s => new Date(String(s).length<=10 ? s+"T18:00:00" : s)).filter(d => !isNaN(d)).sort((a,b)=>a-b);
        if(dates.length){ const most = new Date(), ref = dates.reduce((b, d) => Math.abs(d - most) < Math.abs(b - most) ? d : b, dates[0]);
            const m = ((Math.round((mondayOf(ref) - mondayOf(most)) / (7 * 86400000)) % 4) + 4) % 4, ph = m === 0 ? 4 : 4 - m;
            window.sfInfoFazis = { het: ph, nev: PHASE_LABELS[ph - 1] }; } else window.sfInfoFazis = null;
        if(!num || !hero) return;
        if(!dates.length){ num.textContent="–"; txt.textContent="Nincs INFO időpont beállítva"; hero.className="ni-hero"; if(dateEl) dateEl.textContent=""; if(phaseEl) phaseEl.textContent=""; return; }
        const now = new Date();
        const next = dates.find(d => d >= now) || dates[dates.length-1];
        const sod = d => { const x=new Date(d); x.setHours(0,0,0,0); return x; };
        const diff = Math.round((sod(next)-sod(now))/86400000);
        if(diff > 0){ num.textContent=diff; txt.textContent=(diff===1?"nap az INFO-ig (holnap)":"nap az INFO-ig"); hero.className="ni-hero"; }
        else if(diff === 0){ num.textContent="Ma"; txt.textContent="van az INFO!"; hero.className="ni-hero today"; }
        else { num.textContent=Math.abs(diff); txt.textContent="napja volt"; hero.className="ni-hero past"; }
        const HM=["jan.","febr.","márc.","ápr.","máj.","jún.","júl.","aug.","szept.","okt.","nov.","dec."];
        if(dateEl) dateEl.textContent = `${next.getFullYear()}. ${HM[next.getMonth()]} ${next.getDate()}.`;
        // Heti szakasz: a legközelebbi info hetéhez viszonyítva (info = 4. hét)
        const ref = dates.reduce((best,d)=> Math.abs(d-now) < Math.abs(best-now) ? d : best, dates[0]);
        const dw = Math.round((mondayOf(ref)-mondayOf(now))/(7*86400000));
        const m = ((dw%4)+4)%4;
        const phase = m===0 ? 4 : (4-m);
        if(phaseEl) phaseEl.innerHTML = `<span class="ni-phase-badge">${phase}. hét</span>${PHASE_LABELS[phase-1]}`;
    }

    function setupAdminPanel(){
        const btn = document.getElementById("adminInfoBtn");
        if(btn) btn.hidden = false;
    }

    function openAdminModal(){
        const dates = currentInfoDates.slice();
        const ranks = Object.assign({}, DEFAULT_RANKS, (currentConfig && currentConfig.ranks) || {});
        const overlay = document.createElement("div");
        overlay.className = "modal-overlay";
        const rowsHtml = () => dates.map((d,i)=>`<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;">
            <input type="date" data-idx="${i}" value="${escM(String(d).slice(0,10))}" style="flex:1;padding:8px 10px;border:1px solid var(--border);border-radius:8px;font-family:inherit;">
            <button class="row-del" data-del="${i}" title="Törlés"><svg class="del-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/><path d="M10 11v6M14 11v6"/></svg></button></div>`).join("") || `<div style="color:var(--muted);font-size:12px;margin-bottom:8px;">Nincs időpont felvéve.</div>`;
        const ranksHtml = RANK_ORDER.map(r=>`<div style="display:flex;gap:10px;align-items:center;margin-bottom:8px;">
            <span style="width:48px;font-weight:700;color:var(--navy);">${r}</span>
            <input type="number" data-rank="${r}" value="${escM(ranks[r])}" style="flex:1;padding:8px 10px;border:1px solid var(--border);border-radius:8px;font-family:inherit;">
            <span style="color:var(--muted);font-size:12px;">Ft / 1 EH</span></div>`).join("");
        const infos = ((currentConfig && currentConfig.importantInfos) || []).map(x=>({label:(x&&x.label)||'', from:(x&&x.from)||'', to:(x&&x.to)||''}));
        const infosHtml = () => infos.map((it,i)=>`<div style="border:1px solid var(--border);border-radius:8px;padding:8px;margin-bottom:8px;">
            <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;">
                <input data-if="label" data-ii="${i}" value="${escM(it.label)}" placeholder="Megnevezés (pl. Negyedéves Szeminárium)" style="flex:1;padding:7px 9px;border:1px solid var(--border);border-radius:7px;font-family:inherit;">
                <button class="row-del" data-idel="${i}" title="Törlés"><svg class="del-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/><path d="M10 11v6M14 11v6"/></svg></button>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
                <input type="date" data-if="from" data-ii="${i}" value="${escM(it.from)}" style="flex:1;padding:7px 9px;border:1px solid var(--border);border-radius:7px;font-family:inherit;">
                <span style="color:var(--muted);">–</span>
                <input type="date" data-if="to" data-ii="${i}" value="${escM(it.to)}" style="flex:1;padding:7px 9px;border:1px solid var(--border);border-radius:7px;font-family:inherit;">
            </div></div>`).join("") || `<div style="color:var(--muted);font-size:12px;margin-bottom:8px;">Nincs fontos infó.</div>`;
        overlay.innerHTML = `
            <div class="modal" style="max-width:480px;">
                <div class="modal-head">Admin beállítások</div>
                <div class="modal-body">
                    <div class="havi-section-title" style="margin-top:0;">INFO időpontok</div>
                    <div id="idList">${rowsHtml()}</div>
                    <button class="add-row" id="idAdd" style="margin-bottom:6px;">+ Új időpont</button>
                    <div class="havi-section-title">Rangok (Ft / 1 EH)</div>
                    <div id="rankList">${ranksHtml}</div>
                    <div class="havi-section-title">Fontos infók</div>
                    <div id="impList">${infosHtml()}</div>
                    <button class="add-row" id="impAdd" style="margin-bottom:6px;">+ Új fontos infó</button>
                </div>
                <div class="modal-foot">
                    <button class="btn" id="idCancel">Mégse</button>
                    <button class="btn primary" id="idSave">Mentés</button>
                </div>
            </div>`;
        document.body.appendChild(overlay);
        const list = overlay.querySelector("#idList");
        const rerender = () => { list.innerHTML = rowsHtml(); };
        const close = () => overlay.remove();
        overlay.addEventListener("click", e => { if(e.target === overlay) close(); });
        overlay.querySelector("#idCancel").addEventListener("click", close);
        list.addEventListener("input", e => { if(e.target.dataset.idx !== undefined) dates[+e.target.dataset.idx] = e.target.value; });
        list.addEventListener("click", e => { const d=e.target.closest("[data-del]"); if(d){ dates.splice(+d.dataset.del,1); rerender(); } });
        overlay.querySelector("#idAdd").addEventListener("click", () => { dates.push(""); rerender(); });
        overlay.querySelector("#rankList").addEventListener("input", e => { const r=e.target.dataset.rank; if(r) ranks[r] = e.target.value; });
        const impListEl = overlay.querySelector("#impList");
        const impRerender = () => { impListEl.innerHTML = infosHtml(); };
        impListEl.addEventListener("input", e => { const t=e.target; if(t.dataset.ii!==undefined && t.dataset.if) infos[+t.dataset.ii][t.dataset.if] = t.value; });
        impListEl.addEventListener("click", e => { const d=e.target.closest("[data-idel]"); if(d){ infos.splice(+d.dataset.idel,1); impRerender(); } });
        overlay.querySelector("#impAdd").addEventListener("click", () => { infos.push({label:'',from:'',to:''}); impRerender(); });
        overlay.querySelector("#idSave").addEventListener("click", async e => {
            const cleanDates = dates.map(x=>String(x||"").slice(0,10)).filter(Boolean).sort();
            const cleanRanks = {}; RANK_ORDER.forEach(r=>{ const n=parseFloat(ranks[r]); cleanRanks[r]=isNaN(n)?DEFAULT_RANKS[r]:n; });
            const cleanInfos = infos.filter(x=>x.label && x.label.trim()).map(x=>({label:x.label.trim(), from:String(x.from||'').slice(0,10), to:String(x.to||'').slice(0,10)}));
            e.currentTarget.disabled = true;
            try {
                await saveAppConfig({ infoDates: cleanDates, ranks: cleanRanks, importantInfos: cleanInfos });
                currentConfig = Object.assign({}, currentConfig, { infoDates: cleanDates, ranks: cleanRanks, importantInfos: cleanInfos });
                window.sfRankRates = cleanRanks;
                updateInfoCard(cleanDates);
                updateImportantInfos(cleanInfos);
                if (typeof window.sfOnConfig === "function") window.sfOnConfig();
                close();
            } catch(err){ alert("Nem sikerült menteni: " + (err.message||err)); e.currentTarget.disabled = false; }
        });
    }

    // ===================== GOOGLE NAPTÁR =====================
    const HU_DAYS = ["H","K","Sze","Cs","P","Szo","V"];
    const HU_MONTHS = ["január","február","március","április","május","június","július","augusztus","szeptember","október","november","december"];
    const START_H = 6, END_H = 24;                // a rács teljes tartománya
    // Ennyi látszik alapból; a maradék (1 óra felfelé 06:00-ig, 1 óra lefelé
    // 24:00-ig) görgetéssel érhető el. Az óra-magasság ehhez igazodik, hogy a
    // látható 16 óra pont kiférjen a naptárnak jutó helyre.
    const VIEW_START_H = 7, VIEW_END_H = 23;
    let ROW = 44;                                  // óra-magasság px-ben (renderkor számolt)
    // Ideális időpont-zónák naponként (hétfő=0 … vasárnap=6)
    const IDEAL_ZONES = {
        0: [ {s:17,e:20,cls:'ideal-client'}, {s:20,e:22,cls:'ideal-colleague'} ], // Hétfő
        2: [ {s:17,e:20,cls:'ideal-client'}, {s:20,e:22,cls:'ideal-colleague'} ], // Szerda
        3: [ {s:17,e:20,cls:'ideal-client'}, {s:20,e:22,cls:'ideal-colleague'} ], // Csütörtök
        4: [ {s:18,e:20,cls:'ideal-client'}, {s:20,e:22,cls:'ideal-colleague'} ], // Péntek
    };
    const escM = s => String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
    const addDays = (d,n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
    const sameDay = (a,b) => a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();

    // Google Calendar colorId → hex (az esemény tényleges színe)
    const GCAL_HEX = { "1":"#7986cb","2":"#33b679","3":"#8e24aa","4":"#e67c73","5":"#f6bf26","6":"#f4511e","7":"#039be5","8":"#616161","9":"#3f51b5","10":"#0b8043","11":"#d50000" };
    const DEFAULT_EVENT_HEX = "#1f5fd0";
    function hexToRgba(hex, a){
        const h = hex.replace("#","");
        const r = parseInt(h.substr(0,2),16), g = parseInt(h.substr(2,2),16), b = parseInt(h.substr(4,2),16);
        return `rgba(${r},${g},${b},${a})`;
    }
    // Teli színű esemény-blokkokhoz: fehér vagy sötét szöveg jobb-e az adott
    // háttérszínen (a citromsárga (5-ös Google-szín) az egyetlen, ami elég
    // világos ahhoz, hogy sötét szöveg kelljen rajta).
    function contrastTextColor(hex){
        const h = hex.replace("#","");
        const r = parseInt(h.substr(0,2),16), g = parseInt(h.substr(2,2),16), b = parseInt(h.substr(4,2),16);
        const yiq = (r*299 + g*587 + b*114) / 1000;
        return yiq >= 150 ? "#3a2e00" : "#ffffff";
    }
    // Két szín keverése (t = a második szín aránya) – a "világos" esemény-stílushoz.
    function mixHex(hex, to, t){
        const p = h => [parseInt(h.substr(1,2),16), parseInt(h.substr(3,2),16), parseInt(h.substr(5,2),16)];
        const [r1,g1,b1] = p(hex), [r2,g2,b2] = p(to);
        const m = (a,b) => Math.round(a + (b-a)*t).toString(16).padStart(2,"0");
        return "#" + m(r1,r2) + m(g1,g2) + m(b1,b2);
    }
    // Sötét módban (Beállítások → Megjelenés) az eseményeket a JS színezi, ezért itt kell sötét változat:
    // a halvány háttér a sötét felület felé keveredik, a szöveg a világos felé.
    const calSotet = () => !!(window.sfSotetMost && window.sfSotetMost());
    const CAL_SOTET_ALAP = "#1a2433", CAL_SOTET_TX = "#e8edf4";
    const tintHex = hex => calSotet() ? mixHex(hex, CAL_SOTET_ALAP, .74) : mixHex(hex, "#ffffff", .87);   // pasztell háttér
    const deepHex = hex => calSotet() ? mixHex(hex, "#ffffff", .5) : mixHex(hex, "#12233d", .42);   // olvasható szöveg
    const gradTopHex  = hex => mixHex(hex, "#ffffff", .22);  // "Gradiens" stílus világosabb sarka
    const gradBotHex  = hex => mixHex(hex, "#12233d", .38);  // "Gradiens" stílus mélyebb sarka
    const splitDeepHex = hex => mixHex(hex, "#12233d", .40); // "Kétszínű sáv" alsó (időpont) sávja
    // "Apple" stílus (macOS Naptár): a Google-színek helyett az Apple rendszerszínei;
    // az esemény halvány tónusú, bal oldalt teli csíkkal, a szöveg a szín sötét árnyalata.
    const APPLE_HEX = { "#7986cb":"#5856d6", "#33b679":"#34c759", "#8e24aa":"#af52de", "#e67c73":"#ff2d55", "#f6bf26":"#ffcc00",
        "#f4511e":"#ff9500", "#039be5":"#007aff", "#616161":"#8e8e93", "#3f51b5":"#5856d6", "#0b8043":"#30b158", "#d50000":"#ff3b30", "#1f5fd0":"#007aff" };
    const appleHex = hex => APPLE_HEX[String(hex).toLowerCase()] || hex;
    const appleBg = hex => calSotet() ? mixHex(appleHex(hex), CAL_SOTET_ALAP, .68) : mixHex(appleHex(hex), "#ffffff", .8);
    const appleTx = hex => calSotet() ? mixHex(appleHex(hex), "#ffffff", .55) : mixHex(appleHex(hex), "#1d1d1f", .5);

    // Naptár esemény-blokkok stílusa (Admin → Naptár): "solid" = telt szín,
    // "light" = halvány háttér színes bal szegéllyel. Megosztott beállítás.
    let calStyle = "apple";

    // Esemény típusának felismerése a (tisztított) címből – akár a típus-választóval
    // létrehozott "(CODE)" jelöléssel, akár szabadon írt kulcsszavakkal (pl. "Training").
    // Ez adja az esemény színét is, függetlenül attól, hogy a Google-oldali colorId
    // mikor/hogyan lett beállítva (pl. régebbi, a típus-rendszer előtti eseményeknél).
    function detectEventType(cleanTitle){
        const s = cleanTitle || "";
        for (const t of EVENT_TYPES){
            if (t.suffix && new RegExp("\\(" + t.suffix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\)").test(s)) return t;
        }
        const low = s.toLowerCase();
        if (/\bpg\b/.test(low) || / - pg/.test(low)) return EVENT_TYPES.find(t => t.label === "PG");
        if (/training|tréning/.test(low)) return EVENT_TYPES.find(t => t.label === "Training");
        if (/oktatás|képzés|tanfolyam/.test(low)) return EVENT_TYPES.find(t => t.label === "Oktatás");
        if (/vezetőségi/.test(low)) return EVENT_TYPES.find(t => t.label === "Vezetőségi");
        if (/rendezvény/.test(low)) return EVENT_TYPES.find(t => t.label === "Rendezvény");
        if (/munkatársnyerő/.test(low)) return EVENT_TYPES.find(t => t.label === "Munkatársnyerő");
        if (/telefonparty/.test(low)) return EVENT_TYPES.find(t => t.label === "Telefonparty");
        if (/futás|\brun\b|kerékpár|bicikli|úszás|edzés|konditerem|\bgym\b|\bfoci\b|\bsport\b/.test(low)) return EVENT_TYPES.find(t => t.label === "Sport");
        if (/\bmeeting\b|megbeszélés/.test(low)) return EVENT_TYPES.find(t => t.label === "Munka");
        return null;
    }
    // Ha az esemény colorId-je egy általunk használt típus-szín, azt tekintjük
    // forrásnak – ez tükrözi a modálban végzett explicit típusválasztást, akkor
    // is, ha a (nem törölt) cím szövegében véletlenül egy MÁSIK típus kulcsszava
    // is szerepel (pl. "Training" címmel mentett esemény átváltva "Munká"-ra).
    // Csak ha a colorId hiányzik/idegen (a típus-rendszer előtti esemény), esünk
    // vissza a szabad szöveges kulcsszó-felismerésre.
    function eventColorHex(ev, cleanTitle){
        if (ev._szin) return ev._szin;          // átfedő (másik) naptár eseménye
        if (ev.colorId && EVENT_TYPES.some(t => t.colorId === ev.colorId)) return GCAL_HEX[ev.colorId] || DEFAULT_EVENT_HEX;
        const type = detectEventType(cleanTitle);
        if (type) return GCAL_HEX[type.colorId] || DEFAULT_EVENT_HEX;
        return GCAL_HEX[ev.colorId] || DEFAULT_EVENT_HEX;
    }

    // Google Meet – link kiolvasása egy eseményből, illetve új konferencia-kérés generálása
    function getMeetLink(ev){
        if (!ev) return null;
        if (ev.hangoutLink) return ev.hangoutLink;
        const eps = ev.conferenceData && ev.conferenceData.entryPoints;
        if (Array.isArray(eps)){
            const v = eps.find(p => p.entryPointType === "video");
            if (v) return v.uri;
        }
        return null;
    }
    // Helyszín-kereső a Helyszín mezőkhöz: OpenStreetMap (Nominatim) találatok,
    // API-kulcs nélkül. Ha a keresés nem érhető el, a mező sima szabad szöveges
    // marad – begépelt cím ugyanúgy menthető.
    function attachPlaceSearch(input, onPick){
        const host = input.parentElement;
        if (!host) return;
        host.classList.add("ev-ac-host");
        const box = document.createElement("div");
        box.className = "ev-ac";
        box.hidden = true;
        input.insertAdjacentElement("afterend", box);
        let timer = null, ctrl = null, items = [], cur = -1, lastQ = "";
        const hide = () => { box.hidden = true; cur = -1; };
        const paint = () => {
            box.innerHTML = items.map((it,i) =>
                `<div class="ev-ac-item${i===cur?" on":""}" data-i="${i}">${calSvg("pin")}<div><div class="ev-ac-main">${escM(it.main)}</div><div class="ev-ac-sub">${escM(it.sub)}</div></div></div>`
            ).join("");
            box.hidden = !items.length;
            // A modal törzse görgethető: ha a mező alatt nincs elég hely, a lista
            // fölfelé nyílik, hogy ne vágódjon le.
            const sc = input.closest(".modal-body");
            if (sc && !box.hidden){
                const r = input.getBoundingClientRect(), sr = sc.getBoundingClientRect();
                box.classList.toggle("up", (sr.bottom - r.bottom) < 170 && (r.top - sr.top) > 170);
            }
        };
        const pick = i => {
            const it = items[i]; if (!it) return;
            input.value = it.full;
            lastQ = it.full;
            hide();
            if (onPick) onPick(it.full);
        };
        const search = async q => {
            if (ctrl) ctrl.abort();
            ctrl = new AbortController();
            try {
                const kerdez = async k => { const res = await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=hu&q=" + encodeURIComponent(k), { signal: ctrl.signal, headers: { Accept: "application/json" } });
                    if (!res.ok) throw new Error(res.status); return res.json(); };
                // Félig begépelt szónál (pl. „Váci út 1”, „Kossuth La”) a kereső gyakran semmit nem ad –
                // ilyenkor az utolsó, még gépelt szó nélkül kérdezünk, hogy a javaslatlista ne ürüljön ki.
                let data = await kerdez(q);
                if ((!data || !data.length) && /\s/.test(q)) data = await kerdez(q.replace(/\s+\S*$/, ""));
                if (input.value.trim() !== q) return;            // közben tovább gépelt – a régi találatot nem rajzoljuk ki
                items = (data || []).map(d => {
                    const parts = String(d.display_name || "").split(", ");
                    return { full: d.display_name || "", main: parts[0] || "", sub: parts.slice(1).join(", ") };
                }).filter(x => x.full);
                cur = -1;
                paint();
            } catch(e){ if (e.name !== "AbortError"){ items = []; hide(); } }
        };
        input.setAttribute("autocomplete", "off");
        input.addEventListener("input", () => {
            const q = input.value.trim();
            clearTimeout(timer);
            if (q.length < 3){ items = []; hide(); return; }
            if (q === lastQ) return;
            lastQ = q;
            timer = setTimeout(() => search(q), 450);   // Nominatim: kíméletes lekérés-ütem
        });
        input.addEventListener("keydown", e => {
            if (box.hidden || !items.length) return;
            if (e.key === "ArrowDown"){ e.preventDefault(); cur = (cur + 1) % items.length; paint(); }
            else if (e.key === "ArrowUp"){ e.preventDefault(); cur = (cur - 1 + items.length) % items.length; paint(); }
            else if (e.key === "Enter" && cur >= 0){ e.preventDefault(); pick(cur); }
            else if (e.key === "Escape"){ hide(); }
        });
        box.addEventListener("mousedown", e => {
            const el = e.target.closest("[data-i]"); if (!el) return;
            e.preventDefault();                        // ne vesszen el a fókusz a kattintás előtt
            pick(+el.dataset.i);
        });
        input.addEventListener("blur", () => setTimeout(hide, 150));
    }

    // "esemény" vagy "feladat" – a felvitelkor választott fajta (sfKind).
    const evKind = ev => ((((ev || {}).extendedProperties || {}).private || {}).sfKind === "task" ? "task" : "event");

    // Google Maps keresés/navigálás link egy szabad szöveges helyszínhez.
    function mapsUrl(location){
        return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(location || "");
    }
    function genConfReqId(){
        return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : ("meet-" + Date.now() + "-" + Math.random().toString(36).slice(2));
    }
    function meetConferenceData(){
        return { createRequest: { requestId: genConfReqId(), conferenceSolutionKey: { type: "hangoutsMeet" } } };
    }

    function weekBounds(){
        const now = new Date();
        const dow = (now.getDay()+6) % 7;                 // hétfő = 0
        const start = new Date(now); start.setHours(0,0,0,0); start.setDate(now.getDate()-dow);
        const end = addDays(start, 7);
        return { start, end, now };
    }
    function dayIndex(start, d){ return Math.floor((d - start) / 86400000); }
    function fmtRange(start){
        const e = addDays(start, 6);
        if (start.getMonth() === e.getMonth())
            return `${start.getFullYear()}. ${HU_MONTHS[start.getMonth()]} ${start.getDate()}. – ${e.getDate()}.`;
        return `${start.getFullYear()}. ${HU_MONTHS[start.getMonth()]} ${start.getDate()}. – ${HU_MONTHS[e.getMonth()]} ${e.getDate()}.`;
    }

    // ===== Nézet-állapot =====
    let viewMode = "week";              // day | week | month | agenda
    let viewAnchor = new Date();        // a nézet referencia-dátuma
    let currentColumns = [];            // az idő-rács oszlopai (Date, éjfél)
    let calWired = false;
    let eventsById = {};                 // a legutóbb betöltött események id szerint (szerkesztéshez)
    let pendingHighlightId = null;       // keresésből ugrott esemény – a következő render kiemeli

    const CAL_ICONS = {
        activity:'<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
        book:    '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
        person:  '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
        clock:   '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
        check:   '<path d="m5 13 4 4L19 7"/>',
        x:       '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
        video:   '<path d="m22 8-6 4 6 4V8Z"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
        users:   '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
        pin:     '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
        trash:   '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6"/>',
        repeat:  '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
        car:     '<path d="M4 16V9.5L5.8 6h12.4L20 9.5V16"/><path d="M2 16h20"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>',
        calendar:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
    };
    function calSvg(key, extra){ return `<svg class="wk-ev-svg${extra?' '+extra:''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${CAL_ICONS[key]||CAL_ICONS.clock}</svg>`; }
    // A cím elejéről levágott ✅/❌ jel → { clean, status: 'yes'|'no'|null }
    function parseValidation(summary){
        const m = /^([✅❌])\s*/.exec(summary || "");
        if (!m) return { clean: summary || "", status: null };
        return { clean: (summary || "").slice(m[0].length), status: m[1] === "✅" ? "yes" : "no" };
    }
    // A megjelenítendő cím: a "Megtörtént/Nem történt meg" jelzés az emoji
    // (nem egy külön ikon-jelvény) a cím legelején – ugyanaz, ami a Google
    // Calendar-ban is látszik, csak nincs külön eldugva egy jelvénybe.
    function statusTitle(clean, status){
        const prefix = status === "yes" ? "✅ " : status === "no" ? "❌ " : "";
        return prefix + (clean || "(névtelen)");
    }
    // Egy (tisztított) esemény-címből visszafejti az alapnevet, a felismert
    // típust és az EH mennyiséget – a szerkesztő modal típus-váltásához kell,
    // hogy a "Név (SUFFIX) - N EH" jelölést újra tudjuk építeni más típussal.
    function splitEventTitle(clean){
        const s = clean || "";
        const m = /^(.*)\s\(([^()]+)\)(?:\s-\s(\d+)\s*EH)?$/.exec(s);
        if (m){
            const type = EVENT_TYPES.find(t => t.suffix === m[2]) || EVENT_TYPES.find(t => t.label.toLowerCase() === m[2].toLowerCase());
            if (type) return { base: m[1], type, units: m[3] || "" };
        }
        return { base: s, type: detectEventType(s), units: "" };
    }

    function startOfWeek(d){ const x=new Date(d); x.setHours(0,0,0,0); x.setDate(x.getDate()-((x.getDay()+6)%7)); return x; }
    function startOfDay(d){ const x=new Date(d); x.setHours(0,0,0,0); return x; }
    function huDow(d){ return HU_DAYS[(d.getDay()+6)%7]; }
    function fmtDay(d){ return `${d.getFullYear()}. ${HU_MONTHS[d.getMonth()]} ${d.getDate()}. (${huDow(d)})`; }
    function fmtMonth(d){ return `${d.getFullYear()}. ${HU_MONTHS[d.getMonth()]}`; }
    function colIndexOf(cols, d){ for(let i=0;i<cols.length;i++) if(sameDay(cols[i], d)) return i; return -1; }
    // ===== Többnapos események =====
    // Mely napokra esik az esemény (helyi idő szerint, napkezdetek). Egész naposnál az
    // "end" KIZÁRÓLAGOS; időpontosnál a záró nap is benne van, kivéve ha pont éjfélkor ér véget.
    function evNapok(ev){
        const allDay = !ev.start.dateTime;
        const s = allDay ? new Date((ev.start.date || "") + "T00:00:00") : new Date(ev.start.dateTime);
        if (isNaN(s)) return [];
        const e = allDay ? new Date(((ev.end && ev.end.date) || ev.start.date) + "T00:00:00") : new Date((ev.end && ev.end.dateTime) || ev.start.dateTime);
        const utolso = new Date(Math.max(s.getTime(), e.getTime() - 1));
        const out = [];
        for (let d = new Date(s.getFullYear(), s.getMonth(), s.getDate()); d <= utolso && out.length < 400; d = addDays(d, 1)) out.push(d);
        return out.length ? out : [new Date(s.getFullYear(), s.getMonth(), s.getDate())];
    }
    // A sávban (az "egész nap" sorban) futó többnapos időpontos esemény: legalább 24 óra.
    // A rövidebb, éjfélen átnyúló (pl. 22:00–02:00) a rácsban két darabban jelenik meg.
    const evSavos = ev => !!ev.start.dateTime && ev.end && ev.end.dateTime
        && (new Date(ev.end.dateTime) - new Date(ev.start.dateTime)) >= 86400000;

    // A látható 8–22 sáv töltse ki a képernyő aljáig tartó helyet: ebből adódik
    // az óra-magasság. Első rendereléskor a rács teteje még nem mérhető, ilyenkor
    // a fejléc + "egész nap" sáv becsült magasságával számolunk, majd a
    // renderTimeShell egyszer korrigál.
    // A naptár alatti Heti tervezés kártya helye: a naptár ennyivel kisebb, hogy
    // a heti terv essen a képernyő aljára (22px = a .col-main oszlopköz).
    let lastPlanH = -1;
    function planCardHeight(){
        // A Heti tervezés a jobb oldali sávba került, tehát már nem veszi el a
        // naptár helyét: csak akkor számolunk vele, ha a fő hasábban állna.
        const card = document.getElementById("planGrid")?.closest(".card");
        return (card && card.closest(".col-main")) ? card.getBoundingClientRect().height + 22 : 0;
    }

    // a naptár alja ne lógjon a mobil alsó sáv (tabbár) alá: annyi hely kell alul, amennyit a sáv takar
    function calAlsoHely(content){
        const pad = content ? (parseFloat(getComputedStyle(content).paddingBottom) || 0) : 16;
        const sav = document.getElementById("szAlso");
        if (!sav || getComputedStyle(sav).display === "none" || sav.classList.contains("bill")) return pad;
        return Math.max(pad, window.innerHeight - sav.getBoundingClientRect().top + 10);
    }
    function computeRow(grid){
        const wk = grid.querySelector(".wk-grid");
        const top = wk ? wk.getBoundingClientRect().top
                       : grid.getBoundingClientRect().top + 88;
        const content = document.querySelector(".content");
        const padB = calAlsoHely(content);
        const avail = Math.max(280, window.innerHeight - top - planCardHeight() - padB);
        return Math.max(22, avail / (VIEW_END_H - VIEW_START_H));
    }

    // Az "egész nap" sor csak az események és a feladatok kirajzolása után
    // nyeri el a végleges magasságát (üresen számoltuk az óra-magasságot).
    // Utána a rács alját visszahúzzuk a képernyő aljáig – enélkül a naptár
    // annyival lóg túl rajta, amennyivel az egész napos sor megnőtt. A rács
    // belül görgethető, tehát nem vész el óra, csak kevesebb látszik egyszerre.
    // Hol állt a rács, amikor utoljára méretre szabtuk. Ha akkor az oldal rejtve
    // volt (bejelentkezés, betöltőkép, másik lap), a mérés rossz – a naptár túlnyúlt
    // a képernyőn. Ilyenkor a lap megjelenésekor újrarajzoljuk.
    let calMertTop = null, calMertRejtve = false;
    function calUjraMer(){
        const grid = document.getElementById("calGrid");
        if (grid && grid.querySelector(".mn-grid")){ fitMonth(); return; }
        const wk = grid && grid.querySelector(".wk-grid");
        if (!wk || !wk.offsetParent || !currentColumns.length) return;
        const top = Math.round(wk.getBoundingClientRect().top + window.scrollY);
        if (calMertRejtve || calMertTop === null || Math.abs(top - calMertTop) > 4) initCalendar();
    }
    window.sfCalUjraMer = calUjraMer;
    // világos / sötét váltáskor az események színe (JS-ből jön) újraszámolódik
    window.sfCalUjraRajz = () => { try { if (currentColumns.length || document.querySelector('#calGrid .mn-grid, #calGrid .wk-grid')) initCalendar(); } catch(e){} };
    document.addEventListener("visibilitychange", () => { if (!document.hidden) requestAnimationFrame(calUjraMer); });
    function fitTimeGridBottom(){
        const wk = document.querySelector("#calGrid .wk-grid");
        if (!wk) return;
        calMertRejtve = !wk.offsetParent;
        calMertTop = Math.round(wk.getBoundingClientRect().top + window.scrollY);
        const content = document.querySelector(".content");
        const padB = calAlsoHely(content);
        const fits = window.innerHeight - wk.getBoundingClientRect().top - padB;
        // Ha a rács teteje azóta elmozdult (megnőtt az egész napos sor, két sorba tört az
        // eszköztár), az óra-magasságot igazítjuk a maradék helyhez – így a 7–23 óra
        // továbbra is kifér görgetés nélkül. Görgetett oldalnál a mért hely félrevezető.
        const celRow = Math.max(22, fits / (VIEW_END_H - VIEW_START_H));
        if (!window.scrollY && Math.abs(celRow - ROW) > 0.5) calSkala(wk, celRow / ROW);
        const ideal = (VIEW_END_H - VIEW_START_H) * ROW;
        wk.style.height = Math.max(240, Math.min(ideal, fits)) + "px";
        // Ha az "egész nap" sor utólag megnő (később érkező feladatok, betöltődő
        // emoji-képek), a rács alja lecsúszna a képernyőről – a kártya alsó kerete
        // eltűnne. Ezért a sor méretváltozására újra igazítunk.
        // Ugyanígy, ha az eszköztár két sorba törik (pl. megnyílik mellette az oldalsáv).
        const ad = document.getElementById("wkAllday"), tb = wk.closest(".card")?.querySelector(".cal-toolbar");
        if (window.ResizeObserver && ad && calAdFigyelt !== ad){
            if (calAdRO) calAdRO.disconnect();
            calAdFigyelt = ad;
            let elozo = Math.round(wk.getBoundingClientRect().top);
            calAdRO = new ResizeObserver(() => {
                const w2 = document.querySelector("#calGrid .wk-grid"); if (!w2 || !w2.offsetParent) return;
                const t = Math.round(w2.getBoundingClientRect().top);
                if (t !== elozo){ elozo = t; fitTimeGridBottom(); }
            });
            calAdRO.observe(ad);
            if (tb) calAdRO.observe(tb);
        }
        if (typeof window.sfRailIgazit === "function") window.sfRailIgazit();
    }
    let calAdRO = null, calAdFigyelt = null;
    // a már kirajzolt rács átméretezése újrarajzolás nélkül: minden px-es top/height arányosan
    function calSkala(wk, k){
        const st = wk.scrollTop;
        wk.querySelectorAll("[style]").forEach(el => { for (const pr of ["top", "height"]){ const v = el.style[pr]; if (/^-?[\d.]+px$/.test(v)) el.style[pr] = (parseFloat(v) * k) + "px"; } });
        ROW *= k; wk.style.setProperty("--row", ROW + "px"); wk.scrollTop = st * k;
    }

    function renderTimeShell(grid, cols, now, pass){
        ROW = computeRow(grid);
        const n = cols.length;
        // minmax(0,1fr) és nem 1fr: az "1fr" alsó határa min-content, így egyetlen
        // hosszú, nem törhető chip-felirat szétfeszítené az egész napos sor
        // oszlopait (a chipek kilógtak a szomszéd napra). Nullára engedve a
        // chip a cellában marad, és a felirat "…"-tal záródik.
        // telefonon (teljes szélességű naptár) keskenyebb idő-oszlop, több hely az eseményeknek
        const tmpl = `${matchMedia('(max-width:1000px)').matches ? 46 : 52}px repeat(${n},minmax(0,1fr))`;
        const head = ['<div class="h"></div>'];
        cols.forEach(d => head.push(`<div class="h${sameDay(d,now)?' today':''}">${huDow(d)}<span class="num">${d.getDate()}</span></div>`));
        const hoursCount = END_H - START_H;
        let times = "";
        for (let h=START_H; h<END_H; h++) times += `<div class="t">${String(h).padStart(2,"0")}:00</div>`;
        let lines = "";
        // óránként erősebb vonal, félóránként halvány szaggatott – könnyebb pontosan behúzni az eseményeket
        for (let i=0;i<=hoursCount;i++) lines += `<div class="wk-line" style="top:${i*ROW}px"></div>` + (i < hoursCount ? `<div class="wk-line fel" style="top:${i*ROW + ROW/2}px"></div>` : "");
        let colsHtml = "";
        for (let i=0;i<n;i++) colsHtml += `<div class="wk-col${[0,6].includes(cols[i].getDay()) ? " hetvege" : ""}" style="left:${i*(100/n)}%; width:${100/n}%"></div>`;
        let zones = "";
        cols.forEach((d,i)=>{
            const zl = IDEAL_ZONES[(d.getDay()+6)%7]; if(!zl) return;
            zl.forEach(z=>{
                const top=(z.s-START_H)*ROW, h=(z.e-z.s)*ROW;
                zones += `<div class="ideal-zone ${z.cls}" style="left:calc(${i*(100/n)}% + 1px); width:calc(${100/n}% - 2px); top:${top}px; height:${h}px;"></div>`;
            });
        });
        const nowDec = now.getHours() + now.getMinutes()/60;
        let nowLine = "", nowLbl = "";
        if (nowDec >= START_H && nowDec < END_H){
            const top = (nowDec - START_H) * ROW;
            const todayIdx = cols.findIndex(d => sameDay(d, now));
            const dot = todayIdx >= 0 ? `<span class="wk-now-ma" style="left:${todayIdx*(100/n)}%;width:${100/n}%"></span><span class="wk-now-dot" style="left:calc(${todayIdx*(100/n)}% - 4px)"></span>` : "";
            nowLine = `<div class="wk-now" style="top:${top}px">${dot}</div>`;
            nowLbl = `<div class="wk-now-lbl" style="top:${top}px">${pad2(now.getHours())}:${pad2(now.getMinutes())}</div>`;
        }
        const regiRacs = grid.querySelector(".wk-grid"), regiTop = regiRacs ? regiRacs.scrollTop : null;
        grid.innerHTML =
            `<div class="wk-head" style="grid-template-columns:${tmpl}">${head.join("")}</div>` +
            `<div class="wk-allday" id="wkAllday" style="grid-template-columns:${tmpl}"><div class="lbl">egész nap</div>${cols.map(d => `<div class="cell${[0,6].includes(d.getDay()) ? " hetvege" : ""}"></div>`).join("")}</div>` +
            `<div class="wk-grid" style="--row:${ROW}px">` +
                `<div class="wk-times">${times}${nowLbl}</div>` +
                `<div class="wk-canvas" id="wkCanvas" style="height:${hoursCount*ROW}px">${zones}${lines}${colsHtml}${nowLine}</div>` +
            `</div>`;
        const wkGridEl = grid.querySelector(".wk-grid");
        if (wkGridEl){
            wkGridEl.style.height = ((VIEW_END_H - VIEW_START_H) * ROW) + "px";
            wkGridEl.scrollTop = regiTop != null ? regiTop : Math.max(0, (VIEW_START_H - START_H) * ROW);
        }
        lastPlanH = planCardHeight();
        // Egyszeri korrekció, ha a becsült és a tényleges rács-tető eltér.
        if (!pass && Math.abs(computeRow(grid) - ROW) > 0.5){
            renderTimeShell(grid, cols, now, 1);
            return;
        }
        startNowTick();
    }

    // A piros "most" jelző percenként lépjen tovább, hogy ne ragadjon be a
    // rendereléskori időpontra (a naptár nem renderelődik újra magától).
    let nowTickTimer = null;
    function startNowTick(){
        if (nowTickTimer) return;
        nowTickTimer = setInterval(() => {
            const line = document.querySelector(".wk-now"), lbl = document.querySelector(".wk-now-lbl");
            if (!line && !lbl) return;
            const d = new Date();
            const dec = d.getHours() + d.getMinutes()/60;
            const inRange = dec >= START_H && dec < END_H;
            const top = (dec - START_H) * ROW;
            if (line){ line.hidden = !inRange; line.style.top = top + "px"; }
            if (lbl){ lbl.hidden = !inRange; lbl.style.top = top + "px"; lbl.textContent = pad2(d.getHours())+":"+pad2(d.getMinutes()); }
        }, 60000);
    }

    // Kezdőlapi sáv, amíg a naptár nincs összekötve (Testing módban a Google hetente lejárttá teszi a kapcsolatot)
    function gcalSav(kell){
        let sv = document.getElementById("gcalSav");
        const h = document.getElementById("page-home");
        if (!kell || !h || (window.sfViewedUid && window.sfCurrentUser && window.sfViewedUid !== window.sfCurrentUser.uid)){ if (sv) sv.remove(); return; }
        if (!sv){ sv = document.createElement("div"); sv.id = "gcalSav"; sv.className = "card hv-sav gcal-sav"; h.prepend(sv); }
        sv.innerHTML = `<i>${typeof sfIkon === "function" ? sfIkon("naptar") : "📅"}</i><span><b>A naptárad nincs összekötve</b><small>A kapcsolat hetente lejár – egy kattintással újra összekötheted, és látod az időpontjaidat.</small></span>
            <button type="button" class="btn primary" data-gcalsav>Összekötés</button>`;
    }
    document.addEventListener("click", async e => {
        if (!e.target.closest("[data-gcalsav]")) return;
        const b = document.getElementById("calConnectBtn");
        if (b){ b.click(); return; }
        try { const t = await reconnectCalendar(true); if (t) initCalendar(); }
        catch(err){ alert("Nem sikerült összekötni a naptárat: " + (err.message || err)); }
    });
    function showConnect(grid, msg, tartalek){
        grid.innerHTML = `<div class="ag-empty">${msg || "A naptár megjelenítéséhez kösd össze a Google Naptárad – egy kattintás."}<br><button class="btn" id="calConnectBtn" style="margin-top:12px;">${tartalek ? "Újra" : "Naptár összekötése"}</button>${tartalek ? `<button class="btn primary" id="calConnectTart" style="margin:12px 0 0 8px;">Összekötés másik módon</button>` : ""}</div>`;
        const btn = document.getElementById("calConnectBtn");
        if (btn) btn.addEventListener("click", async () => {
            try { const t = await reconnectCalendar(true); if (t) initCalendar(); }
            catch(e){
                // ha a Google kódos ablaka nem működik, felkínáljuk a tartalék (Firebase-es) összekötést – új kattintással, hogy a böngésző ne tiltsa le
                // telepített app (Dock / kezdőképernyő) ablakából a Google-ablak nem tud visszaszólni – böngészőből kell összekötni egyszer
                const appAblak = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
                if (e && e.ablak && appAblak) showConnect(grid, `${escM(e.message || "")}<br><small style="color:var(--muted)">A telepített app ablakából a Google nem tud visszaszólni. Nyisd meg a Sikerfüzetet a böngészőben (Safari / Chrome), ott kösd össze egyszer – utána az appban is működik.</small><br><a class="btn primary" href="${escM(location.href.split('#')[0])}" target="_blank" rel="noopener" style="margin-top:12px;display:inline-block">Megnyitás böngészőben ↗</a>`);
                else if (e && e.ablak && /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent)) showConnect(grid, `${escM(e.message || "")}<br><small style="color:var(--muted)">Safariban ez gyakori: a Safari „Webhelyeken átívelő követés megakadályozása” beállítása elnyeli a Google visszajelzését. Megoldás: kösd össze egyszer <b>Chrome-ban</b> (utána Safariban is működik), vagy Safari → Beállítások → Adatvédelem alatt kapcsold ki ideiglenesen ezt az opciót, kösd össze, majd kapcsold vissza.</small>`, true);
                else if (e && e.ablak) showConnect(grid, `${escM(e.message || "")}<br><small style="color:var(--muted)">Próbáld újra, vagy kösd össze a másik módon. Ha a Google-ablakban hibaüzenetet látsz, küldd el róla a képet.</small>`, true);
                else alert("Nem sikerült összekötni a naptárat: " + (e.message||e));
            }
        });
        const tb = document.getElementById("calConnectTart");
        if (tb) tb.addEventListener("click", async () => {
            try { const t = await reconnectCalendarTartalek(); if (t) initCalendar(); }
            catch(e){ alert("Nem sikerült összekötni a naptárat: " + (e.code === "auth/popup-closed-by-user" ? "a Google-ablakot bezártad." : (e.message||e))); }
        });
    }

    // "Ránézés" (view-as): ha a vezető egy beosztottjára váltott, és az illető
    // valóban megosztotta Google Naptárát a vezető fiókjával, ugyanazzal a
    // tokennel az ő naptárát (email-cím mint calendarId) is le lehet kérdezni –
    // ha nincs megosztás, a Google API 403/404-et ad, ezt a hívó kezeli.
    // A saját nézetben a felül kiválasztott naptár (pl. a közös "Csapat"
    // naptár) az aktív: onnan olvasunk, és oda is írunk – így a közös
    // események ugyanúgy szerkeszthetők és meghívhatók rájuk emberek.
    let calOwnId = "";
    try { calOwnId = localStorage.getItem("sf_cal_id") || ""; } catch(e){}
    function activeCalendarId(){
        const own = window.sfCurrentUser && window.sfCurrentUser.uid;
        const viewed = window.sfViewedUid;
        if (!viewed || viewed === own) return calOwnId ? encodeURIComponent(calOwnId) : "primary";
        const emp = (window.sfViewAsMind || window.sfViewAsEmployees || []).find(e => e.uid === viewed);
        return emp && emp.email ? encodeURIComponent(emp.email) : "primary";
    }
    async function fetchEvents(token, start, end, calId){
        const url = "https://www.googleapis.com/calendar/v3/calendars/" + (calId ? encodeURIComponent(calId) : activeCalendarId()) + "/events"
            + "?singleEvents=true&orderBy=startTime&maxResults=250"
            + "&timeMin=" + encodeURIComponent(start.toISOString())
            + "&timeMax=" + encodeURIComponent(end.toISOString());
        // lapozás: hosszabb időszaknál (pl. az Ügyfelek nézet negyedéve) 250-nél több esemény is lehet
        const items = []; let lapTok = "";
        for (let lap = 0; lap < 12; lap++){
            const res = await fetch(url + (lapTok ? "&pageToken=" + encodeURIComponent(lapTok) : ""), { headers: { Authorization: "Bearer " + token } });
            if (!res.ok){ const err = new Error("Naptár lekérési hiba: " + res.status); err.status = res.status; throw err; }
            const data = await res.json();
            items.push(...(data.items || []));
            if (!data.nextPageToken) break; lapTok = data.nextPageToken;
        }
        // törölni (az időpont már nincs meg) csak a saját fő naptár átnézése után szabad – egy csapat- vagy más naptárban a saját események nem szerepelnek
        const sajatFo = !calId && activeCalendarId() === "primary";
        try { if (typeof window.sfTpIdopontSync === "function") window.sfTpIdopontSync(items, start, end, sajatFo); } catch(_){}
        return items;
    }

    // Esemény-keresés (cím/leírás/helyszín) a naptár-eszköztár keresőjéhez.
    // Ésszerűen tág, de véges időablakban keres (fél év vissza, egy év előre) –
    // a valós használatban (időpontok, tervek) ez bőven lefedi a keresést, és
    // az orderBy=startTime a Google API-nál timeMin nélkül nem megbízható.
    // Keresés a cím / leírás / helyszín / résztvevők között: a fő naptárban ÉS a bekapcsolt többi naptárban,
    // egy év vissza – egy év előre; a mához legközelebbi találatok elöl (előbb a jövőbeliek).
    async function searchCalendarEvents(query){
        let token = getCalendarToken();
        if (!token || !query || !query.trim()) return [];
        const now = new Date();
        const timeMin = new Date(now.getTime() - 365*86400000), timeMax = new Date(now.getTime() + 365*86400000);
        const egy = async (calPath, kulso) => {
            const url = "https://www.googleapis.com/calendar/v3/calendars/" + calPath + "/events"
                + "?singleEvents=true&maxResults=100&q=" + encodeURIComponent(query.trim())
                + "&timeMin=" + encodeURIComponent(timeMin.toISOString()) + "&timeMax=" + encodeURIComponent(timeMax.toISOString());
            let res = await fetch(url, { headers: { Authorization: "Bearer " + token } });
            if (res.status === 401){ token = await reconnectCalendar(); res = await fetch(url, { headers: { Authorization: "Bearer " + token } }); }
            if (!res.ok) return [];
            return ((await res.json()).items || []).map(ev => (kulso ? Object.assign(ev, { _kulso: kulso.id, _naptar: kulso.nev, _szin: kulso.szin }) : ev));
        };
        let atf = []; try { atf = calAtfedok(); } catch(_){}
        const lst = (await Promise.all([egy(activeCalendarId()), ...atf.map(c => egy(encodeURIComponent(c.id), c).catch(() => []))])).flat();
        const lattuk = new Set(), ki = [];
        lst.forEach(ev => { const k = (ev.iCalUID || ev.id) + "|" + ((ev.start && (ev.start.dateTime || ev.start.date)) || ""); if (lattuk.has(k)) return; lattuk.add(k); ki.push(ev); });
        const t = ev => new Date(ev.start.dateTime || (ev.start.date + "T00:00:00")).getTime(), n0 = now.getTime() - 86400000;
        ki.sort((a, b) => { const ja = t(a) >= n0, jb = t(b) >= n0; if (ja !== jb) return ja ? -1 : 1; return ja ? t(a) - t(b) : t(b) - t(a); });
        return ki.slice(0, 30);
    }

    // ===== Statisztikák (aktuális hét vs. előző hét) =====
    const STAT_TYPES = [
        { label:"E",  test: s => ["E"].some(c => s.includes("(" + c + ")")) },
        { label:"TA", test: s => ["TA"].some(c => s.includes("(" + c + ")")) },
        { label:"SZ", test: s => ["SZ"].some(c => s.includes("(" + c + ")")) },
        { label:"F",  test: s => ["F1","F2"].some(c => s.includes("(" + c + ")")) },
    ];
    function statTypeOf(summary){
        const s = summary || "";
        for(let i=0;i<STAT_TYPES.length;i++)
            if(STAT_TYPES[i].test(s)) return i;
        return -1;
    }
    let statsBusy = false;
    let statsRetry = null;
    let statsWeekOffset = 0; // 0 = aktuális hét, 1 = következő hét
    let statsUtolso = { off: null, t: 0 };
    async function updateStats(token){
        const grid = document.getElementById("statsGrid");
        if(!grid) return;
        // A hét-jelölés a futó lekéréstől függetlenül azonnal frissül.
        const sw = document.getElementById("statsWeekSwitch");
        if(sw) sw.querySelectorAll("button").forEach(b => b.classList.toggle("active", +b.dataset.off === statsWeekOffset));
        // Ha épp fut egy lekérés, a hétváltás nem veszhet el: kis idő múlva újra.
        if(statsBusy){ clearTimeout(statsRetry); statsRetry = setTimeout(() => updateStats(), 400); return; }
        token = token || getCalendarToken();
        if(!token) return;
        if(statsUtolso.off === statsWeekOffset && Date.now() - statsUtolso.t < 60000) return;
        statsUtolso = { off: statsWeekOffset, t: Date.now() };
        statsBusy = true;
        try {
            const thisStart = addDays(startOfWeek(new Date()), statsWeekOffset * 7);
            const lastStart = addDays(thisStart, -7);
            const thisEnd   = addDays(thisStart, 7);
            const events = await fetchEvents(token, lastStart, thisEnd);
            const cur = STAT_TYPES.map(() => 0), prev = STAT_TYPES.map(() => 0);
            events.forEach(ev => {
                const ti = statTypeOf(ev.summary);
                if(ti < 0 || !ev.start) return;
                const d = new Date(ev.start.dateTime ? ev.start.dateTime : ((ev.start.date || "") + "T00:00:00"));
                if(isNaN(d)) return;
                if(d >= thisStart && d < thisEnd) cur[ti]++;
                else if(d >= lastStart && d < thisStart) prev[ti]++;
            });
            grid.innerHTML = `<div class="stat" id="statTp" title="Kontaktus: a 3-2-1 (Saját PÉNZEM) és a Saját KARRIEREM listában elért személyek – sikeres (✓) vagy sikertelen (✕) eredménnyel"></div>` + STAT_TYPES.map((t,i) => {
                const diff = cur[i] - prev[i];
                const cls = diff > 0 ? "" : (diff < 0 ? " down" : " flat");
                const arrow = diff > 0 ? "▲" : (diff < 0 ? "▼" : "=");
                const txt = diff === 0 ? "±0" : (diff > 0 ? "+" : "") + diff;
                return `<div class="stat"><div class="stat-label">${t.label}</div><div class="stat-num">${cur[i]}</div><span class="trend${cls}">${arrow} ${txt}</span><div class="stat-sub">az előző héthez képest</div></div>`;
            }).join("");
            if(typeof window.sfStatTp === "function") window.sfStatTp();
            // a TP-s ügyfelek lebeszélt időpontjai (Telefonparty): a következő 4 hét átnézése, legfeljebb 15 percenként
            if(!window.__tpSyncAt || Date.now() - window.__tpSyncAt > 15 * 60000){
                window.__tpSyncAt = Date.now();
                const t0 = addDays(startOfWeek(new Date()), -3); fetchEvents(token, t0, addDays(t0, 38)).catch(() => {});
                // a bekapcsolt többi naptár (pl. a csapatnaptár) – a csapattagok ügyfeleinek időpontjai miatt
                try { (typeof calAtfedok === "function" ? calAtfedok() : []).forEach(c => fetchEvents(token, t0, addDays(t0, 38), c.id).catch(() => {})); } catch(_){}
            }
        } catch(e){ /* csendes hiba – marad a helykitöltő */ }
        finally { statsBusy = false; }
    }

    // Átfedő események elrendezése egy napon belül, a Google Naptár logikája szerint:
    // az AZONOS kezdésűek egymás mellé kerülnek (elosztott szélesség), a KÉSŐBB
    // kezdődő átfedő esemény pedig behúzva, a másik fölé rajzolva jelenik meg –
    // és mindig a felül lévő (későbbi, jellemzően rövidebb) esemény kapja a
    // kattintást, hogy a kisebb blokk is kezelhető maradjon.
    function layoutOverlaps(list){
        list.sort((a,b) => a.startDec - b.startDec || b.endDec - a.endDec);
        // Azonos kezdésűek egy csoportba: ők egymás mellé kerülnek.
        const groups = [];
        for (const it of list){
            let g = groups.find(x => x.start === it.startDec);
            if (!g){ g = { start: it.startDec, items: [] }; groups.push(g); }
            g.items.push(it);
        }
        groups.forEach(g => {
            // A behúzás szintje az, hogy az esemény kezdetekor hány korábban
            // indult csoport tart még – nem a kezdések sorszáma. Így egy hosszú
            // eseménybe eső, egymást NEM fedő események mind egy szintre kerülnek,
            // a tényleges többszörös átfedés viszont továbbra is mélyebbre.
            // Egy szinttel a még futó korábbi csoportok legmélyebbike ALÁ (nem csak darabszám
            // szerint): így két, ugyanazon a szinten lévő esemény sosem fedi el egymást.
            const futo = groups.filter(x => x.start < g.start && x.items.some(e => e.endDec > g.start));
            const depth = futo.length ? Math.max(...futo.map(x => x.depth)) + 1 : 0;
            g.depth = depth;
            g.items.forEach((it, slot) => {
                it.depth = Math.min(depth, 4);
                it.slot = slot;
                it.slots = g.items.length;
            });
        });
    }


    // A naptárban megjelenő Google Task chipje. Az "egész nap" sorba kerül,
    // mert a Tasks API a due mezőben csak dátumot garantál – ha mégis van
    // időpont, az a chip elején látszik.
    function gtaskChip(t){
        const due = taskDue(t);
        const done = taskIsDone(t);
        const tm = taskTimeLabel(due);
        const chip = document.createElement("div");
        chip.className = "allday-ev allday-gtask" + (done ? " done" : "") + (t._vet ? " gt-vet" : "");
        if (!t._vet){ chip.dataset.gtask = t.id; chip.draggable = true; }
        chip.title = (t.title || "(névtelen feladat)") + " · " + (t.listTitle || "Feladatok")
            + (tm ? " · " + tm : "") + "\nKattints a kipipáláshoz, vagy húzd át másik napra / a rácsba időpontot adni neki";
        chip.innerHTML = `<span class="wk-task-dot${done ? " done" : ""}" style="--c:#64748b"></span>`
            + (tm ? `<b>${tm}</b> ` : "") + escM(t.title || "(névtelen feladat)");
        return chip;
    }
    function renderTimeEvents(cols, events, tasks){
        const n = cols.length;
        const canvas = document.getElementById("wkCanvas");
        const alldayCells = document.querySelectorAll("#wkAllday .cell");
        // Újrarajzoláskor (előbb a gyorsítótárból, aztán a friss Google-adatból) a rács megmarad –
        // a korábban kirajzolt eseményeket, feladatokat és utazási sávokat előbb levesszük, különben duplán látszanának.
        if (canvas) canvas.querySelectorAll(".wk-ev, .wk-gtask, .wk-travel").forEach(x => x.remove());
        alldayCells.forEach(c => { c.innerHTML = ""; });
        const maxH = (END_H - START_H) * ROW;
        // A Google Tasks a nap tetején, az egész napos események előtt – kivéve
        // amelyikhez a Feladatok oldalon időpontot adtál: az a rácsba, a saját
        // helyére kerül. (Külön blokk, nem az események átfedés-számításában:
        // a feladat nem foglal idősávot, csak egy jelölő az adott percnél.)
        (tasks || []).forEach(t => {
            const due = taskDue(t); if(!due) return;
            const idx = colIndexOf(cols, new Date(due.ymd + "T00:00:00"));
            if(idx < 0) return;
            if(!due.timed){
                if(alldayCells[idx]) alldayCells[idx].appendChild(gtaskChip(t));
                return;
            }
            const top = (due.d.getHours() + due.d.getMinutes()/60 - START_H) * ROW;
            if(top < 0 || top >= maxH || !canvas){
                if(alldayCells[idx]) alldayCells[idx].appendChild(gtaskChip(t));   // a látható sávon kívül: maradjon látható
                return;
            }
            const block = gtaskChip(t);
            block.className = "wk-gtask" + (taskIsDone(t) ? " done" : "") + (t._vet ? " gt-vet" : "");
            block.draggable = !t._vet;
            block.title = (t.title || "(névtelen feladat)") + " · " + (t.listTitle || "Feladatok")
                + (t._vet ? "\nIsmétlődő feladat – ez egy következő alkalom (a mostani kipipálása után kerül a listába)" : "\nKattints a kipipáláshoz, vagy húzd át másik napra / időpontra");
            block.style.left = `calc(${idx * (100/n)}% + 3px)`;
            block.style.width = `calc(${100/n}% - 6px)`;
            block.style.top = top + "px";
            canvas.appendChild(block);
        });
        const timed = [];
        events.forEach(ev => {
            const { clean, status } = parseValidation(ev.summary);
            const hex = eventColorHex(ev, clean);
            // Egész napos és a legalább 24 órás esemény: az "egész nap" sorban, minden
            // érintett napon; a folytatást a chip lapos széle jelzi.
            if (!ev.start.dateTime || evSavos(ev)){
                const napok = evNapok(ev), timedSav = !!ev.start.dateTime;
                const sT = timedSav ? new Date(ev.start.dateTime) : null, eT = timedSav ? new Date(ev.end.dateTime) : null;
                napok.forEach((nap, ni) => {
                    const idx = colIndexOf(cols, nap);
                    if (idx < 0) return;
                    const chip = document.createElement("div");
                    const chipTask = evKind(ev) === "task";
                    chip.className = "allday-ev" + (chipTask ? " allday-task" : "")
                        + (napok.length > 1 && ni > 0 ? " folyt-be" : "") + (napok.length > 1 && ni < napok.length - 1 ? " folyt-ki" : "");
                    if (chipTask){
                        chip.style.borderLeft = "4px solid " + hex;
                    } else if (calStyle === "apple"){
                        chip.style.background = appleBg(hex);
                        chip.style.color = appleTx(hex);
                    } else if (calStyle === "light"){
                        chip.style.background = tintHex(hex);
                        chip.style.color = deepHex(hex);
                        chip.style.borderLeft = "3px solid " + hex;
                    } else if (calStyle === "outline"){
                        chip.style.background = "#ffffff";
                        chip.style.color = hex;
                        chip.style.border = "1.5px solid " + hex;
                    } else if (calStyle === "gradient"){
                        chip.style.background = `linear-gradient(135deg, ${gradTopHex(hex)}, ${hex} 60%, ${gradBotHex(hex)})`;
                        chip.style.color = "#ffffff";
                    } else {
                        // "split"-nél egy egysoros chipen nincs hely két sávra –
                        // itt a telt színnel egyezik meg.
                        chip.style.background = hex;
                        chip.style.color = contrastTextColor(hex);
                    }
                    chip.style.fontWeight = "600";
                    chip.draggable = true;
                    chip.dataset.eventId = ev.id || "";
                    chip.dataset.title = ev.summary || "";
                    // a sávos időpontos esemény a rácsba húzva is megtartja a hosszát
                    if (timedSav) chip.dataset.durationMin = String(Math.round((eT - sT) / 60000));
                    const tart = napok.length > 1 ? ` (${napok.length} nap: ${fmtDay(napok[0])} – ${fmtDay(napok[napok.length - 1])})` : "";
                    chip.title = (clean || "(névtelen)") + tart + " — húzd a naptárba időpontot adni neki";
                    const elo = timedSav && ni === 0 ? `<b>${pad2(sT.getHours())}:${pad2(sT.getMinutes())}&nbsp;</b>` : "";
                    const uto = timedSav && ni === napok.length - 1 && napok.length > 1 ? `<b>&nbsp;→&nbsp;${pad2(eT.getHours())}:${pad2(eT.getMinutes())}</b>` : "";
                    chip.innerHTML = (chipTask ? `<span class="wk-task-dot${status === "yes" ? " done" : status === "no" ? " no" : ""}" style="--c:${hex}"></span>` : "")
                        + elo + escM(chipTask ? (clean || "(névtelen)") : statusTitle(clean, status)) + uto;
                    alldayCells[idx].appendChild(chip);
                    if (ev.id && ev.id === pendingHighlightId){
                        chip.classList.add("cal-highlight");
                        setTimeout(() => chip.scrollIntoView({ block: "center", behavior: "smooth" }), 30);
                        pendingHighlightId = null;
                    }
                });
                return;
            }
            const s = new Date(ev.start.dateTime), e = new Date(ev.end.dateTime);
            // A záró napon a folytatás: a nap elejétől a végéig (éjfélkor záró eseménynél nincs)
            if (!sameDay(s, e) && (e.getHours() || e.getMinutes())){
                const i2 = colIndexOf(cols, e), endDec2 = e.getHours() + e.getMinutes()/60;
                if (i2 >= 0 && endDec2 > START_H){
                    let h2 = (Math.min(endDec2, END_H) - START_H) * ROW;
                    if (h2 > 0) timed.push({ ev, clean, status, hex, s: new Date(e.getFullYear(), e.getMonth(), e.getDate()), e, evS: s, folyt: true, idx: i2,
                        startDec: START_H, endDec: Math.min(endDec2, END_H), top: 0, height: Math.max(18, h2), kind: evKind(ev), depth:0, slot:0, slots:1 });
                }
            }
            const idx = colIndexOf(cols, s);
            if (idx < 0) return;
            const startDec = s.getHours() + s.getMinutes()/60;
            // Éjfélkor végződő (vagy másnapra átnyúló) eseménynél a getHours() 0-t ad,
            // ami negatív magasságot eredményezne – ilyenkor a rács aljáig tart.
            let endDec = e.getHours() + e.getMinutes()/60;
            if (endDec <= startDec || !sameDay(s, e)) endDec = END_H;
            let top = (startDec - START_H) * ROW;
            let height = Math.max(18, (endDec - startDec) * ROW);
            if (top < 0){ height += top; top = 0; }
            if (top >= maxH) return;
            if (top + height > maxH) height = maxH - top;
            timed.push({ ev, clean, status, hex, s, e, idx, startDec, endDec, top, height, kind: evKind(ev), depth:0, slot:0, slots:1 });
        });

        // Átfedés (az Apple Naptárban is így): az azonos időben kezdődők egymás mellé, a futó
        // esemény belsejében később kezdődő pedig kicsit beljebb húzva, rá.
        for (let c = 0; c < n; c++) layoutOverlaps(timed.filter(t => t.idx === c));

        const colPct = 100 / n;
        const INDENT = calStyle === "apple" ? 10 : 14;   // behúzás átfedésenként (px)
        const TITLE_LINE_H = 14;                 // a cím egy sorának magassága (11px × 1.25)
        const LOC_LINE_H = 13;                   // a helyszín-sor magassága (10px × 1.2 + margó)
        const LOC_MIN_W = 54;                    // ennél keskenyebb blokkon a helyszín olvashatatlanul csonkolódna
        timed.forEach(t => {
            const indent = t.depth * INDENT;
            const pad = calStyle === "apple" ? 4 + indent : 6 + indent + t.depth * 4;   // teljes vízszintes levonás
            const slotW = `((${colPct}% - ${pad}px) / ${t.slots})`;
            const left = `calc(${t.idx*colPct}% + ${(calStyle === "apple" ? 2 : 3) + indent}px + ${slotW} * ${t.slot})`;
            const width = `calc(${slotW}${t.slots > 1 ? " - 3px" : ""})`;
            const hh = pad2(t.s.getHours()) + ":" + pad2(t.s.getMinutes());
            const hhKiir = calStyle === "apple" && !t.folyt ? `${t.s.getHours()}:${pad2(t.s.getMinutes())}–${t.e.getHours()}:${pad2(t.e.getMinutes())}` : hh;
            const div = document.createElement("div");
            const isTask = t.kind === "task";
            // A feladatoknak (isTask) saját, calStyle-tól független megjelenésük
            // van (lásd PR "esemény vagy feladat" – fehér, bal szegéllyel); minden
            // más esemény az öt naptár-stílus egyikét kapja.
            const mode = isTask ? "task" : calStyle;
            const modeClass = { task:" wk-task", apple:" wk-ev-apple", light:" wk-ev-light", outline:" wk-ev-outline", gradient:" wk-ev-gradient", split:" wk-ev-split" }[mode] || "";
            div.className = "wk-ev" + modeClass;
            { const me = evMeghivo(t.ev); if (me && me.responseStatus === "needsAction") div.classList.add("wk-meghivo"); else if (me && me.responseStatus === "tentative") div.classList.add("wk-talan"); }
            div.draggable = true;
            if (mode === "task"){
                div.style.background = calSotet() ? "#202b3b" : "#ffffff";
                div.style.color = calSotet() ? CAL_SOTET_TX : "#1c2b45";
                div.style.borderLeft = "4px solid " + t.hex;
            } else if (mode === "apple"){
                div.style.background = appleBg(t.hex);
                div.style.color = appleTx(t.hex);
                div.style.borderLeft = "3px solid " + appleHex(t.hex);
            } else if (mode === "light"){
                div.style.background = tintHex(t.hex);
                div.style.color = deepHex(t.hex);
                div.style.borderLeft = "3px solid " + t.hex;
            } else if (mode === "outline"){
                div.style.background = "#ffffff";
                div.style.color = t.hex;
                div.style.border = "1.5px solid " + t.hex;
            } else if (mode === "gradient"){
                div.style.background = `linear-gradient(135deg, ${gradTopHex(t.hex)} 0%, ${t.hex} 55%, ${gradBotHex(t.hex)} 100%)`;
                div.style.color = "#ffffff";
            } else {   // "solid" és "split" – teli alapszín (a "split" az alsó sávban sötétít)
                div.style.background = t.hex;
                div.style.color = mode === "split" ? "#ffffff" : contrastTextColor(t.hex);
            }
            // Az átfedésben felül lévő blokk fehér kerettel válik el az alatta lévőtől.
            const kor = calSotet() ? "#111a26" : "#fff";
            const ring = t.depth > 0 ? `0 0 0 2px ${kor}, ` : "";
            div.style.boxShadow =
                mode === "apple" ? `0 0 0 1px ${kor}`
                : mode === "task" ? ring + (calSotet() ? "inset 0 0 0 1px #33435a" : "inset 0 0 0 1px #dbe3ee") + (t.depth > 0 ? ", 0 3px 10px rgba(15,35,70,.18)" : ", 0 1px 3px rgba(15,35,70,.10)")
                : mode === "light" ? ring + `inset 0 0 0 1px ${hexToRgba(t.hex, .3)}` + (t.depth > 0 ? ", 0 3px 10px rgba(15,35,70,.18)" : "")
                : mode === "outline" ? ring + (t.depth > 0 ? "0 3px 10px rgba(15,47,95,.16)" : "0 1px 3px rgba(15,47,95,.08)")
                : mode === "gradient" ? ring + (t.depth > 0 ? `0 5px 16px ${hexToRgba(t.hex, .55)}` : `0 4px 12px ${hexToRgba(t.hex, .45)}`)
                : mode === "split" ? ring + (t.depth > 0 ? `0 4px 12px ${hexToRgba(t.hex, .45)}` : `0 3px 10px ${hexToRgba(t.hex, .4)}`)
                : ring + (t.depth > 0 ? `0 3px 10px ${hexToRgba(t.hex, .45)}` : `0 2px 6px ${hexToRgba(t.hex, .35)}`);
            div.style.zIndex = String(1 + t.depth);
            div.style.left = left;
            div.style.width = width;
            div.style.top = t.top + "px";
            div.style.height = t.height + "px";
            div.dataset.eventId = t.ev.id || "";
            div.dataset.title = t.ev.summary || "";
            div.dataset.durationMin = Math.round((t.e - (t.evS || t.s)) / 60000);
            if (t.folyt){ div.draggable = false; div.classList.add("wk-folyt"); }
            // Rövid (30 percnél kisebb) eseménynél nem fér ki két sor – ott csak a cím.
            const durMin = Math.round((t.e - t.s) / 60000);
            // ...és akkor sem, ha a blokk magassága nem enged meg egy cím- és egy
            // idő-sort – félbevágott időpont helyett inkább ne látszódjon.
            const showTime = durMin >= 30 && (t.height - 8) >= TITLE_LINE_H + 13;

            // A cím annyi sorban jelenik meg, amennyi a blokk magasságából kifér;
            // ami nem fér ki, az "…"-tal záródik (nem lóg ki, nem vágódik félbe).
            // Nagyon alacsony blokknál a függőleges belső margó elvenné a cím helyét.
            const padY = t.height < 26 ? 1 : 4;
            if (padY !== 4) div.style.padding = padY + "px 7px";
            const availAll = t.height - 2*padY - (showTime ? 13 : 0);
            // A helyszín csak akkor kerül ki, ha a cím egy sora (és az időpont)
            // mellett még egy teljes sor elfér – félbevágott szöveg helyett
            // inkább ne látszódjon. A tooltip továbbra is megmutatja.
            const locText = String(t.ev.location || "").trim();
            // Az időpont előbbre való a helyszínnél: ha az nem látszik, ez sem.
            const showLoc = !!locText && showTime && (availAll - TITLE_LINE_H) >= LOC_LINE_H;
            const avail = availAll - (showLoc ? LOC_LINE_H : 0);
            const lines = Math.max(1, Math.floor(avail / TITLE_LINE_H));
            // Ha a helyszín a blokk szélessége miatt mégis kimarad, a cím
            // visszakapja az érte feláldozott sort (lásd a lentebbi ellenőrzést).
            if (showLoc) div.dataset.noLocLines = String(Math.max(1, Math.floor(availAll / TITLE_LINE_H)));
            // Feladatnál a ✅/❌ helyett a cím elé rajzolt karika mutatja az állapotot.
            const dot = isTask
                ? `<span class="wk-task-dot${t.status === "yes" ? " done" : t.status === "no" ? " no" : ""}" style="--c:${t.hex}"></span>`
                : "";
            const label = isTask ? (t.clean || "(névtelen)") : statusTitle(t.clean, t.status);
            const titleHtml = `<span class="wk-ev-title" style="-webkit-line-clamp:${lines}">${dot}${escM(label)}</span>`;
            // Google Meet: az időpont mellé kerül egy kattintható ikon, mert a
            // blokk magassága ritkán enged meg még egy teljes sort. A kattintást
            // a naptár kattintáskezelője átengedi (.wk-ev-meet), így az esemény
            // szerkesztője helyett egyből a hívás nyílik.
            const wkMeetUrl = getMeetLink(t.ev);
            const wkMeetHtml = wkMeetUrl
                ? `<a class="wk-ev-meet" draggable="false" href="${escM(wkMeetUrl)}" target="_blank" rel="noopener" title="Csatlakozás a Google Meethez">${calSvg("video")}</a>`
                : "";
            const timeLocHtml = `${showTime ? `<span class="wk-ev-head">${isTask ? calSvg("clock") : ""}<b>${hhKiir}</b>${wkMeetHtml}</span>` : ""}
                ${showLoc ? `<span class="wk-ev-loc">${calSvg("pin")}<span>${escM(locText)}</span></span>` : ""}`;
            div.innerHTML = mode === "split"
                // "Kétszínű sáv": a cím és az időpont/helyszín külön, saját hátterű
                // sávba kerül (lásd .wk-ev-split CSS) – a sötétebb alsó sávat a
                // splitDeepHex adja, ugyanazzal a padY-jal, mint a többi stílus.
                ? `<span class="wk-ev-del" title="Törlés">×</span>
                    <div class="wk-ev-split-top" style="padding:${padY}px 7px 2px;">${titleHtml}</div>
                    ${(showTime || showLoc) ? `<div class="wk-ev-split-bot" style="background:${splitDeepHex(t.hex)};padding:2px 7px ${padY}px;">${timeLocHtml}</div>` : ""}`
                : `<span class="wk-ev-del" title="Törlés">×</span>
                    ${titleHtml}
                    ${timeLocHtml}`;
            // Átméretezés: a blokk felső / alsó szélét húzva a kezdés / vége 15 percenként állítható
            // (csak időpontos, egynapos, szerkeszthető eseménynél).
            if (!t.folyt && t.ev.start && t.ev.start.dateTime && evNapok(t.ev).length <= 1 && !(t.ev._kulso && !t.ev._iras))
                div.insertAdjacentHTML("beforeend", '<span class="wk-ev-rs fel" title="Húzd: kezdés"></span><span class="wk-ev-rs le" title="Húzd: vége"></span>');
            // Meghívott esemény (más szervezte) a saját nézetben: a szervező monogramja a jobb felső sarokban.
            const szervMono = !isTask && evSzervMono(t.ev);
            if (szervMono){
                div.classList.add("wk-meghivott");
                div.insertAdjacentHTML("beforeend", `<span class="wk-ev-szerv" style="background:${t.hex}" title="Meghívó: ${escM(szervMono.nev)}">${escM(szervMono.m)}</span>`);
            }
            div.title = (t.clean || "") + " — " + hh + (szervMono ? "\nMeghívó: " + szervMono.nev : "") + (t.ev.location ? " @ " + t.ev.location : "")
                + (wkMeetUrl ? "\nGoogle Meet: " + wkMeetUrl : "");
            // Utazási idő: nem külön esemény, hanem az esemény fölé rajzolt szürke
            // sáv – ugyanolyan széles, mint maga az esemény, és ugyanarra kattint.
            const travelMin = parseInt((((t.ev.extendedProperties || {}).private || {}).sfTravelMin), 10) || 0;
            if (travelMin > 0){
                let tHeight = Math.max(16, travelMin / 60 * ROW);
                let tTop = t.top - tHeight;
                if (tTop < 0){ tHeight += tTop; tTop = 0; }
                if (tHeight >= 12){
                    const tr = document.createElement("div");
                    tr.className = "wk-travel";
                    tr.style.left = left;
                    tr.style.width = width;
                    tr.style.top = tTop + "px";
                    tr.style.height = tHeight + "px";
                    tr.style.zIndex = String(1 + t.depth);
                    tr.dataset.eventId = t.ev.id || "";
                    tr.dataset.title = t.ev.summary || "";
                    tr.innerHTML = `${calSvg("car")}<span>${travelMin} perc utazás</span>`;
                    tr.title = travelMin + " perc utazás";
                    canvas.appendChild(tr);
                }
            }
            canvas.appendChild(div);
            if (t.ev.id && t.ev.id === pendingHighlightId){
                div.classList.add("cal-highlight");
                setTimeout(() => div.scrollIntoView({ block: "center", behavior: "smooth" }), 30);
                pendingHighlightId = null;
            }
        });

        // Szélesség-ellenőrzés: a keskeny (egymás mellé tolt, átfedő) blokkokon a
        // helyszín csak pár karakterre csonkolódna, ott inkább elhagyjuk. Minden
        // blokk kirakása után, egyetlen olvasási körben – így nincs layout-thrash.
        canvas.querySelectorAll(".wk-ev-loc").forEach(el => {
            if (el.clientWidth >= LOC_MIN_W) return;
            const box = el.closest(".wk-ev");
            el.remove();
            const title = box && box.querySelector(".wk-ev-title");
            if (title && box.dataset.noLocLines) title.style.setProperty("-webkit-line-clamp", box.dataset.noLocLines);
        });
    }

    // ===== Naptárba húzás → esemény típus + mentés =====
    // Minden esemény-típusnak saját Google Calendar-színe van (colorId) –
    // ez adja az esemény tényleges színét a naptárban.
    // ovb = az OVB-s tevékenységekhez tartozó típus (a felvitel-modal "OVB" füle);
    // a többi a magánjellegű "Nem OVB" fülre kerül.
    const EVENT_TYPES = [
        { label: "Elemzés",     suffix: "E",  unit: false, colorId: "2", ovb: true },  // Zöld
        { label: "Tanácsadás",  suffix: "TA", unit: true,  colorId: "2", ovb: true },  // Zöld
        { label: "Szerviz",     suffix: "SZ", unit: true,  colorId: "2", ovb: true },  // Zöld
        { label: "Telefonparty",suffix: null, unit: false, colorId: "2", ovb: true },  // Zöld – nincs külön toldalék, a cím rendszerint tartalmazza a szót (lásd STAT_TYPES)
        { label: "Felvételi 1", suffix: "F1", unit: false, colorId: "6", ovb: true },  // Narancssárga
        { label: "Felvételi 2", suffix: "F2", unit: false, colorId: "6", ovb: true },  // Narancssárga
        { label: "Munkatársnyerő", suffix: null, unit: false, colorId: "6", ovb: true }, // Narancssárga
        { label: "PG",          suffix: null, unit: false, colorId: "7", ovb: true },  // Kék
        { label: "Oktatás",     suffix: null, unit: false, colorId: "7", ovb: true },  // Kék
        { label: "Training",    suffix: null, unit: false, colorId: "7", ovb: true },  // Kék
        { label: "Vezetőségi",  suffix: null, unit: false, colorId: "7", ovb: true },  // Kék
        { label: "Rendezvény",  suffix: null, unit: false, colorId: "7", ovb: true },  // Kék
        { label: "Munka",       suffix: null, unit: false, colorId: "8", ovb: false }, // Szürke
        { label: "Egyéb",       suffix: null, unit: false, colorId: "5", ovb: false }, // Citromsárga
        { label: "Sport",       suffix: null, unit: false, colorId: "3", ovb: false }, // Lila
    ];
    // Az egyéni ismétlődés napjai (RRULE BYDAY kódok), hétfővel kezdve.
    // jsDay = a Date.getDay() szerinti sorszám, hogy az ejtés napját elő tudjuk jelölni.
    const RRULE_DAYS = [
        { code:"MO", label:"H",   jsDay:1 },
        { code:"TU", label:"K",   jsDay:2 },
        { code:"WE", label:"Sze", jsDay:3 },
        { code:"TH", label:"Cs",  jsDay:4 },
        { code:"FR", label:"P",   jsDay:5 },
        { code:"SA", label:"Szo", jsDay:6 },
        { code:"SU", label:"V",   jsDay:0 },
    ];
    const pad2 = n => String(n).padStart(2, "0");
    const localIso = d => `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}:00`;
    const ymd = d => `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;

    function slotFromEvent(canvas, e){
        const n = currentColumns.length || 1;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left, y = e.clientY - rect.top;
        const idx = Math.min(n-1, Math.max(0, Math.floor(x / (rect.width / n))));
        let minutes = START_H * 60 + (y / ROW) * 60;
        minutes = Math.round(minutes / 15) * 15;               // 15 perces rács
        return { idx, minutes };
    }

    // Meglévő naptár-esemény húzása (áthelyezés) – a wk-ev elemek dragstart-ja tölti fel.
    let draggingEvent = null;   // { id, durationMin }
    // Melyik FELADAT-ot húzzuk épp. A dragover-ben a dataTransfer tartalma
    // biztonsági okból nem olvasható, ezért kell külön jelző: enélkül az
    // "egész nap" sáv nem tudná, hogy elfogadhatja-e a ledobást.
    let draggingTaskId = null;
    // Feladat áthelyezése a naptárban: a DÁTUM a Google Tasksba megy, az ÓRA a
    // saját mellék-táblánkba (a Tasks nem tud órát tárolni). minutes === null
    // esetén (az "egész nap" sávba húzva) az óra törlődik.
    async function taskMoveTo(id, day, minutes){
        const t = taskById(id); if(!t) return;
        const d = new Date(day); d.setHours(0,0,0,0);
        const hm = (minutes == null) ? "" : pad2(Math.floor(minutes/60)) + ":" + pad2(minutes % 60);
        try {
            await taskSaveFields(t, { date: ymd(d), hm });
            refreshPGViews();
            initCalendar();
        } catch(e){
            if(e && e.metaOnly){
                // A nap átállt a Google Tasksban, csak az óra nem mentődött.
                refreshPGViews(); initCalendar();
                alert("A feladat átkerült a másik napra, de az ÓRÁT nem sikerült elmenteni: " + e.message);
                return;
            }
            alert("Nem sikerült áthelyezni a feladatot: " + (e.message || e));
        }
    }
    function wireEventDrag(){
        const canvas = document.getElementById("wkCanvas");
        if (!canvas) return;
        canvas.addEventListener("dragstart", e => {
            // Időponttal ellátott feladat a rácsban – húzható, mint bármi más.
            const gt = e.target.closest(".wk-gtask[data-gtask]");
            if (gt){
                const t = gtTasks.find(x => x.id === gt.dataset.gtask);
                draggingEvent = null;
                draggingTaskId = gt.dataset.gtask;
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", JSON.stringify({
                    name: (t && t.title) || gt.textContent.trim(), list: "task", taskId: draggingTaskId }));
                gt.classList.add("dragging");
                return;
            }
            const host = e.target.closest(".wk-ev");
            if (!host || !host.dataset.eventId) return;
            draggingEvent = { id: host.dataset.eventId, durationMin: +host.dataset.durationMin || 60 };
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", JSON.stringify({ type: "reschedule", eventId: draggingEvent.id }));
            host.classList.add("dragging");
        });
        canvas.addEventListener("dragend", e => {
            const host = e.target.closest(".wk-ev, .wk-gtask");
            if (host) host.classList.remove("dragging");
            draggingEvent = null; draggingTaskId = null;
        });
    }

    // Esemény átméretezése a szélénél fogva (egér és érintés): élő előnézet az új időponttal,
    // elengedéskor mentés. Utána egy pillanatig nem nyílik meg a szerkesztő (a kattintás része volt).
    let wkRsIdo = 0, wkRsAktiv = false;
    // A blokk maga húzható (áthelyezés) – ha a szélét fogták meg, a böngésző saját húzását letiltjuk,
    // különben a Chrome az átméretezés helyett áthelyezést indítana.
    document.addEventListener("dragstart", e => { if (wkRsAktiv){ e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    document.addEventListener("mousedown", e => { if (e.target.closest && e.target.closest(".wk-ev-rs")) e.preventDefault(); }, true);
    document.addEventListener("pointerdown", e => {
        const fog = e.target.closest && e.target.closest(".wk-ev-rs"); if (!fog || e.button > 0) return;
        const host = fog.closest(".wk-ev"), id = host && host.dataset.eventId, ev = id && eventsById[id];
        if (!ev || !ev.start || !ev.start.dateTime) return;
        e.preventDefault(); e.stopPropagation();
        const fel = fog.classList.contains("fel"), y0 = e.clientY, top0 = parseFloat(host.style.top) || 0, h0 = parseFloat(host.style.height) || 0;
        const s0 = new Date(ev.start.dateTime), e0 = new Date(ev.end.dateTime), lep = ROW / 4;
        const durLep = Math.max(1, Math.round((e0 - s0) / 900000));
        const napVege = new Date(s0); napVege.setHours(24, 0, 0, 0);
        const maxLe = Math.floor((napVege - e0) / 900000), maxFel = -Math.floor((s0 - new Date(s0).setHours(START_H, 0, 0, 0)) / 900000);
        wkRsAktiv = true; host.draggable = false; host.classList.add("wk-rs-aktiv");
        const cimke = document.createElement("span"); cimke.className = "wk-rs-cimke"; host.parentNode.appendChild(cimke);
        const cimkeHely = () => { cimke.style.left = host.offsetLeft + "px"; cimke.style.top = (host.offsetTop + host.offsetHeight + 3) + "px"; };
        const hmK = d => d.getHours() + ":" + pad2(d.getMinutes());
        let dPerc = 0;
        const ujIdok = () => fel ? [new Date(s0.getTime() + dPerc * 60000), e0] : [s0, new Date(e0.getTime() + dPerc * 60000)];
        const mozog = ev2 => {
            let l = Math.round((ev2.clientY - y0) / lep);
            l = fel ? Math.max(maxFel, Math.min(l, durLep - 1)) : Math.min(maxLe, Math.max(l, 1 - durLep));
            dPerc = l * 15;
            if (fel){ host.style.top = (top0 + l * lep) + "px"; host.style.height = (h0 - l * lep) + "px"; }
            else host.style.height = (h0 + l * lep) + "px";
            const [ns, ne] = ujIdok(), p = Math.round((ne - ns) / 60000);
            cimke.textContent = `${hmK(ns)}–${hmK(ne)} · ${p % 60 ? (p >= 60 ? Math.floor(p / 60) + " ó " + p % 60 + " p" : p + " p") : p / 60 + " ó"}`;
            cimkeHely();
        };
        mozog(e);
        const vege = () => {
            window.removeEventListener("pointermove", mozog); window.removeEventListener("pointerup", vege); window.removeEventListener("pointercancel", vege);
            wkRsIdo = Date.now(); wkRsAktiv = false;
            if (!dPerc){ host.style.top = top0 + "px"; host.style.height = h0 + "px"; cimke.remove(); host.classList.remove("wk-rs-aktiv"); host.draggable = true; return; }
            const [ns, ne] = ujIdok();
            cimke.textContent += " · mentés…";
            rescheduleEvent(id, ns, Math.round((ne - ns) / 60000));
        };
        window.addEventListener("pointermove", mozog); window.addEventListener("pointerup", vege); window.addEventListener("pointercancel", vege);
    }, true);
    async function rescheduleEvent(id, newStart, durationMin){
        if (kulsoCsakOlvas(id)) return;
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Budapest";
        const newEnd = new Date(newStart.getTime() + durationMin * 60000);
        // Ismétlődő esemény: rákérdezünk, hogy csak ez az alkalom vagy az egész sorozat mozduljon.
        const ev = eventsById[id];
        if (isRecurring(ev)){
            const scope = await askRecurringScope(parseValidation(ev.summary || "").clean, "áthelyezés");
            if (!scope){ initCalendar(); return; }
            if (scope === "all"){
                try { await sorozatAthelyez(ev, newStart, durationMin, tz); initCalendar(); }
                catch (e){ alert("Nem sikerült áthelyezni a sorozatot: " + (e.message || e)); initCalendar(); }
                return;
            }
        }
        // azonnal az új helyén rajzoljuk (a Google válasza csak megerősíti)
        if (ev) { calCacheEsemeny(Object.assign({}, ev, { start: { dateTime: localIso(newStart), timeZone: tz }, end: { dateTime: localIso(newEnd), timeZone: tz } })); initCalendar(); }
        try {
            await updateCalendarEvent(id, {
                // A "date" mezőt explicit null-lal töröljük – ha az esemény korábban
                // egész napos volt, a PATCH önmagában nem cserélné le, és a "date" +
                // "dateTime" együtt 400-as "Invalid start time" hibát ad.
                start: { date: null, dateTime: localIso(newStart), timeZone: tz },
                end:   { date: null, dateTime: localIso(newEnd),   timeZone: tz }
            });
            initCalendar();
        } catch (e){ calCache = []; initCalendar(); alert("Nem sikerült áthelyezni az eseményt: " + (e.message || e)); }
    }

    // A teljes sorozat áthelyezése: a mester-esemény kezdete annyi nappal tolódik, amennyivel
    // a húzott alkalom, az időpont és a hossz pedig az új lesz. A heti szabály napjai (BYDAY)
    // ugyanennyivel tolódnak, így pl. a szerdai sorozatból csütörtöki lesz.
    async function sorozatAthelyez(ev, newStart, durationMin, tz){
        const masterId = seriesIdOf(ev);
        const master = await getCalendarEvent(masterId);
        const napKezd = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
        const regi = new Date(ev.start.dateTime || (ev.start.date + "T00:00:00"));
        const eltol = Math.round((napKezd(newStart) - napKezd(regi)) / 86400000);
        const mS0 = new Date(master.start.dateTime || (master.start.date + "T00:00:00"));
        const mS = addDays(mS0, eltol); mS.setHours(newStart.getHours(), newStart.getMinutes(), 0, 0);
        const mE = new Date(mS.getTime() + durationMin * 60000);
        const body = {
            start: { date: null, dateTime: localIso(mS), timeZone: tz },
            end:   { date: null, dateTime: localIso(mE), timeZone: tz }
        };
        if (eltol && master.recurrence && master.recurrence.length){
            const NAPOK = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
            const tolt = k => NAPOK[(((NAPOK.indexOf(k) + eltol) % 7) + 7) % 7];
            body.recurrence = master.recurrence.map(sor => !/^RRULE:/i.test(sor) ? sor
                : sor.replace(/BYDAY=([^;]+)/i, (m, lista) => "BYDAY=" + lista.split(",").map(x => {
                    const mm = /^([+-]?\d*)(SU|MO|TU|WE|TH|FR|SA)$/i.exec(x.trim()); return mm ? mm[1] + tolt(mm[2].toUpperCase()) : x; }).join(",")));
        }
        return updateCalendarEvent(masterId, body);
    }

    // Időzített esemény egész naposra váltása (az "egész nap" sávba húzáskor).
    // Az "end" itt is KIZÁRÓLAGOS, ezért a következő nap kerül bele. A "dateTime"/
    // "timeZone" explicit null-lal törlődik, ugyanazon okból, mint fent.
    async function convertToAllDay(id, day){
        if (kulsoCsakOlvas(id)) return;
        const start = new Date(day); start.setHours(0, 0, 0, 0);
        // a többnapos esemény a napjainak számát megtartja
        const ev = eventsById[id], napDb = ev ? Math.max(1, evNapok(ev).length) : 1;
        try {
            await updateCalendarEvent(id, {
                start: { dateTime: null, timeZone: null, date: ymd(start) },
                end:   { dateTime: null, timeZone: null, date: ymd(addDays(start, napDb)) }
            });
            initCalendar();
        } catch (e){ alert("Nem sikerült egész naposra állítani: " + (e.message || e)); }
    }

    // Az "egész nap" sáv üres helyére kattintva egész napos esemény vehető fel
    // az adott napra (a meglévő chipekre kattintás a szerkesztőt nyitja).
    // Ugyanez a sáv fogadja is a naptár-rácsból ide húzott eseményt (egész
    // naposra váltja), és a saját chipjei is kihúzhatók onnan időpontot kapni
    // (a "reschedule" payloadot a #wkCanvas drop-kezelője már úgyis kezeli).
    function wireAllDayClicks(cols){
        const row = document.getElementById("wkAllday");
        document.querySelectorAll("#wkAllday .cell").forEach((cell, i) => {
            cell.style.cursor = "pointer";
            cell.addEventListener("click", e => {
                if (e.target.closest(".allday-ev")) return;
                const d = new Date(cols[i]);
                d.setHours(0, 0, 0, 0);
                openEventModal(d, { allDay: true });
            });
        });
        if (!row) return;
        const cellOf = e => e.target.closest(".cell");
        const clearDropTarget = () => row.querySelectorAll(".cell.allday-drop-target").forEach(c => c.classList.remove("allday-drop-target"));
        row.addEventListener("dragover", e => {
            if (!draggingEvent && !draggingTaskId) return;
            const cell = cellOf(e); if (!cell) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
            clearDropTarget();
            cell.classList.add("allday-drop-target");
        });
        row.addEventListener("dragleave", e => { if (!row.contains(e.relatedTarget)) clearDropTarget(); });
        row.addEventListener("drop", e => {
            clearDropTarget();
            const cell = cellOf(e);
            if (!cell || (!draggingEvent && !draggingTaskId)) return;
            e.preventDefault();
            const raw = e.dataTransfer.getData("text/plain") || "";
            let payload; try { payload = JSON.parse(raw); } catch(_) { payload = null; }
            if (!payload) return;
            const i = Array.from(row.querySelectorAll(".cell")).indexOf(cell);
            if (i < 0) return;
            // Feladat: a határidő napja változik (az óra törlődik – itt az
            // "egész nap" sávban vagyunk). Esemény: egész napossá válik aznap.
            if (payload.list === "task"){
                const id = payload.taskId || draggingTaskId;
                if (id) taskMoveTo(id, cols[i], null);
                return;
            }
            if (payload.type !== "reschedule" || !payload.eventId) return;
            convertToAllDay(payload.eventId, cols[i]);
        });
        // A chip húzása a naptár-rácsba: ugyanaz a "reschedule" payload, mint
        // az időzített blokkoknál – a #wkCanvas drop-kezelője adja a
        // ledobás helye szerinti időpontot.
        row.addEventListener("dragstart", e => {
            // Google Task lehúzása a rácsba: ez NEM áthelyezés (a feladat a
            // listán marad), hanem új naptáresemény a ledobott időpontra –
            // ugyanaz, mint a Feladatok panelről húzva.
            const gt = e.target.closest("[data-gtask]");
            if (gt){
                const t = gtTasks.find(x => x.id === gt.dataset.gtask);
                draggingEvent = null;
                draggingTaskId = gt.dataset.gtask;
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", JSON.stringify({
                    name: (t && t.title) || gt.textContent.trim(), list: "task", taskId: draggingTaskId }));
                gt.classList.add("dragging");
                return;
            }
            const chip = e.target.closest(".allday-ev[draggable]");
            if (!chip || !chip.dataset.eventId) return;
            draggingEvent = { id: chip.dataset.eventId, durationMin: +chip.dataset.durationMin || (chip.classList.contains("allday-task") ? 15 : 60) };
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", JSON.stringify({ type: "reschedule", eventId: draggingEvent.id }));
            chip.classList.add("dragging");
        });
        row.addEventListener("dragend", e => {
            const chip = e.target.closest(".allday-ev");
            if (chip) chip.classList.remove("dragging");
            draggingEvent = null; draggingTaskId = null;
        });
        // A naptárbeli feladat-chipre kattintás kipipál – a húzás viszont nem
        // számít kattintásnak, ezért a dragstart után elnyeljük a click-et.
        row.addEventListener("drag", e => {
            const gt = e.target.closest("[data-gtask]");
            if (gt) gt.dataset.dragged = "1";
        });
    }

    function wireDrop(){
        const canvas = document.getElementById("wkCanvas");
        if (!canvas) return;
        const n = currentColumns.length || 1;
        let indicator = null;
        const clearIndicator = () => { if (indicator && indicator.parentNode) indicator.remove(); };

        canvas.addEventListener("dragover", e => {
            e.preventDefault();
            e.dataTransfer.dropEffect = (draggingEvent || draggingTaskId) ? "move" : "copy";
            const { idx, minutes } = slotFromEvent(canvas, e);
            if (!indicator){ indicator = document.createElement("div"); indicator.className = "drop-indicator"; }
            if (indicator.parentNode !== canvas) canvas.appendChild(indicator);
            const top = (minutes - START_H * 60) / 60 * ROW;
            const blockMin = draggingEvent ? draggingEvent.durationMin : 60;
            indicator.style.left = `calc(${idx*(100/n)}% + 2px)`;
            indicator.style.width = `calc(${100/n}% - 4px)`;
            indicator.style.top = top + "px";
            indicator.style.height = Math.max(16, blockMin/60*ROW) + "px";
            indicator.textContent = pad2(Math.floor(minutes/60)) + ":" + pad2(minutes % 60);
        });
        canvas.addEventListener("dragleave", e => {
            if (!e.relatedTarget || !canvas.contains(e.relatedTarget)) clearIndicator();
        });
        canvas.addEventListener("drop", e => {
            e.preventDefault();
            clearIndicator();
            const raw = e.dataTransfer.getData("text/plain") || "";
            let payload; try { payload = JSON.parse(raw); } catch(_) { payload = { name: raw }; }
            if (!currentColumns.length) return;
            const { idx, minutes } = slotFromEvent(canvas, e);
            const start = new Date(currentColumns[idx]);
            start.setHours(0, 0, 0, 0);
            start.setMinutes(minutes);
            if (payload.type === "reschedule" && payload.eventId){
                rescheduleEvent(payload.eventId, start, (draggingEvent && draggingEvent.durationMin) || 60);
                return;
            }
            // Feladat a rácsba húzva: MAGA A FELADAT kerül oda (dátum + óra),
            // nem készül belőle külön naptáresemény – így ugyanaz a mozdulat
            // a naptárban és a Feladatok oldalon ugyanazt jelenti.
            if (payload.list === "task" && (payload.taskId || draggingTaskId)){
                taskMoveTo(payload.taskId || draggingTaskId, currentColumns[idx], minutes);
                return;
            }
            const name = (payload.name || "").trim();
            if (!name) return;
            openEventModal(start, { title: name, srcList: payload.list, srcIndex: payload.regidx,
                durationMin: payload.list === "task" ? 15 : 60 });
        });
        // Időtartam kijelölése egérrel: üres helyen lenyomva lehúzva → új esemény / feladat ezzel a kezdéssel és hosszal.
        canvas.addEventListener("pointerdown", e => {
            if (e.button > 0 || e.pointerType === "touch" || !currentColumns.length || e.target.closest(".wk-ev, .wk-travel, .wk-gtask, .wk-ev-rs")) return;
            const n = currentColumns.length, r0 = canvas.getBoundingClientRect();
            const idx = Math.min(n - 1, Math.max(0, Math.floor((e.clientX - r0.left) / (r0.width / n))));
            const percY = y => { const r = canvas.getBoundingClientRect();
                return Math.min(END_H * 60 - 15, Math.max(START_H * 60, START_H * 60 + Math.floor(((y - r.top) / ROW) * 4) * 15)); };
            const m0 = percY(e.clientY), y0 = e.clientY;
            let a = m0, b = m0 + 15, mozdult = false, sel = null;
            const hmP = m => Math.floor(m / 60) + ":" + pad2(m % 60);
            const mozog = ev => {
                if (!mozdult && Math.abs(ev.clientY - y0) < 6) return;
                if (!mozdult){ mozdult = true; document.body.classList.add("wk-kijelol-folyik");
                    sel = document.createElement("div"); sel.className = "wk-kijeloles";
                    sel.style.left = `calc(${idx * (100 / n)}% + 2px)`; sel.style.width = `calc(${100 / n}% - 4px)`; canvas.appendChild(sel); }
                const m = percY(ev.clientY);
                a = Math.min(m0, m); b = Math.max(m0, m) + 15;
                sel.style.top = ((a - START_H * 60) / 60 * ROW) + "px";
                sel.style.height = ((b - a) / 60 * ROW) + "px";
                const p = b - a;
                sel.textContent = `${hmP(a)}–${hmP(b)} · ${p % 60 ? (p >= 60 ? Math.floor(p / 60) + " ó " + p % 60 + " p" : p + " p") : p / 60 + " ó"}`;
            };
            const vege = () => {
                window.removeEventListener("pointermove", mozog); window.removeEventListener("pointerup", vege); window.removeEventListener("pointercancel", vege);
                document.body.classList.remove("wk-kijelol-folyik");
                if (!mozdult) return;              // sima kattintás: a click-kezelő nyitja (1 órás)
                wkRsIdo = Date.now();              // a most következő click ne nyisson még egy ablakot
                const start = new Date(currentColumns[idx]); start.setHours(0, 0, 0, 0); start.setMinutes(a);
                setTimeout(() => { if (sel) sel.remove(); }, 150);
                openEventModal(start, { durationMin: b - a });
            };
            window.addEventListener("pointermove", mozog); window.addEventListener("pointerup", vege); window.addEventListener("pointercancel", vege);
        });
        canvas.addEventListener("click", e => {
            if (draggingEvent || Date.now() - wkRsIdo < 500 || e.target.closest(".wk-ev, .wk-travel, .wk-gtask")) return;
            if (!currentColumns.length) return;
            const { idx, minutes } = slotFromEvent(canvas, e);
            const start = new Date(currentColumns[idx]);
            start.setHours(0, 0, 0, 0);
            start.setMinutes(minutes);
            openEventModal(start, {});
        });
    }

    // Kattintás-kezelő az egész naptár-területre (validálás / törlés) – egyszer bekötve
    function wireGridClicks(){
        const grid = document.getElementById("calGrid");
        grid.addEventListener("click", async e => {
            // Google Task a naptárban: kattintásra kipipálható / visszavehető.
            const gt = e.target.closest("[data-gtask]");
            if (gt){
                if (gt.dataset.dragged){ delete gt.dataset.dragged; return; }
                const t = gtTasks.find(x => x.id === gt.dataset.gtask);
                if(!t) return;
                gt.style.opacity = ".5";
                try { await taskSetDone(t, !taskIsDone(t)); refreshPGViews(); refreshCalTaskChips(); }
                catch(err){ gt.style.opacity = ""; alert("Nem sikerült frissíteni a feladatot: " + (err.message || err)); }
                return;
            }
            if (Date.now() - wkRsIdo < 500) return;
            const host = e.target.closest("[data-event-id]");
            if (!host || !host.dataset.eventId) return;
            const id = host.dataset.eventId;
            if (e.target.closest(".wk-ev-meet, .ag-meet")) return;
            if (e.target.closest(".wk-ev-del, .ag-del")){
                if (kulsoCsakOlvas(id)) return;
                const evObj = eventsById[id];
                let scope = "single";
                if (isRecurring(evObj)){
                    scope = await askRecurringScope(host.dataset.title || "", "törlés");
                    if (!scope) return;
                } else if (!confirm("Törlöd ezt az eseményt a naptárból?\n\n" + (host.dataset.title || ""))) return;
                try { await deleteCalendarEvent(scope === "all" ? seriesIdOf(evObj) : id); initCalendar(); }
                catch (err) { alert("Nem sikerült törölni: " + (err.message || err)); }
                return;
            }
            openEditEventModal(id);
        });
    }

    // Toolbar gombok bekötése (Ma / ‹ › / nézetváltó) – egyszer
    // A "+ Esemény" gomb alapértelmezett időpontja: ha a mai napot nézzük, a
    // következő félóra, egyébként a megnyitott nap 9:00-ja.
    function defaultNewEventStart(){
        const d = new Date(viewAnchor), now = new Date();
        if (sameDay(d, now)){
            d.setHours(now.getHours(), now.getMinutes() < 30 ? 30 : 0, 0, 0);
            if (now.getMinutes() >= 30) d.setHours(d.getHours() + 1);
        } else {
            d.setHours(9, 0, 0, 0);
        }
        return d;
    }

    function wireToolbar(){
        const today = document.getElementById("calToday");
        const prev  = document.getElementById("calPrev");
        const next  = document.getElementById("calNext");
        const seg   = document.getElementById("calSeg");
        if (today) today.addEventListener("click", () => { viewAnchor = new Date(); initCalendar(); pushWeekFromCalendar(); });
        calMobWire();
        const addBtn = document.getElementById("calAddEvent");
        if (addBtn) addBtn.addEventListener("click", () => openEventModal(defaultNewEventStart()));
        if (prev)  prev.addEventListener("click",  () => { shiftAnchor(-1); initCalendar(); pushWeekFromCalendar(); });
        if (next)  next.addEventListener("click",  () => { shiftAnchor(1);  initCalendar(); pushWeekFromCalendar(); });
        // telefonon alapból a napi nézet
        if (seg && window.matchMedia && matchMedia("(max-width:1000px)").matches && viewMode === "week"){
            viewMode = "day";
            seg.querySelectorAll("button[data-view]").forEach(x => x.classList.toggle("active", x.dataset.view === "day"));
        }
        if (seg) seg.addEventListener("click", e => {
            const b = e.target.closest("button[data-view]"); if (!b) return;
            viewMode = b.dataset.view;
            seg.querySelectorAll("button").forEach(x => x.classList.toggle("active", x === b));
            initCalendar();
        });

        // Ügyfelek nézet: időszak választása
        const uSel = document.getElementById("calUgyIdoSel"), uTol = document.getElementById("calUgyTol"), uIg = document.getElementById("calUgyIg");
        if (uSel) uSel.addEventListener("change", () => { ugyIdo = Object.assign({}, ugyIdo, { tip: uSel.value }); ugyIdoMent(); initCalendar(); });
        [uTol, uIg].forEach(inp => inp && inp.addEventListener("change", () => {
            if (!inp.value) return; ugyIdo = Object.assign({}, ugyIdo, inp === uTol ? { tol: inp.value } : { ig: inp.value }); ugyIdoMent(); initCalendar(); }));

        // "Ugrás dátumra" – a natív date-input mögé rejtve (lásd CSS), a
        // választás után ugyanúgy vált nézetet, mint a Ma/‹/› gombok.
        const jumpDate = document.getElementById("calJumpDate");
        if (jumpDate) jumpDate.addEventListener("change", () => {
            if (!jumpDate.value) return;
            viewAnchor = new Date(jumpDate.value + "T00:00:00");
            initCalendar();
            pushWeekFromCalendar();
        });

        // Esemény-keresés: ikon-gomb nyit egy kereső popupot, ami a Google
        // Calendar API "q" paraméterével keres (cím/leírás/helyszín). Találatra
        // kattintva a naptár arra a napra ugrik, a talált esemény pedig pár
        // másodpercig kiemelkedik (lásd renderTimeEvents/renderMonth).
        const searchToggle = document.getElementById("calSearchToggle");
        const searchPop = document.getElementById("calSearchPop");
        const searchInput = document.getElementById("calSearchInput");
        const searchResults = document.getElementById("calSearchResults");
        if (searchToggle && searchPop && searchInput && searchResults){
            const closeSearch = () => { searchPop.hidden = true; };
            searchToggle.addEventListener("click", e => {
                e.stopPropagation();
                if (searchPop.hidden){ searchPop.hidden = false; searchInput.focus(); }
                else closeSearch();
            });
            searchPop.addEventListener("click", e => e.stopPropagation());
            document.addEventListener("click", closeSearch);
            document.addEventListener("keydown", e => { if (e.key === "Escape") closeSearch(); });

            let searchTimer = null, searchSeq = 0;
            const runSearch = async () => {
                const q = searchInput.value.trim();
                if (q.length < 2){ searchResults.innerHTML = ""; return; }
                const seq = ++searchSeq;
                searchResults.innerHTML = `<div class="cal-search-empty">Keresés…</div>`;
                let items = []; try { items = await searchCalendarEvents(q); } catch(_){ items = []; }
                if (seq !== searchSeq) return;      // közben újabb keresés indult
                if (!items.length){ searchResults.innerHTML = `<div class="cal-search-empty">Nincs találat.</div>`; return; }
                searchResults.innerHTML = items.map(ev => {
                    const { clean, status } = parseValidation(ev.summary);
                    const hex = eventColorHex(ev, clean);
                    const ds = ev.start.dateTime ? new Date(ev.start.dateTime) : new Date((ev.start.date||"")+"T00:00:00");
                    const when = fmtDay(ds) + (ev.start.dateTime ? " · " + pad2(ds.getHours())+":"+pad2(ds.getMinutes()) : " · egész nap") + (ev._naptar ? " · " + ev._naptar : "");
                    return `<div class="cal-search-item" data-event-id="${ev.id}" data-date="${ymd(ds)}">
                        <span class="cal-search-dot" style="background:${hex}"></span>
                        <div class="cal-search-item-txt">
                            <div class="cal-search-item-title">${escM(statusTitle(clean, status))}</div>
                            <div class="cal-search-item-when">${escM(when)}</div>
                        </div>
                    </div>`;
                }).join("");
            };
            searchInput.addEventListener("input", () => { clearTimeout(searchTimer); searchTimer = setTimeout(runSearch, 350); });
            searchInput.addEventListener("keydown", e => {
                if (e.key === "Enter"){ e.preventDefault(); clearTimeout(searchTimer); runSearch(); }
            });
            searchResults.addEventListener("click", e => {
                const item = e.target.closest("[data-event-id]"); if (!item) return;
                closeSearch();
                searchInput.value = ""; searchResults.innerHTML = "";
                pendingHighlightId = item.dataset.eventId;
                // Az "Ügyfelek" nézet a címet szűri (csak OVB-kódos eseményeket
                // mutat) – ha nem ilyen a találat, ott sosem látszódna.
                if (viewMode === "clients"){
                    viewMode = "week";
                    document.querySelectorAll("#calSeg button[data-view]").forEach(b => b.classList.toggle("active", b.dataset.view === "week"));
                }
                viewAnchor = new Date(item.dataset.date + "T00:00:00");
                initCalendar();
                pushWeekFromCalendar();
            });
        }

        const tobb = document.getElementById("calTobb");
        if (tobb){ const m = tobb.querySelector(".cal-tobb-m");
            tobb.querySelector("#calTobbBtn").addEventListener("click", e => { e.stopPropagation(); m.hidden = !m.hidden; });
            document.addEventListener("click", e => { if (!tobb.contains(e.target)) m.hidden = true; });
            m.addEventListener("click", () => setTimeout(() => { m.hidden = true; }, 0)); }
        const shot = document.getElementById("calScreenshot");
        if (shot) shot.addEventListener("click", async () => {
            try { await window.sfH2C(); } catch(e){ alert("A képmentés funkció nem töltődött be – ellenőrizd a netkapcsolatot."); return; }
            const target = document.getElementById("calGrid");
            shot.disabled = true;
            try {
                const canvas = await window.html2canvas(target, { backgroundColor: "#ffffff", scale: 2 });
                canvas.toBlob(blob => {
                    if (!blob) return;
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    const now = new Date();
                    a.href = url;
                    a.download = `naptar-${now.getFullYear()}-${pad2(now.getMonth()+1)}-${pad2(now.getDate())}.png`;
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    setTimeout(() => URL.revokeObjectURL(url), 2000);
                });
            } catch (e){
                alert("Nem sikerült elmenteni a naptárat képként: " + (e.message || e));
            } finally {
                shot.disabled = false;
            }
        });
    }
    // ===== Telefonos naptár-fejléc (iPhone Naptár mintájára) =====
    // Fent: ‹ Hónap gomb + kapszula (nézet, keresés, naptárak); alatta a hét napjai
    // (koppintásra az a nap, oldalra húzva előző/következő hét); majd a hét száma és a dátum.
    const HU_NAP_TELJES = ["vasárnap","hétfő","kedd","szerda","csütörtök","péntek","szombat"];
    function isoHet(d){ const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const n = (t.getUTCDay() + 6) % 7;
        t.setUTCDate(t.getUTCDate() - n + 3); const e = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
        return 1 + Math.round(((t - e) / 864e5 - 3 + ((e.getUTCDay() + 6) % 7)) / 7); }
    function calMobFej(){
        const fej = document.getElementById("calMFej"); if (!fej) return;
        const m1 = document.querySelector(".cal-m1") || fej;
        const card = fej.closest(".card"); if (card) card.dataset.nezet = viewMode;
        const ho = HU_MONTHS[viewAnchor.getMonth()];
        m1.querySelector("#calMHo span").textContent = viewMode === "month" ? "Nap" : ho.charAt(0).toUpperCase() + ho.slice(1);
        const ma = startOfDay(new Date()), sel = startOfDay(viewAnchor), h0 = startOfWeek(viewAnchor);
        const betuk = ["H","K","Sz","Cs","P","Sz","V"];
        fej.querySelector("#calMHet").innerHTML = betuk.map((b, i) => { const d = addDays(h0, i);
            const cl = [i > 4 ? "hv" : "", +d === +ma ? "ma" : "", viewMode === "day" && +d === +sel ? "sel" : ""].join(" ");
            return `<button type="button" class="${cl}" data-mnap="${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}"><small>${b}</small><b>${d.getDate()}</b></button>`; }).join("");
        let cim;
        if (viewMode === "day") cim = `${ho.slice(0, 3)}. ${sel.getDate()}. – ${HU_NAP_TELJES[sel.getDay()]}`;
        else if (viewMode === "month") cim = fmtMonth(viewAnchor);
        else cim = fmtRange(h0);
        fej.querySelector("#calMCim").textContent = cim;
        fej.querySelector("#calMHetSz").textContent = viewMode === "month" ? "" : "H" + isoHet(h0);
        m1.querySelectorAll("[data-mview]").forEach(b => b.classList.toggle("on", b.dataset.mview === viewMode));
        const ly = document.getElementById("calLayers"), mr = document.getElementById("calMReteg");
        if (ly && mr){ mr.hidden = ly.hidden; mr.querySelector("i").textContent = ly.querySelector(".cal-layers-n")?.textContent || ""; }
    }
    function calMobWire(){
        const fej = document.getElementById("calMFej"); if (!fej || fej.dataset.wired) return; fej.dataset.wired = "1";
        const nezet = v => document.querySelector(`#calSeg button[data-view="${v}"]`)?.click();
        const menu = document.getElementById("calMMenu");
        document.getElementById("calMHo").addEventListener("click", () => nezet(viewMode === "month" ? "day" : "month"));
        document.getElementById("calMNezet").addEventListener("click", e => { e.stopPropagation(); menu.hidden = !menu.hidden; });
        menu.addEventListener("click", e => { if (e.target.closest("[data-mboldal], [data-infonyit]")){ menu.hidden = true; return; }
            const b = e.target.closest("[data-mview]"); if (!b) return; menu.hidden = true; nezet(b.dataset.mview); });
        // telefonon a naptár felső sora (‹ Hónap + kapszula) a ☰ mellé, az app fejlécébe kerül
        const slot = document.getElementById("mbCal"), m1 = fej.querySelector(".cal-m1"); if (slot && m1) slot.appendChild(m1);
        document.addEventListener("click", e => { if (!menu.hidden && !e.target.closest("#calMMenu")) menu.hidden = true; });
        document.getElementById("calMKeres").addEventListener("click", e => { e.stopPropagation(); document.getElementById("calSearchToggle")?.click(); });
        document.getElementById("calMReteg").addEventListener("click", () => document.getElementById("calLayers")?.click());
        document.getElementById("calMMa").addEventListener("click", () => document.getElementById("calToday")?.click());
        document.getElementById("calMFab").addEventListener("click", () => document.getElementById("calAddEvent")?.click());
        const het = document.getElementById("calMHet");
        het.addEventListener("click", e => { const b = e.target.closest("[data-mnap]"); if (!b) return;
            const [y, m, d] = b.dataset.mnap.split("-").map(Number); viewAnchor = new Date(y, m - 1, d);
            if (viewMode !== "day") nezet("day"); else { initCalendar(); pushWeekFromCalendar(); } });
        let tx = null, ty = 0;
        het.addEventListener("touchstart", e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive:true });
        het.addEventListener("touchend", e => { if (tx === null) return; const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty; tx = null;
            if (Math.abs(dx) < 45 || Math.abs(dy) > Math.abs(dx)) return;
            viewAnchor = addDays(viewAnchor, dx < 0 ? 7 : -7); initCalendar(); pushWeekFromCalendar(); });
        // telefonon a naptár testén oldalra húzva (swipe): a nap ujjal együtt mozog, elengedve átcsúszik az előző/következő napra
        // (havi nézetben hónapra); hosszú nyomás = esemény húzása, azt nem vesszük lapozásnak
        const racs = document.getElementById("calGrid"); let bx = null, by = 0, bt = 0, irany = 0;
        if (racs){
            const mozgat = (x, anim) => { racs.style.transition = anim ? "transform .2s cubic-bezier(.3,.7,.4,1)" : "none"; racs.style.transform = x ? `translate3d(${x}px,0,0)` : ""; };
            racs.addEventListener("touchstart", e => { bx = null; irany = 0;
                if (e.touches.length !== 1 || !["day", "week", "month"].includes(viewMode)) return;
                bx = e.touches[0].clientX; by = e.touches[0].clientY; bt = Date.now(); }, { passive:true });
            racs.addEventListener("touchmove", e => { if (bx === null) return; const t = e.touches[0], dx = t.clientX - bx, dy = t.clientY - by;
                if (!irany){ if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
                    if (Date.now() - bt > 450 || Math.abs(dy) > Math.abs(dx)){ bx = null; return; } irany = 1; }
                mozgat(dx * .9, false); }, { passive:true });
            const vege = e => { if (bx === null || !irany){ bx = null; return; } const dx = e.changedTouches[0].clientX - bx; bx = null;
                const w = racs.offsetWidth || window.innerWidth;
                if (viewMode === "week"){   // heti nézet: annyi napot lép, ahány oszlopnyit húztál
                    const cv = document.getElementById("wkCanvas"), oszl = cv ? cv.offsetWidth / Math.max(1, currentColumns.length) : w / 7;
                    const n = Math.round(-dx / oszl); mozgat(0, !n); if (n) napLep(n); return; }
                if (Math.abs(dx) < Math.min(80, w * .22)){ mozgat(0, true); return; }
                const d = dx < 0 ? 1 : -1;
                mozgat(-d * w, true);
                setTimeout(() => { shiftAnchor(d); initCalendar(); pushWeekFromCalendar(); mozgat(d * w * .6, false);
                    requestAnimationFrame(() => requestAnimationFrame(() => mozgat(0, true))); }, 190); };
            racs.addEventListener("touchend", vege, { passive:true });
            // trackpad (két ujjal oldalra) vagy vízszintes görgő: a napok élőben csúsznak, megállva a legközelebbi napra áll be
            // Egy mozdulat (a Mac lendülettel utánfutó görgetésével együtt) legfeljebb egy hetet léptet;
            // a gyors legyintés pontosan egy hetet (annyi napot, ahány oszlop látszik).
            let gAcc = 0, gIdo = null, gLep = 0, gMax = 0;
            const gElemek = () => [...racs.querySelectorAll(".wk-head .h:not(:first-child), #wkAllday .cell, #wkCanvas")];
            const gMozgat = (x, anim) => gElemek().forEach(el => { el.style.transition = anim ? "transform .18s ease-out" : "none"; el.style.transform = x ? `translate3d(${x}px,0,0)` : ""; });
            racs.addEventListener("wheel", e => {
                if (!["day", "week"].includes(viewMode) || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || !document.getElementById("wkCanvas")) return;
                e.preventDefault();
                const cv = document.getElementById("wkCanvas"), hetN = Math.max(1, currentColumns.length), oszl = cv.offsetWidth / hetN;
                const dx = e.deltaMode === 1 ? e.deltaX * 16 : e.deltaX;
                gMax = Math.max(gMax, Math.abs(dx));
                clearTimeout(gIdo);
                gIdo = setTimeout(() => {
                    // gyors legyintés: kiegészítjük pontosan egy hétre; lassú húzás: a legközelebbi napra áll
                    const irany = Math.sign(gLep || gAcc);
                    let n = gMax >= 40 && irany ? irany * hetN - gLep : (Math.abs(gAcc) > oszl / 2 ? Math.sign(gAcc) : 0);
                    if (Math.abs(gLep + n) > hetN) n = Math.sign(gLep + n) * hetN - gLep;
                    gAcc = 0; gLep = 0; gMax = 0;
                    if (!n){ gMozgat(0, true); return; }
                    napLep(n);
                }, 180);
                if (Math.abs(gLep) >= hetN && Math.sign(dx) === Math.sign(gLep)){ gAcc = 0; gMozgat(0, false); return; }   // ebben a mozdulatban már megvolt egy hét
                gAcc += dx;
                let lep = Math.trunc(gAcc / oszl);
                if (Math.abs(gLep + lep) > hetN) lep = Math.sign(lep) * hetN - gLep;
                if (lep){ gAcc -= lep * oszl; gLep += lep; napLep(lep); }   // a gyorsítótárból azonnal újrarajzol
                if (Math.abs(gLep) >= hetN) gAcc = 0;
                gMozgat(-gAcc, false);
            }, { passive:false });
            racs.addEventListener("touchcancel", () => { if (bx !== null && irany) mozgat(0, true); bx = null; }, { passive:true });
        }
    }
    // Ügyfelek nézet időszaka: hét / hónap / negyedév / egyéni (tól–ig) – eszközönként megjegyezve
    let ugyIdo = (() => { try { const v = JSON.parse(localStorage.getItem("sf_cal_ugyido") || "null"); return v && v.tip ? v : { tip: "het" }; } catch(e){ return { tip: "het" }; } })();
    const ugyIdoMent = () => { try { localStorage.setItem("sf_cal_ugyido", JSON.stringify(ugyIdo)); } catch(e){} };
    const ugyYmd = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    const ugyYmdBol = s => { const d = new Date(String(s || "") + "T00:00:00"); return isNaN(d) ? null : d; };
    function ugyTartomany(){
        const a = viewAnchor;
        if (ugyIdo.tip === "ho"){ const s = new Date(a.getFullYear(), a.getMonth(), 1); return { s, e: new Date(a.getFullYear(), a.getMonth() + 1, 1), cim: fmtMonth(a) }; }
        if (ugyIdo.tip === "negyedev"){ const q = Math.floor(a.getMonth() / 3), s = new Date(a.getFullYear(), q * 3, 1);
            return { s, e: new Date(a.getFullYear(), q * 3 + 3, 1), cim: `${a.getFullYear()}. ${q + 1}. negyedév` }; }
        if (ugyIdo.tip === "egyeni"){
            let s = ugyYmdBol(ugyIdo.tol), e = ugyYmdBol(ugyIdo.ig);
            if (!s || !e){ s = startOfWeek(a); e = addDays(s, 6); ugyIdo.tol = ugyYmd(s); ugyIdo.ig = ugyYmd(e); ugyIdoMent(); }
            if (e < s){ const t = s; s = e; e = t; }
            const f = d => `${d.getFullYear()}. ${HU_MONTHS[d.getMonth()]} ${d.getDate()}.`;
            return { s, e: addDays(e, 1), cim: `${f(s)} – ${f(e)}` };
        }
        const s = startOfWeek(a); return { s, e: addDays(s, 7), cim: fmtRange(s) };
    }
    function ugyIdoUI(){
        const box = document.getElementById("calUgyIdo"); if (!box) return;
        box.hidden = viewMode !== "clients";
        const sel = document.getElementById("calUgyIdoSel"); if (sel) sel.value = ugyIdo.tip;
        const eg = document.getElementById("calUgyIdoE"); if (eg) eg.hidden = ugyIdo.tip !== "egyeni";
        const t = document.getElementById("calUgyTol"), i = document.getElementById("calUgyIg");
        if (t && ugyIdo.tol) t.value = ugyIdo.tol; if (i && ugyIdo.ig) i.value = ugyIdo.ig;
    }
    // Oldalra görgetve a heti nézet napról napra mozog: ilyenkor a hét nem hétfőn kezdődik.
    // A gördített kezdőnap csak addig él, amíg a viewAnchor-t más (Ma, ugrás, hét-váltó…) le nem cseréli.
    let wkKezd = null, wkKezdAnchor = null;
    const hetKezd = () => (wkKezd && wkKezdAnchor === viewAnchor) ? startOfDay(wkKezd) : startOfWeek(viewAnchor);
    function napLep(n){
        if (!n) return;
        const regiHet = weekOffsetOf(viewAnchor);
        if (viewMode === "day") viewAnchor = addDays(viewAnchor, n);
        else { wkKezd = addDays(hetKezd(), n); viewAnchor = new Date(wkKezd); wkKezdAnchor = viewAnchor; }
        initCalendar(); if (weekOffsetOf(viewAnchor) !== regiHet) pushWeekFromCalendar();
    }
    function shiftAnchor(dir){
        if (viewMode === "clients" && ugyIdo.tip !== "het"){
            if (ugyIdo.tip === "egyeni"){ const r = ugyTartomany(), nap = Math.round((r.e - r.s) / 86400000);
                ugyIdo.tol = ugyYmd(addDays(r.s, dir * nap)); ugyIdo.ig = ugyYmd(addDays(r.e, dir * nap - 1)); ugyIdoMent(); return; }
            const d = new Date(viewAnchor); d.setDate(1); d.setMonth(d.getMonth() + dir * (ugyIdo.tip === "ho" ? 1 : 3)); viewAnchor = d; return;
        }
        if (viewMode === "day") viewAnchor = addDays(viewAnchor, dir);
        else if (viewMode === "month"){ const d = new Date(viewAnchor); d.setDate(1); d.setMonth(d.getMonth() + dir); viewAnchor = d; }
        else if (viewMode === "week" && wkKezd && wkKezdAnchor === viewAnchor){ wkKezd = addDays(wkKezd, dir * 7); viewAnchor = new Date(wkKezd); wkKezdAnchor = viewAnchor; }
        else viewAnchor = addDays(viewAnchor, dir * 7);   // week & agenda
    }
    // Hány héttel tér el a megadott dátum hete az aktuális héttől.
    function weekOffsetOf(d){
        const a = startOfWeek(new Date()), b = startOfWeek(d);
        return Math.round((b - a) / (7 * 24 * 3600 * 1000));
    }
    // A naptárban lapozva a Heti tervezés és a Statisztikák is ugyanarra a hétre vált.
    function pushWeekFromCalendar(){
        if (typeof window.sfSetWeekOffset === "function") window.sfSetWeekOffset(weekOffsetOf(viewAnchor), "cal");
    }
    // Az iPhone napokig a háttérben tartja az appot: visszatéréskor, ha közben új
    // nap lett, a naptár (és vele a heti terv, statisztika) a mai napra ugrik –
    // különben a megnyitás napja maradna "ma".
    let calNyitNap = new Date().toDateString();
    const calUjNap = () => {
        if (document.hidden) return;
        const ma = new Date().toDateString(); if (ma === calNyitNap) return;
        calNyitNap = ma; viewAnchor = new Date();
        if (calWired){ initCalendar(); pushWeekFromCalendar(); }
        const pm = document.getElementById("page-privma");
        if (pm && !pm.hidden && window.sfShowPrivMa) window.sfShowPrivMa();   // a Szem Ma oldala is az új napot mutassa
    };
    document.addEventListener("visibilitychange", calUjNap);
    window.addEventListener("pageshow", calUjNap);
    window.addEventListener("focus", calUjNap);
    // A közös hét-váltó innen mozgatja a naptárat és a statisztikát.
    window.sfSyncWeekViews = function(off, from){
        statsWeekOffset = off;
        const timeView = viewMode === "week" || viewMode === "day" || viewMode === "agenda" || viewMode === "clients";
        if (from !== "cal" && timeView){
            viewAnchor = addDays(startOfWeek(new Date()), off * 7);
            initCalendar();                 // a statisztikát is újratölti
        } else {
            updateStats();
        }
    };

    // ===== HÓNAP nézet =====
    // Mint a macOS Naptárban: az egész napos és a többnapos események egy
    // összefüggő sávként nyúlnak át a napokon (a hét tetején, sávokba rendezve),
    // alattuk napról napra az időpontos események: színes csík, cím, jobbra az idő.
    function renderMonth(grid, now, events, tasks){
        const anchorMonth = viewAnchor.getMonth();
        const first = new Date(viewAnchor.getFullYear(), viewAnchor.getMonth(), 1);
        const gridStart = startOfWeek(first);
        const napIdx = d => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate())) / 86400000);
        const byDay = {};
        const savok = [[], [], [], [], [], []];   // hetenként: { ev, s, e, be, ki }
        events.forEach(ev => {
            const napok = evNapok(ev);
            if (!ev.start.dateTime || napok.length > 1){
                const idx = napok.map(napIdx);
                for (let w = 0; w < 6; w++){
                    const bent = idx.filter(i => i >= w*7 && i < w*7 + 7);
                    if (!bent.length) continue;
                    const s0 = Math.min(...bent), e0 = Math.max(...bent);
                    savok[w].push({ ev, s: s0 - w*7, e: e0 - w*7, be: idx[0] < s0, ki: idx[idx.length-1] > e0 });
                }
                return;
            }
            const i = napIdx(napok[0]);
            if (i >= 0 && i < 42) (byDay[i] = byDay[i] || []).push({ ev, ds: new Date(ev.start.dateTime) });
        });
        (tasks || []).forEach(t => {
            const due = taskDue(t); if(!due) return;
            const ds = due.timed ? due.d : new Date(due.ymd + "T00:00:00");
            const i = napIdx(new Date(due.ymd + "T00:00:00"));
            if (i >= 0 && i < 42) (byDay[i] = byDay[i] || []).push({ task: t, ds });
        });
        const szinek = hex => calStyle === "apple" ? { bg: appleBg(hex), tx: appleTx(hex), cs: appleHex(hex) }
                                                    : { bg: hex, tx: contrastTextColor(hex), cs: hex };
        const ido = d => d.getHours() + ":" + pad2(d.getMinutes());
        let hetekHtml = "";
        for (let w = 0; w < 6; w++){
            // sávok elrendezése: korábban kezdődő, majd hosszabb elöl; mindegyik az első szabad sorba
            const sav = savok[w].sort((a, b) => a.s - b.s || (b.e - b.s) - (a.e - a.s));
            const sorok = [];
            sav.forEach(x => {
                let l = sorok.findIndex(v => v.every(y => y.e < x.s || y.s > x.e));
                if (l < 0){ l = sorok.length; sorok.push([]); }
                sorok[l].push(x); x.l = l;
            });
            const L = sorok.length;
            let h = "";
            for (let c = 0; c < 7; c++){
                const d = addDays(gridStart, w*7 + c);
                const other = d.getMonth() !== anchorMonth ? " other" : "";
                const today = sameDay(d, now) ? " today" : "";
                h += `<div class="mn-cell${other}${today}" style="grid-column:${c+1};grid-row:1/-1"></div>`
                   + `<div class="mn-date${other}${today}" style="grid-column:${c+1};grid-row:1">${d.getDate()}</div>`;
            }
            sav.forEach(({ ev, s: c0, e: c1, be, ki, l }) => {
                const { clean, status } = parseValidation(ev.summary);
                const sz = szinek(eventColorHex(ev, clean));
                const hiCls = ev.id && ev.id === pendingHighlightId ? " cal-highlight" : "";
                const t = ev.start.dateTime && !be ? `<b>${ido(new Date(ev.start.dateTime))}</b> ` : "";
                h += `<span class="mev mn-sav${be ? " be" : ""}${ki ? " ki" : ""}${hiCls}" data-event-id="${ev.id||""}" data-title="${escM(ev.summary||"")}" style="grid-column:${c0+1}/${c1+2};grid-row:${l+2};background:${sz.bg};color:${sz.tx}">${t}${escM(statusTitle(clean, status))}</span>`;
            });
            for (let c = 0; c < 7; c++){
                const list = (byDay[w*7 + c] || []).sort((a, b) => a.ds - b.ds);
                // Ha a keresésből kiemelendő esemény ezen a napon van, kerüljön előre –
                // különben a "+N további" mögé rejtve sosem látszana.
                if (pendingHighlightId){
                    const hi = list.findIndex(x => x.ev && x.ev.id === pendingHighlightId);
                    if (hi > 0) list.unshift(list.splice(hi, 1)[0]);
                }
                let evs = list.map(({ ev, task, ds }) => {
                    if (task){
                        const due = taskDue(task), tm = taskTimeLabel(due);
                        return `<span class="mev mev-task${taskIsDone(task) ? " done" : ""}${task._vet ? " gt-vet" : ""}" ${task._vet ? "" : `data-gtask="${task.id}"`} title="${escM(task.title||"")} · ${escM(task.listTitle||"")}">`
                            + `<span class="wk-task-dot${taskIsDone(task) ? " done" : ""}" style="--c:#64748b"></span>`
                            + `<span class="mh-cim">${escM(task.title || "(névtelen feladat)")}</span>` + (tm ? `<span class="mh-ido">${tm}</span>` : "") + `</span>`;
                    }
                    const { clean, status } = parseValidation(ev.summary);
                    const sz = szinek(eventColorHex(ev, clean));
                    const hiCls = ev.id && ev.id === pendingHighlightId ? " cal-highlight" : "";
                    return `<span class="mev mn-idos${hiCls}" data-event-id="${ev.id||""}" data-title="${escM(ev.summary||"")}" style="--cs:${sz.cs}"><span class="mh-cim">${escM(statusTitle(clean, status))}</span><span class="mh-ido">${ido(ds)}</span></span>`;
                }).join("");
                if (list.length) evs += `<span class="mn-more" hidden></span>`;
                h += `<div class="mn-nap" style="grid-column:${c+1};grid-row:${L+2}">${evs}</div>`;
            }
            hetekHtml += `<div class="mn-het" style="grid-template-rows:auto${L ? ` repeat(${L}, var(--mn-sav, 19px))` : ""} minmax(0,1fr)">${h}</div>`;
        }
        grid.innerHTML = `<div class="mn-head">${HU_DAYS.map(d=>`<div>${d}</div>`).join("")}</div><div class="mn-grid">${hetekHtml}</div>`;
        fitMonth();
        const hiEl = grid.querySelector(".mev.cal-highlight");
        if (hiEl){
            setTimeout(() => hiEl.scrollIntoView({ block: "center", behavior: "smooth" }), 30);
            pendingHighlightId = null;
        }
    }

    // A hónap rácsa töltse ki a képernyő aljáig tartó helyet (mint a heti nézet),
    // és cellánként annyi esemény látsszon, amennyi kifér – a többi "+N további".
    // Ha nincs elég hely (kis képernyő), marad a régi: legfeljebb 3 esemény/nap.
    function fitMonth(){
        const g = document.querySelector("#calGrid .mn-grid");
        if (!g || !g.offsetParent) return;
        const content = document.querySelector(".content");
        const padB = calAlsoHely(content);
        const sorok = g.children.length || 6;
        const avail = window.innerHeight - g.getBoundingClientRect().top - planCardHeight() - padB;
        const kitolt = avail / sorok >= 96;
        g.style.gridTemplateRows = kitolt ? `repeat(${sorok}, ${Math.floor(avail / sorok)}px)` : "";
        g.querySelectorAll(".mn-nap").forEach(c => {
            const evs = [...c.querySelectorAll(".mev")], more = c.querySelector(".mn-more");
            if (!more) return;
            evs.forEach(e => { e.hidden = false; });
            more.hidden = true;
            let lat = evs.length;
            if (!kitolt){
                lat = Math.min(3, evs.length);
                evs.slice(lat).forEach(e => { e.hidden = true; });
                if (lat < evs.length){ more.hidden = false; more.textContent = `+${evs.length - lat} további`; }
                return;
            }
            const alja = c.closest(".mn-het").getBoundingClientRect().bottom - 3;
            if (!evs.length || evs[evs.length - 1].getBoundingClientRect().bottom <= alja) return;
            // A "+N további" sornak is helyet kell hagyni: addig rejtünk, amíg az is befér.
            do { evs[--lat].hidden = true; more.hidden = false; more.textContent = `+${evs.length - lat} további`; }
            while (lat > 0 && more.getBoundingClientRect().bottom > alja);
        });
    }
    let fitMonthRaf = 0;
    window.addEventListener("resize", () => { cancelAnimationFrame(fitMonthRaf); fitMonthRaf = requestAnimationFrame(fitMonth); });

    // ===== Listás (agenda) nézet – a nézetváltóból a "Napló" kikerült,
    // ezt a megjelenítést már csak az "Ügyfelek" nézet használja. =====
    // Ügyfelek nézet: Portál-stílusú táblázat – egy sor egy ügyfél-időpont, színes megvalósulás-cellával, alul összesítő
    function renderUgyfelTabla(grid, now, events){
        const sorok = events.map(ev => {
            const ds = ev.start.dateTime ? new Date(ev.start.dateTime) : new Date((ev.start.date || "") + "T00:00:00");
            const { clean, status } = parseValidation(ev.summary), sp = splitEventTitle(clean);
            const jegyzet = String(ev.description || "").split("\n").map(x => x.trim()).filter(x => x && !/^Ügyfél:/.test(x))[0] || "";
            const mult = (ev.end && ev.end.dateTime ? new Date(ev.end.dateTime) : ds) < now;
            const all = status === "yes" ? ["g", "Megtörtént"] : status === "no" ? ["p", "Elmaradt"] : mult ? ["y", "Még nincs"] : ["", "Tervezett"];
            return { ev, ds, nev: sp.base || clean, tip: sp.type, eh: sp.units ? +sp.units : 0, jegyzet, all, hex: eventColorHex(ev, clean) };
        }).sort((a, b) => a.ds - b.ds);
        if (!sorok.length){ grid.innerHTML = `<div class="ag-empty">Nincs ügyfél-időpont ebben az időszakban.</div>`; return; }
        const nap = d => `${huDow(d)} ${d.getDate()}.` + (ugyIdo.tip !== "het" ? ` ${HU_MONTHS[d.getMonth()]}` : "");
        const db = {}; sorok.forEach(x => { const k = x.tip ? (x.tip.suffix || x.tip.label) : "?"; db[k] = (db[k] || 0) + 1; });
        const n = k => sorok.filter(x => x.all[0] === k).length, ehOssz = sorok.reduce((a, x) => a + x.eh, 0);
        grid.innerHTML = `<div class="ugy-tw"><table class="ugy-t"><thead><tr><th>Ügyfél</th><th>Típus</th><th>Dátum</th><th>Helyszín</th><th>Jegyzet</th><th class="sz">EH</th><th>Megvalósulás</th></tr></thead><tbody>
            ${sorok.map(x => `<tr data-event-id="${escM(x.ev.id || "")}" data-title="${escM(x.ev.summary || "")}">
                <td class="nv">${escM(x.nev)}</td>
                <td><i class="pt" style="background:${x.hex}"></i>${escM(x.tip ? x.tip.label : "")}</td>
                <td class="dt">${escM(nap(x.ds))}${x.ev.start.dateTime ? ` · ${pad2(x.ds.getHours())}:${pad2(x.ds.getMinutes())}` : ""}</td>
                <td class="hl">${escM(x.ev.location || "")}</td>
                <td class="jg">${escM(x.jegyzet)}</td>
                <td class="sz">${x.eh || "–"}</td>
                <td class="mv ${x.all[0]}">${x.all[1]}</td></tr>`).join("")}
            </tbody><tfoot><tr><td>Összesen · ${sorok.length} időpont</td><td colspan="3">${Object.entries(db).map(([k, v]) => `${escM(k)} ${v}`).join(" · ")}</td><td></td>
                <td class="sz ossz">${ehOssz || "–"}</td><td>✓ ${n("g")} · ✕ ${n("p")} · ? ${n("y")}</td></tr></tfoot></table></div>`;
    }
    function renderAgenda(grid, now, events, emptyMsg, tasks){
        const items = events.map(ev => {
            const ds = ev.start.dateTime ? new Date(ev.start.dateTime) : new Date((ev.start.date||"")+"T00:00:00");
            return { ev, ds, allDay: !ev.start.dateTime };
        }).concat((tasks || []).map(t => {
            const due = taskDue(t);
            return { task: t, ds: due.timed ? due.d : new Date(due.ymd + "T00:00:00"), allDay: !due.timed };
        })).sort((a,b)=>a.ds-b.ds);
        if (!items.length){ grid.innerHTML = `<div class="ag-empty">${emptyMsg || "Nincs esemény ezen a héten."}</div>`; return; }
        let html = '<div class="ag-list">', curKey = "";
        items.forEach(({ev,task,ds,allDay}) => {
            const key = ds.getFullYear()+"-"+ds.getMonth()+"-"+ds.getDate();
            if (key !== curKey){ curKey = key; html += `<div class="ag-day">${fmtDay(ds)}</div>`; }
            if (task){
                const done = taskIsDone(task);
                html += `<div class="ag-item ag-task${done ? " done" : ""}${task._vet ? " gt-vet" : ""}" ${task._vet ? 'title="Ismétlődő feladat – következő alkalom"' : `data-gtask="${task.id}" title="Kattints a kipipáláshoz"`}>
                    <span class="ag-time">${allDay ? "feladat" : pad2(ds.getHours())+":"+pad2(ds.getMinutes())}</span>
                    <span class="wk-task-dot${done ? " done" : ""}" style="--c:#64748b"></span>
                    <span><span class="ag-title">${escM(task.title || "(névtelen feladat)")}</span><br><span class="ag-tasklist">${escM(task.listTitle || "Feladatok")}</span></span>
                    <span></span>
                </div>`;
                return;
            }
            const { clean, status } = parseValidation(ev.summary);
            const hex = eventColorHex(ev, clean);
            const napDb = evNapok(ev).length;
            const time = (allDay ? "egész nap" : pad2(ds.getHours())+":"+pad2(ds.getMinutes())) + (napDb > 1 ? ` · ${napDb} nap` : "");
            const meetUrl = getMeetLink(ev);
            const meetHtml = meetUrl ? `<a class="ag-meet" href="${meetUrl}" target="_blank" rel="noopener" title="Csatlakozás a Google Meethez">${calSvg("video")} Meet</a>` : "";
            html += `<div class="ag-item" data-event-id="${ev.id||""}" data-title="${escM(ev.summary||"")}">
                <span class="ag-time">${time}</span>
                <span class="ag-dot" style="background:${hex}"></span>
                <span><span class="ag-title">${escM(statusTitle(clean, status))}</span>${meetUrl?`<br>${meetHtml}`:""}</span>
                <span class="ag-del" title="Törlés">×</span>
            </div>`;
        });
        html += '</div>';
        grid.innerHTML = html;
    }

    // A Google API hibaüzenetét is megmutatjuk – a puszta státuszkódból nem derül
    // ki, mi a baj a kéréssel (pl. "Invalid value for ...").
    async function apiError(res, prefix){
        let msg = "";
        try { const j = await res.json(); msg = (j && j.error && j.error.message) || ""; } catch(_){}
        const err = new Error(prefix + ": " + res.status + (msg ? " – " + msg : ""));
        err.status = res.status;
        return err;
    }

    // singleEvents=true mellett az ismétlődő esemény egy-egy előfordulása jön vissza:
    // ilyenkor a recurringEventId mutat a sorozat mester-eseményére.
    const isRecurring = ev => !!(ev && (ev.recurringEventId || (ev.recurrence && ev.recurrence.length)));
    const seriesIdOf = ev => (ev && (ev.recurringEventId || ev.id)) || "";

    // Ismétlődő eseménynél – a Google Naptárhoz hasonlóan – megkérdezzük, mire
    // vonatkozzon a művelet: csak erre az alkalomra vagy az egész sorozatra.
    function askRecurringScope(title, actionLabel){
        return new Promise(resolve => {
            const overlay = document.createElement("div");
            overlay.className = "modal-overlay";
            overlay.innerHTML = `
                <div class="modal rec-modal">
                    <div class="modal-head">Ismétlődő esemény</div>
                    <div class="modal-body">
                        <p class="rec-txt">${escM(title || "Ez az esemény")} — ismétlődő esemény. Mire vonatkozzon a ${escM(actionLabel)}?</p>
                        <button type="button" class="rec-opt" data-scope="single"><b>Csak ez az előfordulás</b><span>A sorozat többi alkalma változatlan marad.</span></button>
                        <button type="button" class="rec-opt" data-scope="all"><b>Az összes előfordulás</b><span>A sorozat minden alkalmára érvényes.</span></button>
                    </div>
                    <div class="modal-foot"><button class="btn" data-scope="">Mégse</button></div>
                </div>`;
            document.body.appendChild(overlay);
            const done = v => { overlay.remove(); resolve(v || null); };
            overlay.addEventListener("click", e => {
                if (e.target === overlay) return done(null);
                const b = e.target.closest("[data-scope]"); if (!b) return;
                done(b.dataset.scope);
            });
        });
    }

    // Az átfedő naptárak eseményei a SAJÁT naptárukban módosulnak – a többi az
    // aktív (felül kiválasztott) naptárban.
    function calIdFor(id){
        // Sorozat-szintű művelet a mester-azonosítóval jön – azt a példányain keresztül találjuk meg.
        const ev = id && (eventsById[id] || Object.values(eventsById).find(e => e.recurringEventId === id));
        return ev && ev._kulso ? encodeURIComponent(ev._kulso) : activeCalendarId();
    }
    // Csak olvasható átfedő naptár (pl. ünnepnapok, mások megosztott naptára):
    // szerkesztés helyett a Google Naptárban nyílik meg.
    function kulsoCsakOlvas(id){
        const ev = id && eventsById[id];
        if (!ev || !ev._kulso || ev._iras) return false;
        // más munkatárs nézetében nem visszük át a Google Naptárba
        const masNezet = window.sfViewedUid && window.sfCurrentUser && window.sfViewedUid !== window.sfCurrentUser.uid;
        if (ev.htmlLink && !masNezet) window.open(ev.htmlLink, "_blank", "noopener");
        return true;
    }
    async function getCalendarEvent(id){
        const token = getCalendarToken();
        const res = await fetch(
            "https://www.googleapis.com/calendar/v3/calendars/" + calIdFor(id) + "/events/" + encodeURIComponent(id),
            { headers: { Authorization: "Bearer " + token } });
        if (!res.ok) throw await apiError(res, "Betöltés hiba");
        return res.json();
    }

    // Az egész sorozatra szóló módosítás a mester-eseményt írja. A sorozat kezdő
    // DÁTUMÁT nem mozgatjuk – csak a napon belüli időpont és a hossz változik,
    // minden más mező (cím, típus, helyszín…) változatlanul megy át.
    async function updateSeries(masterId, patch){
        const body = Object.assign({}, patch);
        delete body.start; delete body.end;
        if (patch.start && patch.start.dateTime && patch.end && patch.end.dateTime){
            let master = null;
            try { master = await getCalendarEvent(masterId); } catch(_){}
            const mIso = master && master.start && master.start.dateTime;
            if (mIso){
                const nS = new Date(patch.start.dateTime), nE = new Date(patch.end.dateTime);
                const s = new Date(mIso);
                s.setHours(nS.getHours(), nS.getMinutes(), 0, 0);
                const e = new Date(s.getTime() + (nE - nS));
                body.start = { dateTime: localIso(s), timeZone: patch.start.timeZone };
                body.end   = { dateTime: localIso(e), timeZone: patch.end.timeZone };
            }
        }
        return updateCalendarEvent(masterId, body);
    }

    async function updateCalendarEvent(id, patch){
        let token = getCalendarToken();
        // Ha a meghívotti lista is változik, a Google küldjön értesítőt.
        const sendQ = patch && patch.attendees ? "&sendUpdates=all" : "";
        const doPatch = tok => fetch(
            "https://www.googleapis.com/calendar/v3/calendars/" + calIdFor(id) + "/events/" + encodeURIComponent(id) + "?conferenceDataVersion=1" + sendQ,
            { method: "PATCH", headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" }, body: JSON.stringify(patch) }
        );
        let res = await doPatch(token);
        if (res.status === 401 || res.status === 403){ token = await reconnectCalendar(); res = await doPatch(token); }
        if (!res.ok) throw await apiError(res, "Frissítés hiba");
        const frissEv = await res.json(); calCacheEsemeny(frissEv);
        return frissEv;
    }

    // Esemény áthelyezése másik naptárba (Google Calendar events.move). Sorozatnál a teljes sorozat mozog.
    async function moveCalendarEvent(id, honnanCal, hovaCal){
        let token = getCalendarToken();
        const doMove = tok => fetch("https://www.googleapis.com/calendar/v3/calendars/" + honnanCal + "/events/" + encodeURIComponent(id) + "/move?destination=" + encodeURIComponent(hovaCal),
            { method: "POST", headers: { Authorization: "Bearer " + tok } });
        let res = await doMove(token);
        if (res.status === 401 || res.status === 403){ token = await reconnectCalendar(); res = await doMove(token); }
        if (!res.ok) throw await apiError(res, "Áthelyezés hiba");
        calCacheTorol(id);
        return res.json();
    }

    async function deleteCalendarEvent(id){
        let token = getCalendarToken();
        const doDel = tok => fetch(
            "https://www.googleapis.com/calendar/v3/calendars/" + calIdFor(id) + "/events/" + encodeURIComponent(id),
            { method: "DELETE", headers: { Authorization: "Bearer " + tok } }
        );
        let res = await doDel(token);
        if (res.status === 401 || res.status === 403){ token = await reconnectCalendar(); res = await doDel(token); }
        if (!res.ok && res.status !== 410) throw await apiError(res, "Törlés hiba");
        calCacheTorol(id);
        return true;
    }

    // Meghívottak: vesszővel, pontosvesszővel vagy szóközzel elválasztott
    // e-mail címek. Csak a valódi címeket küldjük ki – egy elgépelt szó miatt a
    // Google az egész mentést visszautasítaná.
    function parseAttendees(raw){
        return String(raw || "").split(/[,;\s]+/).map(x => x.trim())
            .filter(x => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x));
    }
    const attendeesToText = ev => ((ev && ev.attendees) || [])
        .filter(a => !a.self && !a.resource).map(a => a.email).join(", ");
    // A résztvevők válasza (elfogadta / elutasította) a szerkesztőben látszik.
    const ATT_STATE = { accepted:["Elfogadta","#16a34a"], declined:["Elutasította","#dc2626"],
                        tentative:["Talán","#d97706"], needsAction:["Nem válaszolt","#94a3b8"] };
    function attendeeStateHtml(ev){
        const list = ((ev && ev.attendees) || []).filter(a => !a.self && !a.resource);
        if (!list.length) return "";
        return `<div class="ev-guests">` + list.map(a => {
            const st = ATT_STATE[a.responseStatus] || ATT_STATE.needsAction;
            return `<span class="ev-guest" data-evbvendeg="${escM(a.email)}"><span class="dot" style="background:${st[1]}"></span>${escM(a.email)} · ${st[0]}<button type="button" class="ev-guest-x" data-evbvendegki="${escM(a.email)}" title="Meghívott törlése" aria-label="${escM(a.email)} törlése">×</button></span>`;
        }).join("") + `</div>`;
    }

    async function createCalendarEvent({ summary, description, location, colorId, start, durationMin, addMeet, recurrence, extendedProperties, allDay, allDayEnd, attendees, calId }){
        let token = getCalendarToken();
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Budapest";
        const body = { summary };
        if (allDay){
            // Egész napos eseménynél a Google dátumot vár, és az "end" KIZÁRÓLAGOS,
            // ezért a következő nap kerül bele.
            // Többnapos: allDayEnd az utolsó nap (bezárólag).
            body.start = { date: ymd(start) };
            body.end   = { date: ymd(addDays(allDayEnd && allDayEnd > start ? allDayEnd : start, 1)) };
        } else {
            const end = new Date(start.getTime() + durationMin * 60000);
            body.start = { dateTime: localIso(start), timeZone: tz };
            body.end   = { dateTime: localIso(end),   timeZone: tz };
        }
        if (description) body.description = description;
        if (location) body.location = location;
        if (colorId) body.colorId = colorId;
        if (addMeet) body.conferenceData = meetConferenceData();
        if (recurrence && recurrence.length) body.recurrence = recurrence;
        if (extendedProperties) body.extendedProperties = extendedProperties;
        const att = parseAttendees(attendees);
        if (att.length) body.attendees = att.map(email => ({ email }));
        // sendUpdates=all: a meghívottak meg is kapják az értesítőt, különben
        // csak felkerülnének az eseményre, de nem tudnának róla.
        const sendQ = att.length ? "&sendUpdates=all" : "";

        async function doInsert(tok){
            return fetch("https://www.googleapis.com/calendar/v3/calendars/" + (calId ? encodeURIComponent(calId) : activeCalendarId()) + "/events?conferenceDataVersion=1" + sendQ, {
                method: "POST",
                headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" },
                body: JSON.stringify(body)
            });
        }
        let res = await doInsert(token);
        if (res.status === 401 || res.status === 403){
            // Lejárt vagy hiányzó írási jog → újra-engedélyezés, majd újrapróba
            token = await reconnectCalendar();
            res = await doInsert(token);
        }
        if (!res.ok) throw await apiError(res, "Mentés hiba");
        const ujEv = await res.json(); calCacheEsemeny(ujEv, { uj: true, calId: calId && calId !== "primary" ? calId : null });
        return ujEv;
    }

    // A modal ismétlődés-mezőiből RRULE-t épít: az "Egyéni…" heti ismétlődés a
    // kiválasztott napokkal (BYDAY), a heti gyakoriság INTERVAL-ként (pl. minden
    // 2. héten), a megadott vége-dátum pedig UNTIL-ként kerül bele (üres vége =
    // korlátlan ismétlődés).
    function buildRecurrence(overlay){
        const freq = overlay.querySelector("#qcRepeat").value;
        if (!freq) return undefined;
        const parts = [];
        if (freq === "CUSTOM"){
            parts.push("FREQ=WEEKLY");
            const days = Array.from(overlay.querySelectorAll("#qcRepeatDays button.active")).map(b => b.dataset.day);
            if (days.length) parts.push("BYDAY=" + days.join(","));
        } else {
            parts.push("FREQ=" + freq);
        }
        if (freq === "CUSTOM" || freq === "WEEKLY"){
            const every = parseInt(overlay.querySelector("#qcRepeatEvery").value, 10);
            if (every > 1) parts.push("INTERVAL=" + Math.min(52, every));
        }
        const endVal = overlay.querySelector("#qcRepeatEnd").value;
        if (endVal){
            const u = new Date(endVal + "T23:59:59");
            parts.push("UNTIL=" + u.getUTCFullYear() + pad2(u.getUTCMonth()+1) + pad2(u.getUTCDate())
                + "T" + pad2(u.getUTCHours()) + pad2(u.getUTCMinutes()) + pad2(u.getUTCSeconds()) + "Z");
        }
        return ["RRULE:" + parts.join(";")];
    }

    // ===================== EGYSÉGES ESEMÉNY / FELADAT ABLAK =====================
    // Új esemény, esemény szerkesztése és új feladat (Google Tasks) – mindhárom ugyanez az ablak.
    // Balra az esemény típusa (Ügyfél / Csapat / Magán), jobbra az adatok ikonos sorokban,
    // lent mindig: Megtörtént / Elmaradt / Még nincs, Mégse, Mentés.
    // o = { mod: "uj" | "szerk", fajta: "event" | "task", start, ev, id, title, srcList, srcIndex,
    //       durationMin, allDay, fajtaFix, listId }
    const EVB_IK = {
        naptar: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
        trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
        hely: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
        jegyzet: '<path d="M6 3.5h8.5l4 4V20a.5.5 0 0 1-.5.5H6a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5z"/><path d="M9 12h6M9 15.5h4"/>',
        ember: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5"/><path d="M16 4.5a3 3 0 0 1 0 6M21 20c0-2.6-1.6-4.3-4-4.8"/>',
        lista: '<path d="M9 7h11M9 12h11M9 17h11"/><circle cx="4.5" cy="7" r=".9"/><circle cx="4.5" cy="12" r=".9"/><circle cx="4.5" cy="17" r=".9"/>',
        video: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="m16 10 5-3v10l-5-3"/>',
        kuka: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>'
    };
    const evbIk = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${EVB_IK[k]}</svg>`;
    const EVB_UGYF = ["Elemzés", "Tanácsadás", "Szerviz", "Telefonparty"];
    const evbCsoport = t => !t.ovb ? "Magán" : EVB_UGYF.includes(t.label) ? "Ügyfél" : "Csapat";
    const hmOf = d => pad2(d.getHours()) + ":" + pad2(d.getMinutes());

    // RRULE → az ismétlődés-mezők értékei (amit nem tudunk visszaadni, „idegen” marad, és változatlanul megy tovább)
    function rruleBol(rec){
        const sor = (rec || []).find(x => /^RRULE:/i.test(x)); if (!sor) return { freq: "" };
        const p = {}; sor.slice(6).split(";").forEach(kv => { const [k, v] = kv.split("="); if (k) p[k.toUpperCase()] = v || ""; });
        const ki = { freq: p.FREQ || "", every: parseInt(p.INTERVAL, 10) || 1, days: [], until: "", idegen: false };
        if (p.UNTIL){ const m = /^(\d{4})(\d{2})(\d{2})/.exec(p.UNTIL); if (m) ki.until = `${m[1]}-${m[2]}-${m[3]}`; }
        if (p.COUNT || p.BYMONTHDAY || p.BYSETPOS || !["DAILY", "WEEKLY", "MONTHLY", "YEARLY"].includes(ki.freq)) ki.idegen = true;
        if (p.BYDAY){
            const napok = p.BYDAY.split(",");
            if (ki.freq !== "WEEKLY" || napok.some(x => !/^(MO|TU|WE|TH|FR|SA|SU)$/.test(x))) ki.idegen = true;
            else { ki.freq = "CUSTOM"; ki.days = napok; }
        }
        if (ki.idegen) ki.szoveg = sor;
        return ki;
    }

    // Alapértelmezett helyszínek (gyorsgombok a Helyszín mező alatt)
    const EVB_HELYEK = [["Laki Kereskedelmi Központ", "Laki Kereskedelmi Központ, Budapest, Róbert Károly krt. 59, 1134"],
                        ["Gold Irodaház", "Gold Irodaház, Budapest, Forgách utca 19, 1139"]];
    // meghívás: a struktúrában fölöttem / alattam lévők gyors hozzáadása
    function evbKapcsHtml(){
        const k = window.sfStrukturaKapcsolatok || []; if (!k.length) return "";
        const cimke = { "felettes": "felettes", "felettes+": "felettes", "beosztott": "MT", "beosztott+": "MT" };
        const sorr = x => ({ "felettes": 0, "felettes+": 1, "beosztott": 2, "beosztott+": 3 })[x.rel];
        return `<div class="evb-kapcs"><span>Struktúra:</span>${k.slice().sort((a, b) => sorr(a) - sorr(b) || a.nev.localeCompare(b.nev, "hu")).map(x =>
            `<button type="button" data-evbkap="${escM(x.email)}" class="${x.rel.startsWith("felettes") ? "fel" : ""}" title="${escM(x.email)}">+ ${escM(x.nev)} <i>${cimke[x.rel]}</i></button>`).join("")}
            ${k.length > 1 ? `<button type="button" data-evbkapmind class="mind">+ mindenki</button>` : ""}</div>`;
    }
    // a saját válaszom egy meghívásra (nem én szerveztem)
    function evMeghivo(ev){ if (!ev || !ev.attendees || (ev.organizer && ev.organizer.self)) return null; return ev.attendees.find(a => a.self) || null; }
    // Csak a saját nézetben: ha más szervezte és meghívtak (nem utasítottad el), a szervező neve és monogramja.
    function evSzervMono(ev){
        if (window.sfViewedUid && window.sfCurrentUser && window.sfViewedUid !== window.sfCurrentUser.uid) return null;
        const me = evMeghivo(ev); if (!me || me.responseStatus === "declined") return null;
        const o = ev.organizer || {}, nev = (o.displayName || "").trim();
        const lok = String(o.email || "").split("@")[0].replace(/[._-]+/g, " ").trim();
        const m = initials(nev || lok || "?").slice(0, 2);
        return { m, nev: nev || o.email || "ismeretlen" };
    }
    const RSVP = [["accepted", "✓ Elfogadom"], ["tentative", "Talán"], ["declined", "✕ Nem megyek"]];
    function evbAblak(o){
        const szerk = o.mod === "szerk", ev = o.ev || null, id = o.id || (ev && ev.id) || "";
        let fajta = o.fajta === "task" ? "task" : "event";
        const fajtaValthato = !szerk && !o.fajtaFix;
        const allDay0 = szerk ? !ev.start.dateTime : !!o.allDay;
        const start = szerk ? new Date(ev.start.dateTime || (ev.start.date + "T00:00:00")) : new Date(o.start || defaultNewEventStart());
        const end = szerk ? new Date(ev.end.dateTime || (ev.end.date + "T00:00:00")) : new Date(start.getTime() + (o.durationMin || 60) * 60000);
        const fromClient = o.srcList === "money" || o.srcList === "career";
        let status = null, alap = o.title || "", tipus0 = null, eh0 = "100", cleanCim = "";
        if (szerk || (o.masol && ev)){
            const pv = parseValidation(ev.summary); status = szerk ? pv.status : null; cleanCim = pv.clean;
            const sp = splitEventTitle(pv.clean); alap = sp.base; tipus0 = sp.type;
            eh0 = sp.units || (sp.type && sp.type.unit ? "0" : "100");
        }
        const status0 = status;
        // A típus elsősorban a címből jön; ha onnan nem, a Google-színből – nem az „Egyéb”-ből, különben
        // egy puszta mentés más színre festené az eseményt.
        const szinTipus = (szerk || o.masol) && ev && ev.colorId && EVENT_TYPES.find(t => t.colorId === ev.colorId);
        const priv0 = (ev && ev.extendedProperties && ev.extendedProperties.private) || {};
        // a mentéskor választott típus (sfTipus) az elsődleges – a szín több típusnál is ugyanaz lehet, ezért abból csak végső esetben
        const mentettTipus = (szerk || o.masol) && priv0.sfTipus && EVENT_TYPES.find(t => t.label === priv0.sfTipus);
        let curType = Math.max(0, EVENT_TYPES.indexOf(mentettTipus || tipus0 || szinTipus || EVENT_TYPES.find(t => t.label === (fromClient ? "Tanácsadás" : "Egyéb"))));
        const travel0 = parseInt(priv0.sfTravelMin, 10) || 0;
        const dateStr = ymd(start), startStr = hmOf(start), endStr = hmOf(end);
        const zaro = allDay0 ? addDays(end, -1) : end;
        const endDateStr = ymd(zaro < start ? start : zaro);
        const tobbNap0 = endDateStr !== dateStr;
        const meetUrl = szerk ? getMeetLink(ev) : "";

        const overlay = document.createElement("div");
        overlay.className = "modal-overlay";
        overlay.innerHTML = `
            <div class="modal evb" role="dialog" aria-labelledby="qcHeadTitle">
                <div class="evb-fej">
                    <b id="qcHeadTitle"></b>
                    <div class="evb-fajta" id="qcKind"${fajtaValthato ? "" : " hidden"}>
                        <button type="button" data-kind="event">Esemény</button>
                        <button type="button" data-kind="task">Feladat</button>
                    </div>
                    ${szerk ? `<button type="button" class="evb-torol" id="qcDelete" title="Törlés" aria-label="Törlés">${evbIk("kuka")}</button>` : ""}
                    <button type="button" class="evb-x" id="qcX" aria-label="Bezárás">&times;</button>
                </div>
                <div class="evb-ket">
                    <div class="evb-jobb">
                        <input id="qcTitle" class="evb-cim" value="${escM(alap)}" aria-label="Cím">
                        <div class="evb-sor evb-naptar csak-esemeny" id="qcCalWrap" hidden>
                            <span class="evb-ik"><i class="evb-cal-pont" id="qcCalPont"></i></span>
                            <select id="qcCal" class="evb-be" aria-label="Melyik naptárba"></select>
                        </div>
                        <div class="evb-sor evb-naptar csak-feladat">
                            <span class="evb-ik">${evbIk("lista")}</span>
                            <select id="qcLista" class="evb-be" aria-label="Lista"></select>
                            <select id="qcPrio" class="evb-be evb-prio" aria-label="Prioritás"><option value="">Prioritás: nincs</option>${FD_PRIOS.map(p => `<option value="${escM(p)}">Prioritás: ${escM(p)}</option>`).join("")}</select>
                        </div>
                        <div class="evb-sor evb-naptar csak-feladat">
                            <span class="evb-ik">${evbIk("ember")}</span>
                            <input id="qcUgyfel" class="evb-be" list="qcUgyfelL" placeholder="Ügyfélhez kötés (nem kötelező)" autocomplete="off" aria-label="Ügyfél"
                                value="${escM(((o.ugyfelId && ufUgyfelek().find(r => r.id === o.ugyfelId)) || {}).name || "")}">${ufDatalist("qcUgyfelL")}
                        </div>
                        <div class="evb-sor">
                            <span class="evb-ik">${evbIk("naptar")}</span>
                            <div class="evb-ido">
                                <input id="qcDate" type="date" value="${dateStr}" aria-label="Kezdő nap">
                                <span id="qcStartWrap" class="evb-tol"><input id="qcStartT" type="time" value="${startStr}" aria-label="Kezdés"><span class="evb-veg">–</span><input id="qcEndT" class="evb-veg" type="time" value="${endStr}" aria-label="Vége"></span>
                                <span class="evb-hossz evb-veg" id="qcHossz"></span>
                                <div class="evb-kapcs">
                                    <label class="evb-pipa"><input type="checkbox" id="qcAllDay"${allDay0 ? " checked" : ""}> Egész nap</label>
                                    <button type="button" class="evb-link csak-esemeny" id="qcTobbGomb">${tobbNap0 ? "Egy napos" : "Több napos"}</button>
                                </div>
                                <div class="evb-zaro csak-esemeny" id="qcZaroWrap"${tobbNap0 ? "" : " hidden"}><span>Záró nap <i class="ev-tobbnap" id="qcTobbNap"></i></span><input id="qcEndDate" type="date" value="${endDateStr}" min="${dateStr}" aria-label="Záró nap"></div>
                                <button type="button" class="evb-ism csak-esemeny" id="qcIsmOss" hidden></button>
                            </div>
                        </div>
                        ${(() => { const me = szerk && evMeghivo(ev); if (!me) return ""; const szerv = (ev.organizer && (ev.organizer.displayName || ev.organizer.email)) || "";
                            return `<div class="evb-rsvp${me.responseStatus === "needsAction" ? " uj" : ""}"><span>📩 <b>Meghívás</b>${szerv ? ` – ${escM(szerv)}` : ""}${me.responseStatus === "needsAction" ? " · még nem válaszoltál" : ""}</span>
                                <div>${RSVP.map(([k, n]) => `<button type="button" data-evbrsvp="${k}" class="${me.responseStatus === k ? "on " + k : ""}">${n}</button>`).join("")}</div></div>`; })()}
                        <div class="evb-sor csak-esemeny" id="qcUnitWrap" hidden>
                            <span class="evb-ik">${evbIk("trend")}</span>
                            <div class="evb-eh"><input id="qcUnit" type="number" min="0" step="1" value="${escM(eh0)}" inputmode="decimal" aria-label="Várható egység"><b>EH</b><small>várható egység</small></div>
                        </div>
                        <div class="evb-sor csak-esemeny">
                            <span class="evb-ik">${evbIk("hely")}</span>
                            <div class="evb-oszl"><input id="qcLoc" class="evb-be" value="${escM((ev && ev.location) || "")}" placeholder="Helyszín" aria-label="Helyszín">
                            <div class="evb-hely-gy">${EVB_HELYEK.map(([n, cim]) => `<button type="button" data-evbhely="${escM(cim)}" class="${(ev && ev.location) === cim ? "on" : ""}" title="${escM(cim)}">📍 ${escM(n)}</button>`).join("")}</div>
                            <a id="qcMaps" class="evb-al" href="${mapsUrl(ev && ev.location)}" target="_blank" rel="noopener"${ev && ev.location ? "" : " hidden"}>Megnyitás a Google Térképen ↗</a></div>
                        </div>
                        <div class="evb-sor">
                            <span class="evb-ik">${evbIk("jegyzet")}</span>
                            <textarea id="qcNote" class="evb-be" rows="1" placeholder="Jegyzet" aria-label="Jegyzet">${escM((ev && ev.description) || "")}</textarea>
                        </div>
                        <div class="evb-sor csak-esemeny">
                            <span class="evb-ik">${evbIk("ember")}</span>
                            <div class="evb-oszl"><input id="qcGuests" class="evb-be" value="${escM(szerk ? attendeesToText(ev) : "")}" placeholder="Meghívottak (e-mail címek vesszővel)" aria-label="Meghívottak">
                            ${evbKapcsHtml()}
                            ${szerk ? attendeeStateHtml(ev) : ""}</div>
                        </div>
                        ${meetUrl ? `<div class="evb-sor csak-esemeny"><span class="evb-ik">${evbIk("video")}</span><a class="evb-be evb-meet" href="${meetUrl}" target="_blank" rel="noopener">Google Meet – csatlakozás ↗</a></div>` : ""}
                    </div>
                    <aside class="evb-old">
                        <div class="evb-szak csak-esemeny"><div class="evb-szcim">Típus</div><nav class="evb-tip" id="qcTiles" aria-label="Esemény típusa"></nav></div>
                        <div class="evb-szak"><div class="evb-szcim">Beállítások</div>
                        <button type="button" class="evb-tovabb" id="qcAdvToggle" aria-expanded="true" hidden><span class="ev-adv-chev">▸</span><span id="qcAdvCim"></span></button>
                        <div class="ev-adv evb-adv" id="qcAdv">
                            <div class="csak-esemeny">
                                <div class="ev-grid2">
                                    <div class="ev-row-field">
                                        <label class="lbl" for="qcRepeat">Ismétlődés</label>
                                        <select id="qcRepeat" class="ev-input">
                                            <option value="">Nincs ismétlődés</option>
                                            <option value="DAILY">Minden nap</option>
                                            <option value="WEEKLY">Minden héten</option>
                                            <option value="MONTHLY">Minden hónapban</option>
                                            <option value="YEARLY">Minden évben</option>
                                            <option value="CUSTOM">Egyéni…</option>
                                        </select>
                                    </div>
                                    <div class="ev-row-field" id="qcRepeatEndWrap" hidden><label class="lbl" for="qcRepeatEnd">Ismétlés vége (üresen: soha)</label><input id="qcRepeatEnd" type="date" class="ev-input"></div>
                                </div>
                                <div class="ev-row-field" id="qcRepeatEveryWrap" hidden>
                                    <label class="lbl" for="qcRepeatEvery">Hány hetente ismétlődjön</label>
                                    <div class="ev-every"><span>Minden</span><input id="qcRepeatEvery" type="number" min="1" max="52" step="1" value="1" class="ev-input"><span>. héten</span></div>
                                </div>
                                <div class="ev-row-field" id="qcRepeatDaysWrap" hidden>
                                    <label class="lbl">Mely napokon ismétlődjön</label>
                                    <div class="ev-days" id="qcRepeatDays">
                                        ${RRULE_DAYS.map(d => `<button type="button" data-day="${d.code}"${d.jsDay === start.getDay() ? ' class="active"' : ''}>${d.label}</button>`).join("")}
                                    </div>
                                </div>
                                <p class="evb-megj" id="qcRepeatMegj" hidden></p>
                                ${meetUrl ? "" : `<div class="ev-row">
                                    <span class="ev-row-ic">${calSvg("video")}</span>
                                    <div class="ev-row-txt"><span class="t1">Google Meet hívás</span><span class="t2">Link automatikusan generálódik mentéskor</span></div>
                                    <label class="ev-switch"><input type="checkbox" id="qcMeet"><span></span></label>
                                </div>`}
                                <div class="ev-row">
                                    <span class="ev-row-ic">${calSvg("car")}</span>
                                    <div class="ev-row-txt"><span class="t1">Utazási idő</span><span class="t2">Az esemény fölött jelenik meg a naptárban</span></div>
                                    <span class="evb-utperc" id="qcTravelWrap"${travel0 ? "" : " hidden"}><input id="qcTravelMin" type="number" min="5" step="5" value="${travel0 || 30}" class="ev-input" aria-label="Utazási idő (perc)"> perc</span>
                                    <label class="ev-switch"><input type="checkbox" id="qcTravel"${travel0 ? " checked" : ""}><span></span></label>
                                </div>
                            </div>
                            <div class="ev-row-field csak-feladat">
                                <label class="lbl" for="qcFdRep">Ismétlés</label>
                                <select id="qcFdRep" class="ev-input">${FD_REPEATS.map(([k, l]) => `<option value="${escM(k)}">${escM(l)}</option>`).join("")}</select>
                            </div>
                        </div>
                        </div>
                    </aside>
                </div>
                <div class="evb-lab">
                    <div class="evb-allapot" id="qcSeg" role="group" aria-label="Állapot">
                        <button type="button" id="qcNo">${calSvg("x")} Elmaradt</button>
                        <button type="button" id="qcNone">Még nincs</button>
                        <button type="button" id="qcYes">${calSvg("check")} Megtörtént</button>
                    </div>
                    <span class="evb-uzi" id="qcUzi" role="status"></span>
                    <button type="button" class="btn" id="qcMegse">Mégse</button>
                    <button type="button" class="btn primary" id="qcSave">Mentés</button>
                </div>
            </div>`;
        document.body.appendChild(overlay);
        const $ = s => overlay.querySelector(s);
        const mod = $(".evb");
        const close = () => overlay.remove();
        overlay.addEventListener("click", e => { if (e.target === overlay) close(); });
        $("#qcX").addEventListener("click", close);
        $("#qcMegse").addEventListener("click", close);

        // ---- típus-oldalsáv ----
        const tilesBox = $("#qcTiles");
        tilesBox.innerHTML = ["Ügyfél", "Csapat", "Magán"].map(g => `<div class="evb-gr"><div class="evb-g">${g}</div><div class="evb-chs">` + EVENT_TYPES.map((t, i) => ({ t, i })).filter(x => evbCsoport(x.t) === g)
            .map(({ t, i }) => `<button type="button" data-ti="${i}"><i style="background:${GCAL_HEX[t.colorId] || DEFAULT_EVENT_HEX}"></i>${escM(t.label)}</button>`).join("") + `</div></div>`).join("");
        const syncTipus = () => {
            $("#qcUnitWrap").hidden = !EVENT_TYPES[curType].unit;
            tilesBox.querySelectorAll("[data-ti]").forEach(x => x.classList.toggle("on", +x.dataset.ti === curType));
            const on = tilesBox.querySelector(".on"); if (on && tilesBox.scrollWidth > tilesBox.clientWidth) tilesBox.scrollLeft = on.offsetLeft - 8;
        };
        tilesBox.addEventListener("click", e => { const b = e.target.closest("[data-ti]"); if (!b) return; curType = +b.dataset.ti; syncTipus(); });

        // ---- állapot: mindig látszik, a három gomb közül egy aktív ----
        const setStatus = s => {
            status = s;
            $("#qcYes").classList.toggle("active", s === "yes");
            $("#qcNo").classList.toggle("active", s === "no");
            $("#qcNone").classList.toggle("active", s === null);
        };
        $("#qcYes").addEventListener("click", () => setStatus("yes"));
        $("#qcNo").addEventListener("click", () => setStatus("no"));
        $("#qcNone").addEventListener("click", () => setStatus(null));
        setStatus(status);

        // ---- Esemény / Feladat ----
        const syncFajta = () => {
            const fel = fajta === "task";
            mod.classList.toggle("evb-feladat", fel);
            $("#qcKind").querySelectorAll("[data-kind]").forEach(b => b.classList.toggle("on", b.dataset.kind === fajta));
            $("#qcHeadTitle").textContent = szerk ? (evKind(ev) === "task" ? "Feladat szerkesztése" : "Esemény szerkesztése") : fel ? "Új feladat" : o.masol ? "Esemény másolása" : "Új esemény";
            $("#qcTitle").placeholder = fel ? "Mi a teendő?" : "Ügyfél neve vagy esemény címe";
            $("#qcAdvCim").textContent = fel ? " Ismétlés" : " Ismétlődés, Meet, utazási idő";
            if (fel){ if (!$("#qcZaroWrap").hidden) $("#qcTobbGomb").click(); listaToltes(); }
            syncHossz();
        };
        $("#qcKind").addEventListener("click", e => { const b = e.target.closest("[data-kind]"); if (!b) return; fajta = b.dataset.kind; syncFajta(); });

        // ---- melyik naptárba (új eseménynél) ----
        const calSel = $("#qcCal"), calWrap = $("#qcCalWrap"), calPont = $("#qcCalPont");
        const masNezet = window.sfViewedUid && window.sfCurrentUser && window.sfViewedUid !== window.sfCurrentUser.uid;
        const calPontSzin = () => { const op = calSel.selectedOptions[0]; calPont.style.background = op ? op.dataset.szin : "#94a3b8"; };
        const calToltes = l => {
            // szerkesztéskor csak kiírjuk, melyik naptárban van az esemény (áthelyezni a Google Naptárban lehet)
            // szerkesztéskor a jelenlegi naptár van kiválasztva; másikat választva mentéskor az esemény átkerül oda
            if (szerk){
                const kid = ev && ev._kulso, L = l || [];
                const c = L.find(x => kid ? x.id === kid : (calOwnId ? x.id === calOwnId : x.primary)) || (!kid && L.find(x => x.primary));
                if (!c){ calWrap.hidden = true; return; }
                const sajatVal = c.primary ? "primary" : c.id;
                const masok = (masNezet || (ev && ev._kulso && !ev._iras)) ? [] : L.filter(x => x.iras && x !== c);
                calSel.innerHTML = [c, ...masok].map(x => { const v = x.primary ? "primary" : x.id;
                    return `<option value="${escM(v)}" data-szin="${escM(x.szin || "#94a3b8")}"${v === sajatVal ? " selected" : ""}>${escM(x.primary ? "Saját naptár" : x.nev)}${x === c ? "" : " – áthelyezés ide"}</option>`; }).join("");
                calSel.dataset.eredeti = sajatVal; calSel.dataset.honnan = kid ? encodeURIComponent(kid) : (c.primary ? "primary" : encodeURIComponent(c.id));
                calSel.disabled = !masok.length; calSel.classList.toggle("csak-kiir", !masok.length);
                calWrap.title = masok.length ? "Melyik naptárban legyen – másikat választva mentéskor átkerül" : "Ebben a naptárban van az esemény";
                calWrap.hidden = false; calPontSzin(); return;
            }
            const irhato = (l || []).filter(c => c.iras);
            if (masNezet || irhato.length < 2){ calWrap.hidden = true; return; }
            let al = ""; try { al = localStorage.getItem("sf_cal_uj") || ""; } catch(_){}
            if (!irhato.some(c => (c.primary ? "primary" : c.id) === al)) al = calOwnId && irhato.some(c => c.id === calOwnId) ? calOwnId : "primary";
            calSel.innerHTML = irhato.map(c => { const v = c.primary ? "primary" : c.id;
                return `<option value="${escM(v)}" data-szin="${escM(c.szin)}"${v === al ? " selected" : ""}>${escM(c.primary ? "Saját naptár" : c.nev)}</option>`; }).join("");
            calWrap.hidden = false; calPontSzin();
        };
        calSel.addEventListener("change", () => { calPontSzin(); if (!szerk) try { localStorage.setItem("sf_cal_uj", calSel.value); } catch(_){} });
        if (calLista) calToltes(calLista); else if (!masNezet) calListaBetolt(getCalendarToken()).then(l => { if (overlay.isConnected) calToltes(l); }).catch(() => {});

        // ---- lista (új feladatnál) ----
        let listaKesz = false;
        const listaRajz = () => {
            const sorrend = gtLists.slice().sort((a, b) => fdRank(a.id) - fdRank(b.id));
            const al = o.listId && sorrend.some(l => l.id === o.listId) ? o.listId : (fdAddListId && sorrend.some(l => l.id === fdAddListId) ? fdAddListId : ((sorrend.find(l => l.id !== pgListId) || sorrend[0]) || {}).id);
            $("#qcLista").innerHTML = sorrend.length ? sorrend.map(l => `<option value="${escM(l.id)}"${l.id === al ? " selected" : ""}>${escM(l.title)}</option>`).join("")
                : `<option value="">Google Tasks – mentéskor összekötöm</option>`;
        };
        const listaToltes = () => {
            if (listaKesz) return; listaKesz = true; listaRajz();
            if (!gtLists.length) tasksForCalendar().then(() => { if (overlay.isConnected) listaRajz(); }).catch(() => {});
        };

        // ---- időpont: egész nap, több napos, időtartam ----
        const allDayChk = $("#qcAllDay"), zaroWrap = $("#qcZaroWrap"), tobbGomb = $("#qcTobbGomb"), hosszEl = $("#qcHossz");
        const qcDateEl = $("#qcDate"), qcEndDateEl = $("#qcEndDate");
        const syncTobbNap = () => {
            const a = qcDateEl.value, b = qcEndDateEl.value;
            const db = a && b ? Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400000) + 1 : 1;
            $("#qcTobbNap").textContent = db > 1 ? `· ${db} nap` : "";
        };
        const syncHossz = () => {
            const a = $("#qcStartT").value, b = $("#qcEndT").value;
            const p = a && b ? ((+b.slice(0, 2) * 60 + +b.slice(3)) - (+a.slice(0, 2) * 60 + +a.slice(3))) : 0;
            hosszEl.textContent = allDayChk.checked || !zaroWrap.hidden || p <= 0 ? "" : p % 60 ? (p >= 60 ? `${Math.floor(p / 60)} ó ${p % 60} p` : `${p} perc`) : `${p / 60} óra`;
        };
        const syncAllDay = () => {
            const on = allDayChk.checked;
            $("#qcStartWrap").hidden = on;
            const tc = $("#qcTravel"); tc.closest(".ev-row").hidden = on;
            if (on && tc.checked){ tc.checked = false; $("#qcTravelWrap").hidden = true; }
            syncHossz();
        };
        allDayChk.addEventListener("change", syncAllDay);
        // új ablakban Feladatra váltva alapból csak dátum (Egész nap), Eseményre vissza az eredeti állapot
        if (!szerk) $("#qcKind").addEventListener("click", e => { if (!e.target.closest("[data-kind]")) return;
            const kell = fajta === "task" ? true : !!o.allDay;
            if (allDayChk.checked !== kell){ allDayChk.checked = kell; syncAllDay(); } });
        ["#qcStartT", "#qcEndT"].forEach(s => $(s).addEventListener("input", syncHossz));
        // a kezdés eltolásakor a vége vele mozog (a hossz marad)
        let elozoKezd = $("#qcStartT").value;
        $("#qcStartT").addEventListener("change", () => {
            const a = $("#qcStartT").value, b = $("#qcEndT").value; if (!a || !b || !elozoKezd) { elozoKezd = a; return; }
            const perc = s => +s.slice(0, 2) * 60 + +s.slice(3), d = perc(a) - perc(elozoKezd), uj = Math.min(23 * 60 + 59, Math.max(0, perc(b) + d));
            if (zaroWrap.hidden) $("#qcEndT").value = pad2(Math.floor(uj / 60)) + ":" + pad2(uj % 60);
            elozoKezd = a; syncHossz();
        });
        tobbGomb.addEventListener("click", () => {
            zaroWrap.hidden = !zaroWrap.hidden; tobbGomb.textContent = zaroWrap.hidden ? "Több napos" : "Egy napos";
            if (zaroWrap.hidden) qcEndDateEl.value = qcDateEl.value;
            syncTobbNap(); syncHossz();
        });
        let qcElozoKezd = qcDateEl.value;
        qcDateEl.addEventListener("change", () => {
            const a = qcDateEl.value; if (!a) return;
            if (!qcEndDateEl.value || qcEndDateEl.value === qcElozoKezd || qcEndDateEl.value < a) qcEndDateEl.value = a;
            qcEndDateEl.min = a; qcElozoKezd = a; syncTobbNap();
        });
        qcEndDateEl.addEventListener("change", () => { if (qcEndDateEl.value && qcEndDateEl.value < qcDateEl.value) qcEndDateEl.value = qcDateEl.value; syncTobbNap(); });

        // ---- helyszín, jegyzet, további beállítások ----
        // meghívottak: struktúra-gombok
        // Egy már meghívott ember gombjára újra kattintva lekerül; a meghívottak listája (válaszokkal) élőben frissül, × gombbal is törölhető.
        const vendegSync = () => {
            const lista = parseAttendees($("#qcGuests").value).map(y => y.toLowerCase());
            overlay.querySelectorAll("[data-evbkap]").forEach(x => x.classList.toggle("van", lista.includes(x.dataset.evbkap.toLowerCase())));
            const g = overlay.querySelector(".ev-guests"); if (!g) return;
            g.querySelectorAll("[data-evbvendeg]").forEach(x => { x.hidden = !lista.includes(x.dataset.evbvendeg.toLowerCase()); });
        };
        const vendegKi = email => { const inp = $("#qcGuests");
            inp.value = parseAttendees(inp.value).filter(x => x.toLowerCase() !== email.toLowerCase()).join(", "); inp.dispatchEvent(new Event("input", { bubbles: true })); };
        overlay.querySelectorAll("[data-evbkap], [data-evbkapmind]").forEach(b => b.addEventListener("click", () => {
            const inp = $("#qcGuests"), van = new Set(parseAttendees(inp.value).map(x => x.toLowerCase()));
            if (b.hasAttribute("data-evbkap") && van.has(b.dataset.evbkap.toLowerCase())) return vendegKi(b.dataset.evbkap);
            const uj = b.hasAttribute("data-evbkapmind") ? (window.sfStrukturaKapcsolatok || []).map(x => x.email) : [b.dataset.evbkap];
            inp.value = parseAttendees(inp.value).concat(uj.filter(x => !van.has(x.toLowerCase()))).join(", "); inp.dispatchEvent(new Event("input", { bubbles: true }));
        }));
        $("#qcGuests").addEventListener("input", vendegSync);
        overlay.addEventListener("click", e => { const x = e.target.closest("[data-evbvendegki]"); if (x) vendegKi(x.dataset.evbvendegki); });
        vendegSync();
        // meghívásra válasz (elfogadom / talán / nem megyek)
        overlay.querySelectorAll("[data-evbrsvp]").forEach(b => b.addEventListener("click", async () => {
            const v = b.dataset.evbrsvp; overlay.querySelectorAll("[data-evbrsvp]").forEach(x => x.disabled = true);
            try {
                const att = (ev.attendees || []).map(a => a.self ? Object.assign({}, a, { responseStatus: v }) : a);
                await updateCalendarEvent(id, { attendees: att }); ev.attendees = att;
                if (typeof sfToast === "function") sfToast(v === "accepted" ? "Meghívás elfogadva." : v === "declined" ? "Meghívás elutasítva." : "Válasz: talán.");
                close(); initCalendar();
            } catch(e){ alert("A válasz nem ment el: " + (e && e.message || e)); overlay.querySelectorAll("[data-evbrsvp]").forEach(x => x.disabled = false); }
        }));
        const locInput = $("#qcLoc"), locMaps = $("#qcMaps");
        const helyGy = () => overlay.querySelectorAll("[data-evbhely]").forEach(b => b.classList.toggle("on", b.dataset.evbhely === locInput.value.trim()));
        const syncMaps = v => { locMaps.href = mapsUrl(v); locMaps.hidden = !v || !szerk; helyGy(); };
        locInput.addEventListener("input", () => syncMaps(locInput.value.trim()));
        overlay.querySelectorAll("[data-evbhely]").forEach(b => b.addEventListener("click", () => { locInput.value = b.dataset.evbhely; syncMaps(locInput.value); }));
        attachPlaceSearch(locInput, syncMaps);
        const noteEl = $("#qcNote");
        const noteNo = () => { noteEl.style.height = "auto"; noteEl.style.height = Math.min(180, noteEl.scrollHeight) + "px"; };
        noteEl.addEventListener("input", noteNo);
        const adv = $("#qcAdv"), advToggle = $("#qcAdvToggle");
        const advNyit = nyit => { adv.hidden = !nyit; advToggle.setAttribute("aria-expanded", String(nyit)); advToggle.querySelector(".ev-adv-chev").textContent = nyit ? "▾" : "▸"; };
        advToggle.addEventListener("click", () => advNyit(adv.hidden));
        const travelChk = $("#qcTravel");
        travelChk.addEventListener("change", () => { $("#qcTravelWrap").hidden = !travelChk.checked; });

        // ---- ismétlődés ----
        const repeatSel = $("#qcRepeat");
        let recIdegen = null, recDirty = false;
        const syncRepeat = () => {
            const v = repeatSel.value;
            $("#qcRepeatDaysWrap").hidden = v !== "CUSTOM";
            $("#qcRepeatEveryWrap").hidden = !(v === "WEEKLY" || v === "CUSTOM");
            $("#qcRepeatEndWrap").hidden = !v || v === "KEEP";
            $("#qcRepeatMegj").hidden = v !== "KEEP";
            if (typeof ismOss === "function") ismOss();
        };
        const HETENTE = { 2: "Kéthetente", 3: "Háromhetente", 4: "Négyhetente" };
        const ismOss = () => {
            const v = repeatSel.value, el = $("#qcIsmOss"); if (!el) return;
            if (!v){ el.hidden = true; return; }
            const n = parseInt($("#qcRepeatEvery").value, 10) || 1;
            const heti = n > 1 ? (HETENTE[n] || `${n} hetente`) : "Minden héten";
            const napok = Array.from(overlay.querySelectorAll("#qcRepeatDays button.active")).map(b => b.textContent.trim());
            let t = v === "DAILY" ? "Minden nap" : v === "WEEKLY" ? heti : v === "CUSTOM" ? heti + (napok.length ? ": " + napok.join(", ") : "")
                : v === "MONTHLY" ? "Minden hónapban" : v === "YEARLY" ? "Minden évben" : "Egyedi ismétlődés (Google Naptár)";
            const u = $("#qcRepeatEnd").value;
            if (u && v !== "KEEP"){ const d = new Date(u + "T12:00:00"); t += ` · ${d.toLocaleDateString("hu-HU", { month: "short", day: "numeric" }).replace(/\.$/, "")}-ig`; }
            el.innerHTML = `🔁 ${escM(t)} <span>Módosítás ›</span>`; el.hidden = false;
        };
        $("#qcIsmOss").addEventListener("click", () => { repeatSel.scrollIntoView({ block: "center", behavior: "smooth" }); repeatSel.focus(); });
        ["#qcRepeatEnd", "#qcRepeatEvery"].forEach(x => $(x).addEventListener("input", () => setTimeout(ismOss, 0)));
        $("#qcRepeatDays").addEventListener("click", () => setTimeout(ismOss, 0));
        repeatSel.addEventListener("change", () => { recDirty = true; syncRepeat(); });
        ["#qcRepeatEnd", "#qcRepeatEvery"].forEach(s => $(s).addEventListener("input", () => { recDirty = true; }));
        $("#qcRepeatDays").addEventListener("click", e => { const b = e.target.closest("button[data-day]"); if (!b) return; b.classList.toggle("active"); recDirty = true; });
        const recBeallit = rec => {
            const r = rruleBol(rec);
            if (r.idegen){
                recIdegen = rec;
                repeatSel.insertAdjacentHTML("beforeend", `<option value="KEEP">Egyedi szabály (a Google Naptárban beállított)</option>`);
                repeatSel.value = "KEEP";
                $("#qcRepeatMegj").textContent = "Ez a sorozat a Google Naptárban beállított egyedi szabállyal ismétlődik – amíg nem választasz mást, változatlan marad.";
            } else if (r.freq){
                repeatSel.value = r.freq;
                $("#qcRepeatEvery").value = String(r.every || 1);
                $("#qcRepeatEnd").value = r.until || "";
                if (r.freq === "CUSTOM") $("#qcRepeatDays").querySelectorAll("button[data-day]").forEach(b => b.classList.toggle("active", r.days.includes(b.dataset.day)));
            }
            syncRepeat();
            if (r.freq){ const s = $("#qcAdvCim"); if (s && !/·/.test(s.textContent)) s.textContent += " · ismétlődik"; advNyit(true); }
        };
        syncRepeat();
        if (szerk && isRecurring(ev)){
            if (ev.recurrence && ev.recurrence.length) recBeallit(ev.recurrence);
            else getCalendarEvent(ev.recurringEventId).then(m => { if (overlay.isConnected && m && !recDirty) recBeallit(m.recurrence); }).catch(() => {});
        }

        // ---- mentés ----
        const uzi = t => { $("#qcUzi").textContent = t || ""; };
        const busy = b => overlay.querySelectorAll("button, input, select, textarea").forEach(x => { x.disabled = b; });
        const ertekek = () => {
            const d = qcDateEl.value || dateStr, isAllDay = allDayChk.checked;
            const st = $("#qcStartT").value || startStr, et = $("#qcEndT").value || endStr;
            const dE0 = zaroWrap.hidden ? d : (qcEndDateEl.value || d), dE = dE0 < d ? d : dE0;
            const sDt = isAllDay ? new Date(`${d}T00:00:00`) : new Date(`${d}T${st}:00`);
            const eDtRaw = new Date(`${dE}T${et}:00`);
            const eDt = eDtRaw > sDt ? eDtRaw : new Date(sDt.getTime() + 900000);
            return { d, dE, isAllDay, sDt, eDt };
        };
        const cimEpit = () => {
            const t = EVENT_TYPES[curType];
            let s = $("#qcTitle").value.trim() || "(névtelen)";
            if (t.suffix){ s += ` (${t.suffix})`; if (t.unit){ const u = $("#qcUnit").value; s += ` - ${(u === "" ? "0" : u)} EH`; } }
            return s;
        };
        const meghivott = () => $("#qcGuests").value || "";
        const utazas = () => !allDayChk.checked && travelChk.checked ? Math.max(0, parseInt($("#qcTravelMin").value, 10) || 0) : 0;
        const ujRec = () => repeatSel.value === "KEEP" ? recIdegen : buildRecurrence(overlay);

        async function mentUjEsemeny(){
            const v = ertekek(), type = EVENT_TYPES[curType];
            const summary = statusTitle(cimEpit(), status);
            const isClientSrc = fromClient;
            const note = noteEl.value.trim(), descParts = [];
            if (isClientSrc) descParts.push("Ügyfél: " + ($("#qcTitle").value.trim() || ""));
            if (note) descParts.push(note);
            const priv = {};
            if (isClientSrc){
                const srcRow = registry[o.srcIndex];
                priv.sfList = o.srcList; priv.sfRegId = (srcRow && srcRow.id != null) ? String(srcRow.id) : ""; priv.sfRegIdx = String(o.srcIndex);
            }
            const tm = utazas(); if (tm > 0) priv.sfTravelMin = String(tm);
            priv.sfTipus = type.label;
            await createCalendarEvent({ summary, description: descParts.length ? descParts.join("\n\n") : undefined, location: locInput.value.trim(), colorId: type.colorId,
                start: v.sDt, durationMin: Math.max(15, Math.round((v.eDt - v.sDt) / 60000)), addMeet: !v.isAllDay && !!($("#qcMeet") && $("#qcMeet").checked),
                recurrence: ujRec(), extendedProperties: Object.keys(priv).length ? { private: priv } : undefined, allDay: v.isAllDay,
                allDayEnd: v.isAllDay ? new Date(`${v.dE}T00:00:00`) : null, attendees: meghivott(), calId: calWrap.hidden ? undefined : calSel.value });
            if (isClientSrc && typeof window.sfMarkResult === "function")
                window.sfMarkResult(o.srcList, o.srcIndex, status === "yes" ? "ok" : status === "no" ? "no" : "pending");
            close(); initCalendar();
        }

        function szerkPatch(){
            const v = ertekek(), tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Budapest";
            const patch = { summary: statusTitle(cimEpit(), status), location: locInput.value.trim(), colorId: EVENT_TYPES[curType].colorId, description: noteEl.value.trim() };
            if (v.isAllDay){ patch.start = { date: v.d }; patch.end = { date: ymd(addDays(new Date(v.dE + "T00:00:00"), 1)) }; }
            else { patch.start = { dateTime: localIso(v.sDt), timeZone: tz }; patch.end = { dateTime: localIso(v.eDt), timeZone: tz }; }
            const mc = $("#qcMeet"); if (mc && mc.checked) patch.conferenceData = meetConferenceData();
            // a meghívottak listáját egészében küldjük, a korábbi válaszokat megtartva
            const prev = {}; ((ev && ev.attendees) || []).forEach(a => { if (a.email) prev[a.email.toLowerCase()] = a; });
            // a kivett meghívott lekerül; a saját (szervezői) bejegyzés és a tárgyak (terem) maradnak
            const sajat = ((ev && ev.attendees) || []).filter(a => a.self || a.resource);
            const ujak = parseAttendees(meghivott()).filter(email => !sajat.some(a => (a.email || "").toLowerCase() === email.toLowerCase()))
                .map(email => { const old = prev[email.toLowerCase()]; return old ? { email, responseStatus: old.responseStatus } : { email }; });
            patch.attendees = ujak.length ? sajat.concat(ujak) : [];
            const priv = { sfTipus: EVENT_TYPES[curType].label }, tm = utazas();
            if (tm > 0) priv.sfTravelMin = String(tm); else if (travel0 > 0) priv.sfTravelMin = "";
            if (Object.keys(priv).length) patch.extendedProperties = { private: priv };
            return patch;
        }
        async function mentSzerk(){
            const patch = szerkPatch();
            if (isRecurring(ev)){
                let scope;
                if (recDirty){
                    if (!confirm("Az ismétlődés módosítása a teljes sorozatra vonatkozik. Mehet?")) return;
                    scope = "all";
                } else { scope = await askRecurringScope(cleanCim, "módosítás"); if (!scope) return; }
                busy(true); uzi("Mentés…");
                if (scope === "all"){ const body = Object.assign({}, patch); if (recDirty) body.recurrence = ujRec() || []; await updateSeries(seriesIdOf(ev), body); }
                else await updateCalendarEvent(id, patch);
            } else {
                if (recDirty){ const r = ujRec(); if (r) patch.recurrence = r; }
                busy(true); uzi("Mentés…");
                await updateCalendarEvent(id, patch);
            }
            if (status !== status0 && typeof window.sfApplyResultFromEvent === "function")
                window.sfApplyResultFromEvent(ev, status === "yes" ? "ok" : status === "no" ? "no" : "pending");
            // áthelyezés másik naptárba (sorozatnál a teljes sorozat)
            if (!calWrap.hidden && calSel.dataset.eredeti && calSel.value !== calSel.dataset.eredeti){
                const sor = isRecurring(ev);
                if (!sor || confirm("Ismétlődő eseménynél a teljes sorozat kerül át a másik naptárba. Mehet?")){
                    uzi("Áthelyezés…");
                    try { await moveCalendarEvent(sor ? seriesIdOf(ev) : id, calSel.dataset.honnan, calSel.value === "primary" ? "primary" : calSel.value); }
                    catch(e){ alert("Az esemény elmentődött, de az áthelyezés nem sikerült: " + (e && e.message || e)); }
                }
            }
            close(); initCalendar();
        }

        async function mentUjFeladat(){
            const v = ertekek(), cim = $("#qcTitle").value.trim();
            if (!cim){ uzi("Írd be, mi a teendő."); $("#qcTitle").focus(); return; }
            busy(true); uzi("Mentés…");
            let listId = $("#qcLista").value;
            if (!listId){ await tasksForCalendar(); listId = fdAddListId || pgListId || (await ensurePGList(true)); }
            fdAddListId = listId;
            const uj = await fdLetrehoz(listId, status === "no" ? "❌ " + cim : cim, v.d, v.isAllDay ? "" : $("#qcStartT").value);
            if (uj && uj.id){
                const t = Object.assign({ listId }, uj);
                const f = {}; const note = noteEl.value.trim(), rep = $("#qcFdRep").value, prio = $("#qcPrio").value;
                if (note) f.note = note; if (rep) f.rep = rep; if (prio) f.prio = prio;
                try { if (Object.keys(f).length) await taskSaveFields(t, f); } catch(e){ if (!e.metaOnly) throw e; }
                if (status === "yes") await taskSetDone(t, true);
                const ufNev = ($("#qcUgyfel") || {}).value || "", ufR = ufKeres(ufNev);
                if (ufR) { try { await ufKot(uj.id, ufR); } catch(e){ console.warn("Az ügyfél-kötés nem mentődött:", e); } }
            }
            await loadAllTasks(true); await loadTaskMeta();
            refreshPGViews(); close(); initCalendar();
        }

        $("#qcSave").addEventListener("click", async () => {
            try {
                if (fajta === "task" && !szerk) await mentUjFeladat();
                else if (szerk) await mentSzerk();
                else { busy(true); uzi("Mentés…"); await mentUjEsemeny(); }
            } catch (err){ busy(false); uzi(""); alert("Nem sikerült menteni: " + (err.message || err)); }
        });
        if (szerk) $("#qcDelete").addEventListener("click", async () => {
            let scope = "single";
            if (isRecurring(ev)){ scope = await askRecurringScope(cleanCim, "törlés"); if (!scope) return; }
            else if (!confirm("Törlöd ezt az eseményt a naptárból?\n\n" + (cleanCim || ""))) return;
            busy(true);
            try { await deleteCalendarEvent(scope === "all" ? seriesIdOf(ev) : id); close(); initCalendar(); }
            catch (err){ alert("Nem sikerült törölni: " + (err.message || err)); busy(false); }
        });
        overlay.addEventListener("keydown", e => { if (e.key === "Escape") close(); });

        syncTipus(); syncFajta(); syncAllDay(); syncTobbNap(); syncMaps(locInput.value.trim());
        if (noteEl.value) setTimeout(noteNo, 0);
        if (szerk && (travel0 || (ev.recurrence && ev.recurrence.length))) advNyit(true);
        setTimeout(() => { const t = $("#qcTitle"); if (t && !t.value) t.focus(); }, 0);
    }

    // Egy esemény megnyitása szerkesztésre – bármelyik nézetből ugyanide jut a felhasználó.
    function openEditEventModal(id){
        if (kulsoCsakOlvas(id)) return;
        const ev = eventsById[id]; if (!ev) return;
        evbAblak({ mod: "szerk", id, ev });
    }
    // Esemény másolása: az Új esemény ablak az eredeti adataival (cím, típus, idő, helyszín, jegyzet, szín) – mentés előtt átírható
    function masolEventModal(id){
        const src = eventsById[id]; if (!src) return;
        const egesz = !src.start.dateTime;
        const kezd = new Date(src.start.dateTime || (src.start.date + "T00:00:00")), veg = new Date(src.end.dateTime || (src.end.date + "T00:00:00"));
        const ev = { summary: src.summary || "", location: src.location || "", description: src.description || "", colorId: src.colorId,
            start: src.start, end: src.end, extendedProperties: src.extendedProperties && src.extendedProperties.private ? { private: { ...src.extendedProperties.private, sfRegId: undefined } } : undefined };
        evbAblak({ mod: "uj", fajta: "event", masol: true, ev, start: kezd, durationMin: Math.max(15, Math.round((veg - kezd) / 60000)), allDay: egesz });
    }
    // azonnali másolat ugyanarra az idősávra (ugyanabba a naptárba), a megvalósulás-jel nélkül – utána húzható / szerkeszthető
    async function masolAzonnal(id){
        const src = eventsById[id]; if (!src) return;
        const egesz = !src.start.dateTime;
        const kezd = new Date(src.start.dateTime || (src.start.date + "T00:00:00")), veg = new Date(src.end.dateTime || (src.end.date + "T00:00:00"));
        const priv = src.extendedProperties && src.extendedProperties.private ? Object.fromEntries(Object.entries(src.extendedProperties.private).filter(([k]) => k === "sfTravelMin")) : null;
        try {
            const uj = await createCalendarEvent({ summary: parseValidation(src.summary || "").clean, description: src.description || "", location: src.location || "", colorId: src.colorId,
                start: kezd, durationMin: Math.max(5, Math.round((veg - kezd) / 60000)), allDay: egesz, allDayEnd: egesz ? addDays(veg, -1) : undefined,
                ...(priv && Object.keys(priv).length ? { extendedProperties: { private: priv } } : {}), ...(src._kulso ? { calId: src._kulso } : {}) });
            initCalendar();
            if (typeof stRToast === "function") stRToast("Másolat kész", parseValidation(src.summary || "").clean, uj && uj.id && !src._kulso ? async () => { await deleteCalendarEvent(uj.id); initCalendar(); } : null);
        } catch (err) { alert("Nem sikerült másolni: " + (err.message || err)); }
    }
    // jobb kattintás egy eseményen: kis menü (Másolat készítése · Megnyitás)
    document.addEventListener("contextmenu", e => {
        const host = e.target.closest && e.target.closest("[data-event-id]"); if (!host || !host.dataset.eventId || !eventsById[host.dataset.eventId]) return;
        e.preventDefault(); document.getElementById("evKmenu")?.remove();
        const id = host.dataset.eventId, m = document.createElement("div"); m.id = "evKmenu"; m.className = "ev-kmenu"; m.setAttribute("role", "menu");
        m.innerHTML = `<button type="button" role="menuitem" data-evkm="masol"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>Másolat készítése</button>
            <button type="button" role="menuitem" data-evkm="nyit"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>Megnyitás</button>`;
        document.body.appendChild(m);
        const w = m.offsetWidth, h = m.offsetHeight; m.style.left = Math.min(e.clientX, innerWidth - w - 8) + "px"; m.style.top = Math.min(e.clientY, innerHeight - h - 8) + "px";
        m.addEventListener("click", ev2 => { const b = ev2.target.closest("[data-evkm]"); if (!b) return; m.remove(); if (b.dataset.evkm === "masol") masolAzonnal(id); else openEditEventModal(id); });
    });
    ["click", "scroll", "resize", "keydown"].forEach(t => window.addEventListener(t, e => { const m = document.getElementById("evKmenu"); if (m && !(t === "click" && m.contains(e.target))) m.remove(); }, true));
    // Új esemény (üres időpontra kattintva, „+ Esemény”, vagy ügyfél-sort a naptárba húzva).
    function openEventModal(start, opts){
        opts = opts || {};
        evbAblak({ mod: "uj", fajta: "event", start, title: opts.title, srcList: opts.srcList, srcIndex: opts.srcIndex,
            durationMin: opts.durationMin, allDay: opts.allDay });
    }
    // Új feladat (Google Tasks) ugyanebben az ablakban – a Feladatok oldal „+” gombja is ezt nyitja.
    window.sfUjFeladatAblak = function(opt){
        opt = opt || {};
        const s = defaultNewEventStart();
        if (opt.datum){ const [y, m, d] = opt.datum.split("-").map(Number); s.setFullYear(y, m - 1, d); }
        // feladat alapból csak dátummal (Egész nap); időpont az „Egész nap” kikapcsolásával adható
        evbAblak({ mod: "uj", fajta: "task", start: s, durationMin: 30, listId: opt.listId, allDay: opt.egeszNap !== false, ugyfelId: opt.ugyfelId });
    };

    // Ha egy újabb renderelés indul (pl. megjött a config, ablak-átméretezés),
    // a korábbi, még függőben lévő lekérés eredményét el kell dobni – különben
    // ugyanazok az események kétszer kerülnek ki a vászonra.
    // A közös naptárakat az admin veszi fel (Admin → Naptár), és mindenki
    // ugyanazt a listát kapja az app-configból.
    const sharedCalendars = () => ((currentConfig && currentConfig.sharedCalendars) || [])
        .filter(c => c && c.id).map(c => ({ id: String(c.id), name: String(c.name || c.id) }));
    function renderCalPicker(){
        const sel = document.getElementById("calPicker"); if (!sel) return;
        const list = sharedCalendars();
        const own = window.sfCurrentUser && window.sfCurrentUser.uid;
        const viewingOther = window.sfViewedUid && window.sfViewedUid !== own;
        // Másik munkatárs nézetében nincs mit választani – az ő naptárát nézzük.
        if (!list.length || viewingOther){ sel.hidden = true; return; }
        // Ha a mentett választás már nincs a listán, visszaesünk a sajátra.
        if (calOwnId && !list.some(c => c.id === calOwnId)) calOwnId = "";
        sel.innerHTML = `<option value="">Saját naptár</option>`
            + list.map(c => `<option value="${escM(c.id)}"${c.id === calOwnId ? " selected" : ""}>${escM(c.name)}</option>`).join("");
        sel.value = calOwnId;
        sel.hidden = false;
        if (!sel.dataset.wired){
            sel.dataset.wired = "1";
            sel.addEventListener("change", () => {
                calOwnId = sel.value || "";
                try { localStorage.setItem("sf_cal_id", calOwnId); } catch(e){}
                calFelhoMent();
                initCalendar();
            });
        }
    }
    // ===== Több naptár egyszerre (átfedés) =====
    // A fiók összes Google-naptára (saját, megosztott, feliratkozott) a
    // "Naptárak" gombbal ki-be kapcsolható; a bekapcsoltak eseményei a saját
    // színükkel kerülnek a rácsra. A lista lekérése külön jogot kér
    // (calendarlist.readonly) – amíg nincs megadva, az ablak ezt kéri.
    let calLista = null;           // [{id,nev,szin,primary,iras,alap}]
    let calListaHiba = "";         // "jog" = nincs engedély · egyéb hibaüzenet
    let calLathato = {};
    try { calLathato = JSON.parse(localStorage.getItem("sf_cal_lathato") || "{}") || {}; } catch(e){ calLathato = {}; }
    // A bekapcsolt naptárak (és az aktív naptár) a fiókhoz is mentődnek (privat/{uid}_naptar),
    // így új böngészőben, inkognitóban vagy adattörlés után is megmaradnak.
    const calFelhoMent = () => {
        try { if (typeof prvBetolt !== "function" || !window.sfCurrentUser) return;
            prvBetolt("naptar").then(d => { d.lathato = Object.assign({}, calLathato); d.csop = Object.assign({}, calCsop); d.nezet = calNezet; d.aktiv = calOwnId || ""; if (calLista && calLista.length) d.lista = calLista; prvMent("naptar"); }).catch(() => {});
        } catch(e){}
    };
    const calLathatoMent = () => { try { localStorage.setItem("sf_cal_lathato", JSON.stringify(calLathato)); localStorage.setItem("sf_cal_csop", JSON.stringify(calCsop)); } catch(e){} calFelhoMent(); };
    // Két oldal: Saját és Csapat. Minden naptár az egyikhez tartozik (a Naptárak ablakban húzással áttehető);
    // a naptárnézet a kiválasztott oldal bekapcsolt naptárait mutatja.
    let calCsop = {}; try { calCsop = JSON.parse(localStorage.getItem("sf_cal_csop") || "{}") || {}; } catch(e){ calCsop = {}; }
    // „mind”: a saját és a csapat naptárai egyszerre
    let calNezet = (() => { try { const v = localStorage.getItem("sf_cal_nezet"); return v === "csapat" || v === "mind" ? v : "sajat"; } catch(e){ return "sajat"; } })();
    const calNezetBe = c => calNezet === "mind" || calCsopOf(c) === calNezet;
    const calFoE = c => calOwnId ? c.id === calOwnId : c.primary;
    const calCsopOf = c => calCsop[c.id] || (calFoE(c) || c.iras ? "sajat" : "csapat");
    let calFelhoKesz = false;
    async function calFelhoBetolt(){
        if (calFelhoKesz || typeof prvBetolt !== "function" || !window.sfCurrentUser) return;
        calFelhoKesz = true;
        try {
            const d = await prvBetolt("naptar");
            let valt = false;
            if (d && d.lathato && typeof d.lathato === "object"){
                for (const [k, v] of Object.entries(d.lathato)) if (!(k in calLathato)){ calLathato[k] = !!v; valt = true; }
                if (valt) try { localStorage.setItem("sf_cal_lathato", JSON.stringify(calLathato)); } catch(e){}
            }
            if (d && d.csop && typeof d.csop === "object"){ for (const [k, v] of Object.entries(d.csop)) if (!(k in calCsop)){ calCsop[k] = v === "csapat" ? "csapat" : "sajat"; valt = true; } try { localStorage.setItem("sf_cal_csop", JSON.stringify(calCsop)); } catch(e){} }
            if (d && d.aktiv && !calOwnId){ calOwnId = d.aktiv; try { localStorage.setItem("sf_cal_id", calOwnId); } catch(e){} valt = true; }
            if (d && Array.isArray(d.lista) && d.lista.length && !calListaMentett()){ calLista = d.lista; try { localStorage.setItem(calListaKulcs(), JSON.stringify(calLista)); } catch(e){} valt = true; }
            if (valt) initCalendar();
            else if (Object.keys(calLathato).length) calFelhoMent();   // ezen az eszközön van beállítás, a fiókban még nincs: feltöltjük
        } catch(e){ calFelhoKesz = false; }
    }
    // A naptárlista eszközönként és felhasználónként elmentve: induláskor ebből dolgozunk,
    // így a bekapcsolt naptárak akkor is rögtön látszanak, ha a lista lekérése (lejárt
    // token, lassú hálózat) csak később sikerül.
    const calListaKulcs = () => "sf_cal_lista_cache_" + ((window.sfCurrentUser && window.sfCurrentUser.uid) || "");
    let calListaFriss = false, calListaNemaProba = false;
    function calListaMentett(){
        if (calLista) return calLista;
        try { const l = JSON.parse(localStorage.getItem(calListaKulcs()) || "null"); if (Array.isArray(l) && l.length) calLista = l; } catch(e){}
        return calLista;
    }
    async function calListaBetolt(token, force){
        if (calLista && calListaFriss && !force) return calLista;
        if (!token) return calListaMentett();
        try {
            const kerj = tok => fetch("https://www.googleapis.com/calendar/v3/users/me/calendarList?maxResults=250",
                { headers: { Authorization: "Bearer " + tok } });
            let res = await kerj(token);
            // lejárt token (pl. újra be kellett jelentkezni): csendben új tokent kérünk, és még egyszer próbáljuk
            if (res.status === 401){ const friss = await silentOnce(true); if (friss) res = await kerj(friss); }
            if (res.status === 401){ calListaMentett(); return calLista; }   // átmeneti – a következő rajzolásnál újra próbáljuk
            // 403: a token nem hordozza a naptárlista-jogot (pl. a belépés tokenje). Ha a
            // jogot korábban már megadta, egy néma új token megkapja – egyszer megpróbáljuk.
            if (res.status === 403 && !calListaNemaProba){
                calListaNemaProba = true;
                const friss = await silentOnce(true);
                if (friss && friss !== token) res = await kerj(friss);
            }
            if (res.status === 403){ calListaHiba = "jog"; return calListaMentett(); }
            if (!res.ok){ calListaHiba = "A naptárlista nem tölthető be (" + res.status + ")."; return calLista; }
            const data = await res.json();
            calListaHiba = "";
            calLista = (data.items || []).filter(c => !c.deleted).map(c => ({
                id: c.id, nev: c.summaryOverride || c.summary || c.id, szin: c.backgroundColor || "#94a3b8",
                primary: !!c.primary, iras: c.accessRole === "owner" || c.accessRole === "writer",
                alap: !!c.selected || !!c.primary
            })).sort((a, b) => (b.primary - a.primary) || a.nev.localeCompare(b.nev, "hu"));
            calListaFriss = true;
            try { localStorage.setItem(calListaKulcs(), JSON.stringify(calLista)); } catch(e){}
            calFelhoBetolt();
        } catch(e){ calListaHiba = "A naptárlista nem tölthető be."; }
        return calLista;
    }
    window.sfCalLista = async () => calListaBetolt(getCalendarToken() || await silentOnce());
    window.sfCalListaEngedely = async () => {
        const tok = await connectCalendarList();
        return calListaBetolt(tok || getCalendarToken(), true);
    };
    // Edzésnapló → Google Naptár. A tételek egész napos eseményként kerülnek a
    // választott naptárba; a saját eseményeinket a privát "sfEdzes" jelölő és az
    // edzés kulcsa (nap|azonosító) azonosítja, így az időablakon belül a hiányzót
    // létrehozzuk, a változottat frissítjük, a megszűntet töröljük – a naptár
    // más eseményeihez nem nyúlunk.
    // A Sport (edzés-) naptár hívásai: a tokent egyszer kérjük, lejáratkor (401) csendben megújítjuk.
    async function edzNaptarHivo(calId){
        let token = getCalendarToken() || await silentOnce();
        if (!token){ const e = new Error("Nincs Google Naptár kapcsolat."); e.kod = "token"; throw e; }
        const alap = "https://www.googleapis.com/calendar/v3/calendars/" + encodeURIComponent(calId) + "/events";
        const hiv = async (url, opt = {}) => {
            const mk = tok => fetch(url, Object.assign({}, opt, { headers: Object.assign({ Authorization: "Bearer " + tok }, opt.body ? { "Content-Type": "application/json" } : {}) }));
            let res = await mk(token);
            if (res.status === 401){
                try { sessionStorage.removeItem("sf_gcal_token"); localStorage.removeItem("sf_gcal_tok"); } catch(_){}
                const friss = await silentOnce(true);
                if (friss){ token = friss; res = await mk(token); }
            }
            if (!res.ok && !(opt.method === "DELETE" && (res.status === 404 || res.status === 410))) throw await apiError(res, "Sport naptár");
            return res.status === 204 || opt.method === "DELETE" ? null : res.json();
        };
        return { alap, hiv };
    }
    // A naptár → app irányhoz: a Sport naptár MINDEN eseménye az ablakban (a kézzel
    // felvettek is). { gid, kulcs (a mi jelölőnk, ha a miénk), datum, ido, perc, cim, egesz, frissitve (ms) }
    window.sfEdzesNaptarOlvas = async (calId, tol, ig) => {
        const { alap, hiv } = await edzNaptarHivo(calId);
        const p2 = n => String(n).padStart(2, "0");
        const ki = [];
        let pt = "";
        do {
            const d = await hiv(alap + "?singleEvents=true&maxResults=2500"
                + "&timeMin=" + encodeURIComponent(new Date(tol + "T00:00:00").toISOString())
                + "&timeMax=" + encodeURIComponent(new Date(ig + "T00:00:00").toISOString()) + (pt ? "&pageToken=" + encodeURIComponent(pt) : ""));
            for (const ev of d.items || []){
                if (ev.status === "cancelled" || !ev.start) continue;
                const pr = (ev.extendedProperties || {}).private || {};
                const base = { gid: ev.id, kulcs: pr.sfEdzes ? (pr.sfKulcs || "") : "", cim: ev.summary || "", frissitve: Date.parse(ev.updated || "") || 0 };
                if (ev.start.date) ki.push({ ...base, datum: ev.start.date, ido: "", perc: 0, egesz: true });
                else {
                    const a = new Date(ev.start.dateTime), b = new Date(ev.end.dateTime);
                    ki.push({ ...base, datum: `${a.getFullYear()}-${p2(a.getMonth() + 1)}-${p2(a.getDate())}`, ido: `${p2(a.getHours())}:${p2(a.getMinutes())}`,
                        perc: Math.max(1, Math.round((b - a) / 60000)), egesz: false });
                }
            }
            pt = d.nextPageToken || "";
        } while (pt);
        return ki;
    };
    // Egy kézzel felvett eseményt a sajátunkká jelölünk (innentől a szinkron követi).
    window.sfEdzesNaptarJelol = async (calId, gid, kulcs) => {
        const { alap, hiv } = await edzNaptarHivo(calId);
        await hiv(alap + "/" + encodeURIComponent(gid), { method: "PATCH", body: JSON.stringify({ extendedProperties: { private: { sfEdzes: "1", sfKulcs: kulcs } } }) });
    };
    window.sfEdzesNaptarSzinkron = async (calId, tetelek, tol, ig) => {
        const { alap, hiv } = await edzNaptarHivo(calId);
        // A párosítás az edzés AZONOSÍTÓJA szerint megy (a kulcs "nap|azonosító"): ha az
        // edzés másik napra került, a meglévő eseményt mozgatjuk, nem törlünk és hozunk létre újat.
        const kId = k => String(k || "").split("|").pop();
        const meglevo = {};
        let pt = "";
        do {
            const d = await hiv(alap + "?privateExtendedProperty=" + encodeURIComponent("sfEdzes=1") + "&singleEvents=true&maxResults=2500"
                + "&timeMin=" + encodeURIComponent(new Date(tol + "T00:00:00").toISOString())
                + "&timeMax=" + encodeURIComponent(new Date(ig + "T00:00:00").toISOString()) + (pt ? "&pageToken=" + encodeURIComponent(pt) : ""));
            (d.items || []).forEach(ev => {
                const k = kId(((ev.extendedProperties || {}).private || {}).sfKulcs);
                if (k && !meglevo[k]) meglevo[k] = ev; else if (ev.status !== "cancelled") (meglevo["_dupla_" + ev.id] = ev);
            });
            pt = d.nextPageToken || "";
        } while (pt);
        const er = { uj: 0, mod: 0, tor: 0 };
        const feladat = [];
        // Időpontos esemény a magyar időzónában; a végét a perc adja. A "helyi" idő-szöveget
        // a böngésző naptárával számoljuk, az időzónát a Google kapja meg mellé.
        const p2 = n => String(n).padStart(2, "0");
        const helyi = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}:00`;
        for (const t of tetelek){
            const kezd = new Date(t.datum + "T" + (t.ido || "18:00") + ":00"), vege = new Date(kezd.getTime() + (t.perc || 60) * 60000);
            const idoJel = (t.ido || "") + "|" + (t.perc || 60);
            const body = { summary: t.cim, description: t.leiras,
                start: { dateTime: helyi(kezd), timeZone: "Europe/Budapest" }, end: { dateTime: helyi(vege), timeZone: "Europe/Budapest" },
                transparency: "opaque", extendedProperties: { private: { sfEdzes: "1", sfKulcs: t.kulcs, sfIdo: idoJel } } };
            const m = meglevo[kId(t.kulcs)]; delete meglevo[kId(t.kulcs)];
            if (!m) feladat.push(() => hiv(alap, { method: "POST", body: JSON.stringify(body) }).then(() => er.uj++));
            // a régi (egész napos) eseményt is lecseréli – a teljes cserét a PUT végzi (a PATCH a start.date-et megtartaná)
            else if (m.summary !== body.summary || (m.description || "") !== body.description || (m.start || {}).date
                     || ((m.extendedProperties || {}).private || {}).sfIdo !== idoJel
                     || ((m.extendedProperties || {}).private || {}).sfKulcs !== t.kulcs
                     || ((m.start || {}).dateTime && new Date(m.start.dateTime).getTime() !== kezd.getTime()))
                feladat.push(() => hiv(alap + "/" + encodeURIComponent(m.id), { method: "PUT", body: JSON.stringify(body) }).then(() => er.mod++));
        }
        for (const ev of Object.values(meglevo))
            feladat.push(() => hiv(alap + "/" + encodeURIComponent(ev.id), { method: "DELETE" }).then(() => er.tor++));
        // Kis párhuzamossággal, hogy a Google kvótáját ne terheljük túl.
        let i = 0;
        await Promise.all(Array.from({ length: 4 }, async () => { while (i < feladat.length) await feladat[i++](); }));
        return er;
    };
    const calBe = c => (c.id in calLathato) ? !!calLathato[c.id] : c.alap;
    // Az automatikus edzéstervhez: a foglalt idősávok a [tol, ig) napokon, a saját
    // látható naptárakból. Az átlátszó ("szabad"), a lemondott és az elutasított
    // eseményt, valamint a Sikerfüzet saját edzés-eseményeit nem számoljuk foglaltnak.
    // Eredmény: [{ d: 'YYYY-MM-DD', tol: perc, ig: perc, egesz: bool, cim }]
    // Az Erfolgsjournal-bővítménynek: a saját naptár ügyfél-időpontjai (E / TA / SZ kód a címben) a [tol, ig) időszakban.
    // Eredmény: [{ id, tip: 'Elemzés' | 'Tanácsadás' | 'Szerviz', cim, d: 'YYYY-MM-DD', k: 'HH:MM', v: 'HH:MM', hol }]
    // Az Erfolgsjournal-bővítménynek: a saját naptár MINDEN OVB-s eseménye a [tol, ig) időszakban, az Erfolgsjournal
    // típusneveivel. Ügyfél-időpontnál a cím „Típus Név”, a többinél az eredeti cím (kód, EH és ✅/❌ nélkül).
    // Eredmény: [{ id, tip, cim, d: 'YYYY-MM-DD', k: 'HH:MM', v: 'HH:MM', hol }]
    const EJ_TIPUS = { "Elemzés": "Elemzés", "Tanácsadás": "Tanácsadás", "Szerviz": "Szerviz", "Telefonparty": "Telefonparti",
        "PG": "PG", "Training": "Tréning", "Oktatás": "Tréning", "Felvételi 1": "Interjú", "Felvételi 2": "Interjú",
        "Munkatársnyerő": "MAG-nap", "Rendezvény": "Egyéb", "Vezetőségi": "Egyéb" };
    const EJ_UGYFEL = ["Elemzés", "Tanácsadás", "Szerviz"];
    // A párosítás a Beállítások → Kapcsolatok alatt felülírható (felhasználónként: ezen az eszközön és a fiókban is); "" = ne kerüljön át
    window.EJ_TIPUS_ALAP = EJ_TIPUS;
    window.sfEjTipusTabla = () => { let f = {}; try { f = JSON.parse(localStorage.getItem("sf_ej_tipus") || "{}") || {}; } catch(_){} return Object.assign({}, EJ_TIPUS, f); };
    window.sfEjOvbTipusok = () => EVENT_TYPES.filter(t => t.ovb).map(t => t.label);
    window.sfOvbIdopontok = async (tol, ig) => {
        let token = getCalendarToken() || await silentOnce();
        if (!token) return null;
        let items;
        try { items = await fetchEvents(token, tol, ig, "primary"); }
        catch(e){ if (e.status !== 401) return null; const friss = await silentOnce(true); if (!friss) return null; token = friss; items = await fetchEvents(friss, tol, ig, "primary"); }
        // a Saját oldal többi bekapcsolt naptára is (Sport, Munka, Események…) – ezek „Egyéb”-ként mennek, ha a címükből nem derül ki a típus
        try { if (!calLista) calListaMentett();
            const masok = (calLista || []).filter(c => !calFoE(c) && calBe(c) && calCsopOf(c) === "sajat");
            const tobbi = await Promise.all(masok.map(c => fetchEvents(token, tol, ig, c.id).then(l => l.map(ev => ({ ...ev, __nt: c.nev, ...(ev.colorId ? {} : { _szin: c.szin }) }))).catch(() => [])));
            const van = new Set(items.map(x => x.id)); for (const l of tobbi) for (const ev of l) if (!van.has(ev.id)){ van.add(ev.id); items.push(ev); }
        } catch(_){}
        const p2 = n => String(n).padStart(2, "0"), tipusa = t => EVENT_TYPES.find(x => x.label === t);
        return items.filter(ev => ev.status !== "cancelled" && ev.start && ev.start.dateTime).map(ev => {
            const { clean, status } = parseValidation(ev.summary || "");
            const sp = splitEventTitle(clean), low = clean.toLowerCase();
            // a cím kódja / kulcsszava; plusz néhány gyakori írásmód, amit a naptár-színezés nem ismer
            let t = sp.type || (/mt\s*nyerő|mag-?nap/.test(low) ? tipusa("Munkatársnyerő") : /pg\b/.test(low) ? tipusa("PG") : null);
            // minden időpont átkerül: amit nem ismerünk fel (vagy nem OVB-s), „Egyéb” lesz; ami a párosításban „ne kerüljön át”, kimarad
            const TAB = window.sfEjTipusTabla();
            if (t && t.ovb && TAB[t.label] === "") return null;
            const tip = (t && t.ovb && TAB[t.label]) || "Egyéb", alap = String(sp.base || clean).replace(/\s+/g, " ").trim();
            const cim = t && EJ_UGYFEL.includes(t.label) ? (tip + " " + alap).trim()
                : t && t.ovb && t.suffix ? (t.label + " " + alap).trim() : alap || (t && t.label) || "Időpont";
            const jegyzet = String(ev.description || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\n{3,}/g, "\n\n").trim().slice(0, 600);
            const k = new Date(ev.start.dateTime), v = new Date(ev.end && ev.end.dateTime || ev.start.dateTime);
            return { id: ev.id, tip, cim, d: `${k.getFullYear()}-${p2(k.getMonth() + 1)}-${p2(k.getDate())}`,
                k: `${p2(k.getHours())}:${p2(k.getMinutes())}`, v: `${p2(v.getHours())}:${p2(v.getMinutes())}`, hol: ev.location || "", ...(jegyzet ? { jegyzet } : {}), szin: (() => { try {
                    // saját naptár színe, kifejezett Google-szín vagy a felismert típus színe; ami egyik sem (Egyéb), az az Egyéb típus színe (nem az alapértelmezett kék)
                    // OVB-s típus: a típus színe. Egyéb időpontnál a fajtája szerint: Munka → szürke, Sport → ibolyaszín, a többi (esemény) → citromsárga
                    const SZ = l => GCAL_HEX[(EVENT_TYPES.find(x => x.label === l) || {}).colorId] || "";
                    if (t && t.ovb) return GCAL_HEX[t.colorId] || "";
                    const tn = String(ev.__nt || "").toLowerCase();
                    const fajta = (t && (t.label === "Munka" || t.label === "Sport")) ? t.label
                        : ev.colorId === "8" ? "Munka" : ev.colorId === "3" ? "Sport"
                        : /sport|edzés|futás|gym|fitness/.test(tn) ? "Sport" : /munka|work|kft|otp|iroda|office/.test(tn) ? "Munka" : "Egyéb";
                    return SZ(fajta) || SZ("Egyéb");
                } catch(_){ return ""; } })(),
                all: status || "" };   // "yes" = megtörtént, "no" = elmaradt, "" = még nincs
        }).filter(Boolean);
    };
    window.sfUgyfelIdopontok = window.sfOvbIdopontok;   // régi név (korábbi hívók)
    window.sfCalFoglalt = async (tol, ig, kiveve) => {
        let token = getCalendarToken() || await silentOnce();
        if (!token){ const e = new Error("Nincs Google Naptár kapcsolat."); e.kod = "token"; throw e; }
        const l = calLista || [];
        const sajat = l.find(c => c.primary);
        const ids = [...new Set([sajat ? sajat.id : "primary", ...l.filter(c => calBe(c)).map(c => c.id)])].filter(id => id && id !== kiveve);
        const kezd = new Date(tol + "T00:00:00"), vege = new Date(ig + "T00:00:00");
        const p2 = n => String(n).padStart(2, "0");
        const nap = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
        const ki = [];
        for (const id of ids){
            let items;
            try { items = await fetchEvents(token, kezd, vege, id); }
            catch(e){
                if (e.status !== 401) continue;
                const friss = await silentOnce(true); if (!friss) throw e;
                token = friss; items = await fetchEvents(token, kezd, vege, id);
            }
            for (const ev of items){
                if (ev.status === "cancelled" || ev.transparency === "transparent") continue;
                if (((ev.extendedProperties || {}).private || {}).sfEdzes) continue;
                if ((ev.attendees || []).some(a => a.self && a.responseStatus === "declined")) continue;
                if (ev.start && ev.start.date){
                    for (let d = new Date(ev.start.date + "T00:00:00"); d < new Date(ev.end.date + "T00:00:00"); d.setDate(d.getDate() + 1))
                        ki.push({ d: nap(d), tol: 0, ig: 1440, egesz: true, cim: ev.summary || "" });
                    continue;
                }
                const a = new Date(ev.start.dateTime), b = new Date(ev.end.dateTime);
                // több napon átnyúló esemény: naponként vágjuk
                for (let d = new Date(a.getFullYear(), a.getMonth(), a.getDate()); d < b; d.setDate(d.getDate() + 1)){
                    const ej = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
                    const t = Math.max(0, (Math.max(a, d) - d) / 60000), v = Math.min(1440, (Math.min(b, ej) - d) / 60000);
                    if (v > t) ki.push({ d: nap(d), tol: Math.round(t), ig: Math.round(v), egesz: false, cim: ev.summary || "" });
                }
            }
        }
        return ki;
    };
    // A mai nap eseményei (saját + bekapcsolt naptárak) a kezdőlap „Mai nap” kártyájához.
    window.sfNaptarOsszekot = async () => {
        try { const t = await reconnectCalendar(true); if (t) initCalendar(); return !!t; }
        catch(e){ alert("Nem sikerült összekötni a naptárat: " + (e.message || e)); return false; }
    };
    window.sfMaiEsemenyek = async () => {
        const kezd = new Date(); kezd.setHours(0, 0, 0, 0);
        const vege = new Date(kezd); vege.setDate(vege.getDate() + 1);
        return window.sfEsemenyekKozott(kezd, vege);
    };
    // Ugyanez tetszőleges időszakra (a Havi terv Aktuális hét nézetéhez és a heti
    // Van-számításhoz). A nyers cím (cim) mellett a típus (tip: E/TA/SZ…), a
    // jelölés (all: yes/no) és a létrehozás ideje (letrehozva) is visszajön.
    // csakSajat: csak a saját naptárak (fő + a „Saját” csoport bekapcsoltjai) – a munkatársak megosztott naptárai nélkül
    // Időfelhasználás-statisztikához: az esemény fajtája – ovb | munka (főállás) | sport | egyeb.
    // A típus (cím-toldalék / kulcsszó) dönt; ha nincs, a szín (zöld/narancs/kék = OVB, szürke = munka, lila = sport),
    // végül a naptár neve (pl. „Munka”, „Főállás”, „Sport”).
    function calIdoKat(type, colorId, naptarNev){
        if (type) return type.ovb ? "ovb" : type.label === "Munka" ? "munka" : type.label === "Sport" ? "sport" : "egyeb";
        const c = String(colorId || "");
        if (["2", "6", "7"].includes(c)) return "ovb";
        if (c === "8") return "munka";
        if (c === "3") return "sport";
        const n = String(naptarNev || "").toLowerCase();
        if (/munka|főállás|foallas|\bwork\b|iroda/.test(n)) return "munka";
        if (/sport|edzés|edzes|futás/.test(n)) return "sport";
        if (/\bovb\b/.test(n)) return "ovb";
        return "egyeb";
    }
    window.sfEsemenyekKozott = async (kezd, vege, csakSajat) => {
        let token = getCalendarToken() || await silentOnce();
        if (!token) return null;
        if (csakSajat && !calLista) try { calListaMentett(); } catch(_){}
        const l = calLista || [];
        const sajat = l.find(c => c.primary);
        // saját: a fő naptár + a magad létrehozta (…@group.calendar.google.com) naptárak; más ember (e-mail című) naptára nem
        const sajatE = c => calFoE(c) || (calCsopOf(c) === "sajat" && /@group\.calendar\.google\.com$/.test(c.id));
        const ids = [...new Set([sajat ? sajat.id : "primary", ...l.filter(c => calBe(c) && (!csakSajat || sajatE(c))).map(c => c.id)])].filter(Boolean);
        const nevOf = id => { const c = l.find(x => x.id === id); return c ? (c.nev || c.summary || "") : (id === "primary" ? "Saját" : ""); };
        const ki = [], latott = new Set();
        for (const id of ids){
            let items;
            try { items = await fetchEvents(token, kezd, vege, id); }
            catch(e){
                if (e.status !== 401) continue;
                const friss = await silentOnce(true); if (!friss) return null;
                token = friss; items = await fetchEvents(token, kezd, vege, id);
            }
            for (const ev of items){
                if (ev.status === "cancelled" || latott.has(ev.id)) continue;
                if ((ev.attendees || []).some(a => a.self && a.responseStatus === "declined")) continue;
                latott.add(ev.id);
                const egesz = !!(ev.start && ev.start.date);
                const { clean, status } = parseValidation(ev.summary || "");
                const tp = splitEventTitle(clean);
                ki.push({ cim: ev.summary || "(nincs cím)", hely: ev.location || "", link: ev.htmlLink || "", egesz,
                    tol: egesz ? null : new Date(ev.start.dateTime), ig: egesz ? null : new Date(ev.end.dateTime),
                    nap: egesz ? new Date(ev.start.date + "T00:00:00") : new Date(ev.start.dateTime),
                    tip: tp.type ? (tp.type.suffix || tp.type.label) : "", eh: parseFloat(tp.units) || 0, all: status,
                    letrehozva: ev.created ? new Date(ev.created) : null, naptar: nevOf(id), kat: calIdoKat(tp.type, ev.colorId, nevOf(id)) });
            }
        }
        return ki.sort((a, b) => (a.egesz ? 0 : a.tol) - (b.egesz ? 0 : b.tol));
    };
    // Az aktív naptár mellett bekapcsolt további naptárak.
    function calAtfedok(){
        if (!calLista) return [];
        const aktiv = calOwnId || "";
        return calLista.filter(c => calBe(c) && !(aktiv ? c.id === aktiv : c.primary) && calNezetBe(c));
    }
    // Típus-szűrő a naptárra: Mind / Ügyfél / Felvételi (eszközönként megjegyezve)
    let calSzur = (() => { try { return localStorage.getItem("sf_cal_szur") || "mind"; } catch(_){ return "mind"; } })();
    // a szűrők csak a valódi ügyfél-, illetve felvételi találkozókat mutatják (Telefonparty és MT-nyerő nélkül)
    const CAL_UGYF = ["Elemzés", "Tanácsadás", "Szerviz"], CAL_FELV = ["Felvételi 1", "Felvételi 2"];
    function calSzurOk(ev){
        if (calSzur === "mind") return true;
        const cl = parseValidation(ev.summary || "").clean, t = splitEventTitle(cl).type, n = t ? t.label : "";
        return calSzur === "ugyfel" ? CAL_UGYF.includes(n) : CAL_FELV.includes(n);
    }
    document.addEventListener("click", e => {
        const d = e.target.closest && e.target.closest("#page-home .cal-toolbar .cal-date"); if (!d) return;
        const j = document.getElementById("calJumpDate"); if (!j) return;
        try { j.showPicker(); } catch(_){ j.click(); }
    });
    (function(){ const tb = () => document.querySelector("#page-home .cal-toolbar");
        const mer = () => { const t = tb(); if (!t) return; t.classList.remove("szuk"); if (t.scrollWidth > t.clientWidth + 1) t.classList.add("szuk"); };
        window.addEventListener("resize", () => requestAnimationFrame(mer));
        const ro = window.ResizeObserver ? new ResizeObserver(() => requestAnimationFrame(mer)) : null;
        const ind = () => { const t = tb(); if (!t) return setTimeout(ind, 500); if (ro) ro.observe(t); mer(); };
        ind(); window.sfCalTbMer = mer; })();
    const CAL_SZ_NEV = { mind: "Mind", ugyfel: "Ügyfél", felv: "Felvételi", lista: "Ügyfél-lista" };
    function calSzurUI(){
        const akt = viewMode === "clients" ? "lista" : calSzur, t = document.getElementById("calSzurT"), b = document.getElementById("calSzurBtn");
        if (t) t.textContent = CAL_SZ_NEV[akt] || "Mind";
        if (b) b.classList.toggle("aktiv", akt !== "mind");
        document.querySelectorAll("[data-calszur]").forEach(x => x.classList.toggle("on", x.dataset.calszur === akt));
    }
    document.addEventListener("click", e => {
        const gomb = e.target.closest && e.target.closest("#calSzurBtn"), menu = document.querySelector(".cal-szur-m");
        if (gomb){ e.stopPropagation(); if (menu) menu.hidden = !menu.hidden; return; }
        if (menu && !menu.hidden && !(e.target.closest && e.target.closest(".cal-szur-m"))) menu.hidden = true;
        const b = e.target.closest && e.target.closest("[data-calszur]"); if (!b) return;
        if (menu) menu.hidden = true;
        const seg = document.getElementById("calSeg");
        const valt = v => { viewMode = v; if (seg) seg.querySelectorAll("button[data-view]").forEach(x => x.classList.toggle("active", x.dataset.view === v)); };
        if (b.dataset.calszur === "lista"){ valt("clients"); }
        else { calSzur = b.dataset.calszur; try { localStorage.setItem("sf_cal_szur", calSzur); } catch(_){} if (viewMode === "clients") valt("week"); }
        calSzurUI(); initCalendar();
    });
    function renderCalLayersBtn(){
        const btn = document.getElementById("calLayers"); if (!btn) return;
        let sw = document.getElementById("calNezetSw");
        if (!sw){ sw = document.createElement("div"); sw.id = "calNezetSw"; sw.className = "cal-nezet-sw"; sw.setAttribute("role", "tablist"); btn.after(sw);
            sw.addEventListener("click", e => { const b = e.target.closest("[data-calnez]"); if (!b || b.dataset.calnez === calNezet) return; calNezet = b.dataset.calnez; try { localStorage.setItem("sf_cal_nezet", calNezet); } catch(_){} calFelhoMent(); renderCalLayersBtn(); initCalendar(); }); }
        sw.innerHTML = [["sajat", "Saját", "Csak a saját naptáraid"], ["csapat", "Csapat", "Csak a csapat naptárai"], ["mind", "Mind", "A saját és a csapat naptárai együtt"]].map(([k, n, t]) => `<button type="button" role="tab" data-calnez="${k}" class="${calNezet === k ? "on" : ""}" aria-selected="${calNezet === k}" title="${t}">${n}</button>`).join("");
        const own = window.sfCurrentUser && window.sfCurrentUser.uid;
        const viewingOther = window.sfViewedUid && window.sfViewedUid !== own;
        btn.hidden = !!viewingOther; sw.hidden = !!viewingOther;   // a lista betöltése alatt is látszik (korábban ilyenkor eltűnt)
        const n = calAtfedok().length;
        btn.querySelector(".cal-layers-n").textContent = n ? "+" + n : "";
        if (!btn.dataset.wired){ btn.dataset.wired = "1"; btn.addEventListener("click", openCalLayers); }
    }
    // A Beállítások → Kapcsolatok innen kérdezi a Google Naptár állapotát, és innen köt össze / választ le.
    window.sfNaptarKapcs = {
        van: () => !!getCalendarToken(),
        osszekot: async () => { const t = await reconnectCalendar(true); silentState = null; if(t) initCalendar(); return !!t; },
        levalaszt: async () => { await disconnectCalendar(); silentState = false; calLista = null; initCalendar(); }
    };
    async function openCalLayers(){
        const overlay = document.createElement("div");
        overlay.className = "modal-overlay";
        overlay.innerHTML = `<div class="modal cal-ly-modal"><div class="modal-head">Naptárak</div>
            <div class="modal-body" id="calLyBody"><div class="cal-ly-ures">Betöltés…</div></div>
            <div class="modal-foot"><button class="btn" data-lyle style="margin-right:auto">Google Naptár leválasztása</button><button class="btn primary" data-lyok>Kész</button></div></div>`;
        document.body.appendChild(overlay);
        let valtozott = false, lyFul = calNezet === "mind" ? "sajat" : calNezet;
        const bezar = () => { overlay.remove(); if (valtozott){ renderCalLayersBtn(); initCalendar(); } };
        const body = overlay.querySelector("#calLyBody");
        const rajzol = () => {
            if (!calLista){
                body.innerHTML = calListaHiba === "jog"
                    ? `<p class="cal-ly-ures">Az összes Google-naptárad megjelenítéséhez egyszer engedélyezned kell a naptárlista olvasását.</p>
                       <button class="btn primary cal-ly-eng" data-lyeng>Naptárlista engedélyezése</button>`
                    : `<p class="cal-ly-ures">${escM(calListaHiba || "Nincs Google Naptár kapcsolat.")}</p>
                       <button class="btn cal-ly-eng" data-lyeng>Újrapróbálás / engedélyezés</button>`;
                return;
            }
            const aktiv = calOwnId || "";
            // Minden naptár ki-be kapcsolható – a saját (fő) naptár is. Egy lista, a fő naptár legelöl.
            const foE = c => aktiv ? c.id === aktiv : c.primary;
            const lathato = c => foE(c) ? !(c.id in calLathato && !calLathato[c.id]) : calBe(c);
            const sor = c => {
                const cimke = foE(c) ? "fő naptár" : c.iras ? "" : "csak olvasható";
                return `<label class="cal-ly-sor" title="${escM(c.nev)}" data-lysor="${escM(c.id)}">
                    <span class="cal-ly-fog" data-lyfog="${escM(c.id)}" aria-label="Húzd a másik oldalra" title="Húzd a másik fülre"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/></svg></span>
                    <span class="cal-ly-pont" style="background:${escM(c.szin)}"></span>
                    <span class="cal-ly-nev"><b>${escM(c.nev)}</b>${cimke ? `<small>${cimke}</small>` : ""}</span>
                    <span class="ev-switch"><input type="checkbox" data-lyid="${escM(c.id)}"${lathato(c) ? " checked" : ""}><span></span></span>
                </label>`;
            };
            const mind = calLista.slice().sort((a, b) => foE(b) - foE(a)), lista = mind.filter(c => calCsopOf(c) === lyFul);
            const db = k => mind.filter(c => calCsopOf(c) === k).length;
            // széles képernyőn a két oldal egymás mellett – egyből látszik mindkettő, a naptár a másik oszlopba húzható
            const szeles = innerWidth >= 860; overlay.querySelector(".cal-ly-modal").classList.toggle("ket", szeles);
            if (szeles){ const OSZ = [["sajat", "Saját"], ["csapat", "Csapat"]];
                body.innerHTML = `<p class="cal-ly-sub">A naptárnézet fölötti <b>Saját / Csapat</b> váltóval lapozol a két oldal között. Egy naptárat a fogantyúnál (⋮⋮) megfogva a másik oszlopba húzhatsz.</p>
                    <div class="cal-ly-ket">${OSZ.map(([k, n]) => { const l = mind.filter(c => calCsopOf(c) === k);
                        return `<section class="cal-ly-osz" data-lyful="${k}" data-lyosz="${k}"><div class="cal-ly-oszf"><b>${n}</b><em>${l.length}</em><span data-lydb="${k}">Bekapcsolva: ${l.filter(lathato).length} / ${l.length}</span></div>
                            ${l.map(sor).join("") || `<p class="cal-ly-ures">Húzz ide egy naptárat.</p>`}</section>`; }).join("")}</div>`;
                return; }
            body.innerHTML = `<div class="cal-ly-ful" role="tablist">${[["sajat", "Saját"], ["csapat", "Csapat"]].map(([k, n]) => `<button type="button" role="tab" data-lyful="${k}" class="${lyFul === k ? "on" : ""}" aria-selected="${lyFul === k}">${n}<em>${db(k)}</em></button>`).join("")}</div>
                <p class="cal-ly-sub">A naptárnézet fölötti <b>Saját / Csapat</b> váltóval lapozol a két oldal között. Egy naptárat a bal oldali fogantyúnál megfogva a másik fülre húzhatsz.</p>
                <div class="cal-ly-cs" id="calLyDb">Bekapcsolva: ${lista.filter(lathato).length} / ${lista.length}</div>${lista.map(sor).join("") || `<p class="cal-ly-ures">Ezen az oldalon még nincs naptár – húzz ide egyet a másik fülről.</p>`}`;
        };
        // húzás a fogantyúval: a másik fülre engedve a naptár átkerül
        let huz = null;
        overlay.addEventListener("pointerdown", e => {
            const f = e.target.closest("[data-lyfog]"); if (!f) return;
            e.preventDefault(); const sorEl = f.closest(".cal-ly-sor"), r = sorEl.getBoundingClientRect();
            const g = sorEl.cloneNode(true); g.classList.add("cal-ly-szellem"); g.style.width = r.width + "px"; g.style.left = r.left + "px"; g.style.top = r.top + "px"; document.body.appendChild(g);
            sorEl.classList.add("huzva"); huz = { id: f.dataset.lyfog, g, sorEl, dy: e.clientY - r.top, dx: e.clientX - r.left, x0: r.left, forras: (sorEl.closest("[data-lyosz]") || {}).dataset ? (sorEl.closest("[data-lyosz]") || { dataset: {} }).dataset.lyosz || lyFul : lyFul };
            try { f.setPointerCapture(e.pointerId); } catch(_){}
        });
        const celFul = (x, y) => { const el = document.elementFromPoint(x, y); const t = el && el.closest("[data-lyful]"); return t && t.dataset.lyful !== ((huz && huz.forras) || lyFul) ? t : null; };
        overlay.addEventListener("pointermove", e => { if (!huz) return; huz.g.style.top = (e.clientY - huz.dy) + "px"; if (overlay.querySelector(".cal-ly-modal.ket")) huz.g.style.left = (e.clientX - huz.dx) + "px"; huz.g.style.display = "none"; const t = celFul(e.clientX, e.clientY); huz.g.style.display = "";
            overlay.querySelectorAll("[data-lyful]").forEach(b => b.classList.toggle("cel", b === t)); });
        const huzVege = e => { if (!huz) return; const h = huz; huz = null; h.g.style.display = "none"; const t = e && celFul(e.clientX, e.clientY); h.g.remove(); h.sorEl.classList.remove("huzva");
            overlay.querySelectorAll("[data-lyful]").forEach(b => b.classList.remove("cel"));
            if (t){ calCsop[h.id] = t.dataset.lyful; calLathatoMent(); valtozott = true; rajzol(); const b = overlay.querySelector(`[data-lyful="${t.dataset.lyful}"]`); if (b){ b.classList.add("kapta"); setTimeout(() => b.classList.remove("kapta"), 700); } } };
        overlay.addEventListener("pointerup", huzVege); overlay.addEventListener("pointercancel", () => huzVege(null));
        overlay.addEventListener("click", async e => {
            const tf = e.target.closest("button[data-lyful]"); if (tf){ lyFul = tf.dataset.lyful; rajzol(); return; }
            if (e.target.closest("[data-lyfog]")){ e.preventDefault(); return; }
            if (e.target === overlay || e.target.closest("[data-lyok]")) return bezar();
            if (e.target.closest("[data-lyle]")){
                if (!confirm("Leválasztod a Google Naptárat? A tárolt kapcsolat a szerverről és a Google-fiókodból is törlődik; újra a „Naptár összekötése” gombbal kötheted össze.")) return;
                try { await disconnectCalendar(); } catch(err){ alert("A leválasztás nem sikerült: " + (err.message || err)); return; }
                silentState = false; calLista = null; overlay.remove(); initCalendar(); return;
            }
            if (e.target.closest("[data-lyeng]")){
                try {
                    const tok = await connectCalendarList();
                    await calListaBetolt(tok || getCalendarToken(), true);
                    valtozott = true; rajzol();
                } catch(err){ calListaHiba = "Az engedélyezés nem sikerült: " + (err.message || err); rajzol(); }
            }
        });
        overlay.addEventListener("change", e => {
            const i = e.target.closest("[data-lyid]"); if (!i) return;
            calLathato[i.dataset.lyid] = i.checked; calLathatoMent(); valtozott = true;
            overlay.querySelectorAll("[data-lydb]").forEach(d => { const l = [...overlay.querySelectorAll(`[data-lyosz="${d.dataset.lydb}"] [data-lyid]`)]; d.textContent = `Bekapcsolva: ${l.filter(x => x.checked).length} / ${l.length}`; });
            const db = overlay.querySelector("#calLyDb"); if (db){ const l = [...overlay.querySelectorAll("[data-lyid]")]; db.textContent = `Bekapcsolva: ${l.filter(x => x.checked).length} / ${l.length}`; }
        });
        rajzol();
        await calListaBetolt(getCalendarToken(), true);
        if (overlay.isConnected) rajzol();
    }
    // A néma token-kérés oldalbetöltésenként LEGFELJEBB egyszer fusson le.
    // Ha a Google elutasítja (pl. a JavaScript-origin még nem propagált a
    // konzolban), enélkül minden naptár-újrarajzolás – hétváltás, nézetváltás,
    // átméretezés – újra nekifutna, és 8 másodpercre megakadna.
    // silentState: null = még nem próbáltuk · Promise = épp fut · false = elbukott
    let silentState = null;
    async function silentOnce(force){
        if (!hasAutoConnect()) return null;
        if (force) silentState = null;            // lejárt token: érdemes újra
        if (silentState === false) return null;
        if (!silentState){
            silentState = silentCalendarToken().then(tok => {
                // Siker után újra próbálható (a következő lejáratkor), bukás után nem.
                silentState = tok ? null : false;
                return tok;
            });
        }
        return silentState;
    }
    let calRenderSeq = 0;

    // Betöltés közben a naptár kártyáján vékony kék töltőcsík fut; az első kész
    // betöltés a Sikerfüzet indítóképét is leveszi.
    async function initCalendar(){
        const card = document.getElementById("calGrid")?.closest(".card");
        if (card) card.classList.add("cal-tolt");
        const p = calRajz(), s = calRenderSeq;
        try { await p; }
        finally {
            if (s === calRenderSeq){
                if (card) card.classList.remove("cal-tolt");
                if (document.documentElement.classList.contains("sf-siker-indul") && window.sfSplashLe) window.sfSplashLe();
            }
        }
    }
    // Vázlat az események helyére: amíg nincs adat, a nap formája már látszik.
    function calVazHtml(){
        const sz = [62, 44, 70, 52];
        return `<div class="cal-vaz" role="status" aria-label="Események betöltése…">${sz.map((w, i) =>
            `<div class="cal-vaz-s"><i class="t"></i><div class="b"${i === 1 ? ' style="min-height:64px"' : ""}><i style="width:${w}%"></i><i style="width:${w - 22}%"></i></div></div>`).join("")}</div>`;
    }
    // ===== Naptár-gyorsítótár (memóriában) =====
    let calCache = [];
    function calAblak(s, e){
        const a = addDays(startOfWeek(s), -7), b = addDays(startOfWeek(addDays(e, -1)), 14);
        return { s: a, e: b };
    }
    function calCacheKeres(kulcs, s, e){ return calCache.find(c => c.kulcs === kulcs && c.s <= s && c.e >= e) || null; }
    function calCacheTesz(adat){
        adat.ido = Date.now();
        calCache = calCache.filter(c => !(c.kulcs === adat.kulcs && +c.s === +adat.s && +c.e === +adat.e));
        calCache.unshift(adat); if (calCache.length > 10) calCache.length = 10;
    }
    // mentés / áthelyezés / létrehozás után az esemény rögtön a gyorsítótárba kerül (a következő rajz már így mutatja)
    function calCacheEsemeny(ev, opt){
        if (!ev || !ev.id) return; opt = opt || {}; statsUtolso.t = 0;
        calCache.forEach(c => {
            c.json = null;
            const listak = [c.main, ...c.kulsok];
            let megvan = false;
            listak.forEach(l => { if (!l) return; const i = l.findIndex(x => x.id === ev.id);
                if (i >= 0){ megvan = true; const regi = l[i]; l[i] = Object.assign({}, regi, ev, { _kulso: regi._kulso, _szin: regi._szin, _iras: regi._iras, _naptar: regi._naptar }); } });
            if (!megvan && !opt.uj) c.ido = 0;   // pl. sorozat-módosítás: a példányok a következő rajzkor frissülnek
            if (!megvan && opt.uj){
                const ki = opt.calId ? c.atf.indexOf(opt.calId) : -1;
                (ki >= 0 ? c.kulsok[ki] : c.main).push(ev);
            }
        });
    }
    function calCacheTorol(id){ statsUtolso.t = 0; calCache.forEach(c => { c.json = null; c.main = c.main.filter(x => x.id !== id); c.kulsok = c.kulsok.map(l => (l || []).filter(x => x.id !== id)); }); }
    async function calRajz(){
        const grid = document.getElementById("calGrid");
        if (!grid) return;
        grid.closest(".card")?.classList.toggle("cal-apple", calStyle === "apple");
        const seq = ++calRenderSeq;
        if (!calWired){
            wireToolbar(); wireGridClicks(); calWired = true;
            document.getElementById("statsWeekSwitch")?.addEventListener("click", e => {
                const b = e.target.closest("button[data-off]"); if(!b) return;
                if (typeof window.sfSetWeekOffset === "function") window.sfSetWeekOffset(+b.dataset.off, "stats");
                else { statsWeekOffset = +b.dataset.off; updateStats(); }
            });
            // Ablak-átméretezésnél az óra-magasság újraszámolandó, hogy a naptár
            // továbbra is a képernyő aljáig érjen (események nélkül, hálózat nélkül).
            let resizeTimer = null;
            window.addEventListener("resize", () => {
                clearTimeout(resizeTimer);
                resizeTimer = setTimeout(() => { if (currentColumns.length) initCalendar(); }, 250);
            });
            // Ha a Heti tervezés kártya magassága változik (pl. összecsukás), a
            // naptár igazodjon, hogy a heti terv a képernyő alján maradjon.
            const planCard = document.getElementById("planGrid")?.closest(".card");
            if (planCard && window.ResizeObserver){
                let planTimer = null;
                new ResizeObserver(() => {
                    clearTimeout(planTimer);
                    planTimer = setTimeout(() => {
                        if (currentColumns.length && Math.abs(planCardHeight() - lastPlanH) > 4) initCalendar();
                    }, 250);
                }).observe(planCard);
            }
        }
        renderCalPicker();
        renderCalLayersBtn();
        const now = new Date();
        const dateLabel = document.querySelector(".cal-date");

        // Tartomány + felirat + (idő-nézeteknél) oszlopok
        let rangeStart, rangeEnd, cols = null;
        if (viewMode === "day"){
            rangeStart = startOfDay(viewAnchor); rangeEnd = addDays(rangeStart, 1);
            cols = [rangeStart];
            if (dateLabel) dateLabel.textContent = fmtDay(rangeStart);
        } else if (viewMode === "month"){
            const f = new Date(viewAnchor.getFullYear(), viewAnchor.getMonth(), 1);
            rangeStart = startOfWeek(f); rangeEnd = addDays(rangeStart, 42);
            if (dateLabel) dateLabel.textContent = fmtMonth(viewAnchor);
        } else if (viewMode === "clients"){
            const r = ugyTartomany(); rangeStart = r.s; rangeEnd = r.e;
            if (dateLabel) dateLabel.textContent = r.cim;
        } else if (viewMode === "agenda"){
            rangeStart = startOfWeek(viewAnchor); rangeEnd = addDays(rangeStart, 7);
            if (dateLabel) dateLabel.textContent = fmtRange(rangeStart);
        } else {   // week
            rangeStart = hetKezd(); rangeEnd = addDays(rangeStart, 7);
            cols = []; for (let i=0;i<7;i++) cols.push(addDays(rangeStart, i));
            if (dateLabel) dateLabel.textContent = fmtRange(rangeStart);
        }
        calMobFej(); ugyIdoUI(); calSzurUI(); setTimeout(() => window.sfCalTbMer && window.sfCalTbMer(), 0);
        if (dateLabel && viewMode === "week" && matchMedia("(min-width:1001px)").matches){
            const e7 = addDays(rangeStart, 6), ho = d => HU_MONTHS[d.getMonth()].slice(0, 3) + ".";
            dateLabel.textContent = `${rangeStart.getFullYear()}. ${ho(rangeStart)} ${rangeStart.getDate()} – ${rangeStart.getMonth() === e7.getMonth() ? "" : ho(e7) + " "}${e7.getDate()}.`;
        }

        // Nincs token → előbb NÉMÁN próbálunk szerezni egyet (ha a fiók a jogot
        // már megadta), és csak utána kérjük gombnyomással.
        let token = getCalendarToken();
        if (!token && hasAutoConnect() && silentState !== false){
            if (grid && silentState === null && !grid.querySelector(".cal-vaz")) grid.innerHTML = calVazHtml();
            token = await silentOnce();
            if (seq !== calRenderSeq) return;
        }
        if (!token){ currentColumns = cols || []; showConnect(grid); gcalSav(true); return; }

        gcalSav(false);
        updateStats(token);

        // Az idő-rácsot azonnal kirajzoljuk – kivéve az első betöltést, amikor a
        // váz marad a helyén, amíg az események meg nem jönnek.
        let shellKesz = false;
        const shell = () => { if (shellKesz || !cols) return; shellKesz = true;
            renderTimeShell(grid, cols, now); currentColumns = cols; wireDrop(); wireEventDrag(); wireAllDayClicks(cols); };
        if (!cols) currentColumns = [];

        try {
            // A Google Tasks NEM jön vissza a Calendar API-ból, ezért külön
            // töltjük (a saját naptárnál; más munkatárs naptárát nézve a
            // feladatai privátak, azokat nem lehet lekérdezni).
            const ownCal = activeCalendarId() === "primary";
            const own = window.sfCurrentUser && window.sfCurrentUser.uid;
            const sajatNezet = !window.sfViewedUid || window.sfViewedUid === own;
            if (sajatNezet && !calListaFriss && calListaHiba !== "jog") await calListaBetolt(token);
            else if (sajatNezet) calListaMentett();
            if (seq !== calRenderSeq) return;
            const atfedok = sajatNezet ? calAtfedok() : [];
            // a fő (aktív) naptár is kikapcsolható a Naptárak ablakban – ilyenkor az eseményei nem kellenek
            const fo = sajatNezet && calLista ? calLista.find(c => calOwnId ? c.id === calOwnId : c.primary) : null;
            const foRejtve = !!(fo && ((fo.id in calLathato && !calLathato[fo.id]) || !calNezetBe(fo)));
            const tolt = (tS, tE) => Promise.all([
                foRejtve ? Promise.resolve([]) : fetchEvents(token, tS, tE),
                ownCal ? tasksForCalendar() : Promise.resolve([]),
                // Egy átfedő naptár hibája (pl. megszűnt hozzáférés) ne vigye el az egészet.
                // Átmeneti hibánál (lejárt token, túl sok egyidejű kérés belépéskor) újrapróbáljuk,
                // különben az a naptár csendben kimaradna.
                ...atfedok.map(c => fetchEvents(token, tS, tE, c.id).catch(async e => {
                    try {
                        if (e.status === 401){ const friss = await silentOnce(true); if (friss) return await fetchEvents(friss, tS, tE, c.id); return []; }
                        if (e.status === 403 || e.status === 429 || e.status >= 500){
                            await new Promise(r => setTimeout(r, 700 + Math.random() * 800));
                            return await fetchEvents(getCalendarToken() || token, tS, tE, c.id);
                        }
                    } catch(_){}
                    return [];
                })),
            ]);
            // Gyorsítótár: a hét körüli tágabb ablak (±1 hét) eseményei megmaradnak, így lapozáskor, napos görgetéskor,
            // mentés után azonnal a meglévő adatból rajzolunk, és a Google-ből csak a háttérben frissítünk.
            const ab = calAblak(rangeStart, rangeEnd);
            const kulcs = [activeCalendarId(), foRejtve ? 1 : 0, ownCal ? 1 : 0, ...atfedok.map(c => c.id)].join("|");
            const atfoz = (ev) => { const a = ev.start || {}, b = ev.end || a;
                const sD = new Date(a.dateTime || (a.date + "T00:00:00")), eD = new Date(b.dateTime || (b.date + "T00:00:00"));
                return eD > rangeStart && sD < rangeEnd || (+sD === +eD && sD >= rangeStart && sD < rangeEnd); };
            const rajzol = adat => {
            const events = adat.main.filter(atfoz), tasks = adat.tasks, kulsok = adat.kulsok.map(l => (l || []).filter(atfoz));
            eventsById = {};
            events.forEach(ev => { if (ev.id) eventsById[ev.id] = ev; });
            // Ugyanaz a meghívó több naptárban is szerepelhet – csak egyszer rajzoljuk. Az ismétlődő esemény
            // MINDEN alkalmának ugyanaz az iCalUID-ja, ezért a kulcs az alkalom (eredeti) kezdése is.
            const evKulcs = ev => { if (!ev.iCalUID) return ""; const o = ev.originalStartTime || ev.start || {};
                return ev.iCalUID + "|" + (o.dateTime ? new Date(o.dateTime).getTime() : (o.date || "")); };
            const uidok = new Set(events.map(evKulcs).filter(Boolean));
            atfedok.forEach((c, i) => (kulsok[i] || []).forEach(ev => {
                const k = evKulcs(ev);
                if (!ev.id || eventsById[ev.id] || (k && uidok.has(k))) return;
                if (k) uidok.add(k);
                ev._kulso = c.id; ev._szin = c.szin; ev._iras = c.iras; ev._naptar = c.nev;
                eventsById[ev.id] = ev; events.push(ev);
            }));
            if (atfedok.length) events.sort((a, b) =>
                new Date(a.start.dateTime || a.start.date + "T00:00:00") - new Date(b.start.dateTime || b.start.date + "T00:00:00"));
            const inRange = tasks.filter(t => {
                const due = taskDue(t); if(!due) return false;
                const d = new Date(due.ymd + "T00:00:00");
                return d >= rangeStart && d < rangeEnd;
            });
            // Ismétlődő feladat: a Google Tasks egyszerre csak a soron következőt tárolja (a következőt
            // kipipáláskor hozzuk létre), ezért a további alkalmakat halványan előre kirajzoljuk.
            tasks.forEach(t => {
                const rp = taskRepeat(t), due = taskDue(t); if(!rp || !due || taskIsDone(t)) return;
                let y = due.ymd;
                for(let g = 0; g < 400; g++){
                    const kov = fdNextDue(y, rp); if(!kov || kov <= y) break; y = kov;
                    const d = new Date(y + "T00:00:00"); if(d >= rangeEnd) break;
                    if(d >= rangeStart) inRange.push(Object.assign({}, t, { due: y + "T00:00:00.000Z", _vet: true }));
                }
            });
            const evSz = calSzur === "mind" ? events : events.filter(calSzurOk), tSz = calSzur === "mind" ? inRange : [];
            if (viewMode === "day" || viewMode === "week"){ shell(); renderTimeEvents(cols, evSz, tSz); fitTimeGridBottom(); }
            else if (viewMode === "month") renderMonth(grid, now, evSz, tSz);
            else if (viewMode === "clients"){
                const CLIENT_RE = /\((E|TA|SZ|F1|F2)\)/;
                renderUgyfelTabla(grid, now, events.filter(ev => CLIENT_RE.test(ev.summary || "")));
            }
            else renderAgenda(grid, now, events, null, inRange);
            };
            const gyors = calCacheKeres(kulcs, rangeStart, rangeEnd);
            if (gyors) rajzol(gyors);
            // 60 mp-en belüli adatnál nem kérdezzük újra a Google-t (görgetés, lapozás közben ez a lassú rész)
            if (gyors && Date.now() - (gyors.ido || 0) < 60000) return;
            else if (cols && !grid.querySelector(".cal-vaz")){ shell(); }
            const [mainEv, tasksFr, ...kulsokFr] = await tolt(ab.s, ab.e);
            if (seq !== calRenderSeq) return;          // közben újraindult a renderelés
            const adat = { kulcs, s: ab.s, e: ab.e, main: mainEv, tasks: tasksFr, kulsok: kulsokFr, atf: atfedok.map(c => c.id) };
            adat.json = JSON.stringify([mainEv, tasksFr.map(t => [t.id, t.updated, t.due, t.status, t.title]), kulsokFr]);
            calCacheTesz(adat);
            if (!gyors || gyors.json !== adat.json) rajzol(adat);
        } catch (e){
            if (seq !== calRenderSeq) return;
            const viewingOther = activeCalendarId() !== "primary";
            if (viewingOther && (e.status === 401 || e.status === 403 || e.status === 404)){
                // Más naptárát nézzük – ez NEM a saját tokenünk problémája, azt nem
                // szabad törölni/újra-engedélyeztetni emiatt.
                const emp = (window.sfViewAsMind || window.sfViewAsEmployees || []).find(x => x.uid === window.sfViewedUid);
                showConnect(grid, "Ez a munkatárs (" + escM(emp ? (emp.name || emp.email) : "") + ") még nem osztotta meg a Google Naptárát a te fiókoddal, vagy nincs hozzá jogosultságod.");
            } else if (e.status === 401 || e.status === 403){
                try { sessionStorage.removeItem("sf_gcal_token"); localStorage.removeItem("sf_gcal_tok"); } catch(_){}
                // Lejárt token: előbb csendben kérünk újat – a Google-ban élő
                // munkamenet mellett ez ablak nélkül megy.
                const fresh = await silentOnce(true);
                if (seq !== calRenderSeq) return;
                if (fresh){ initCalendar(); return; }
                showConnect(grid, "Lejárt a naptár-kapcsolat – egy kattintással újra összekötheted."); gcalSav(true);
            } else {
                showConnect(grid, "A naptár betöltése nem sikerült: " + escM(e.message || e));
            }
        }
    }

    // ===================== PG MODUL (Google Tasks) =====================
    const TASKS_API = "https://tasks.googleapis.com/tasks/v1";
    const PG_LIST_TITLE = "Sikerfüzet – PG Modul";
    let pgListId = null, pgTasks = [], pgBusy = false;
    const pgIc = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;

    // interactive=false → nem nyit Google-ablakot, csak hibát dob (kezdeti betöltés);
    // interactive=true  → hiányzó/lejárt jog esetén felkéri a Tasks jogot (gombnyomásra).
    async function tasksFetch(path, opts, interactive){
        let token = getCalendarToken();
        if(!token) token = await silentOnce();
        if(!token){
            if(!interactive){ const e = new Error("Nincs Google hozzáférés."); e.status = 401; throw e; }
            token = await connectTasks();
        }
        if(!token){ const e = new Error("Nincs Google hozzáférés."); e.status = 401; throw e; }
        const doIt = tok => fetch(TASKS_API + path, Object.assign({}, opts, {
            headers: Object.assign({ Authorization: "Bearer " + tok, "Content-Type": "application/json" }, (opts && opts.headers) || {})
        }));
        let res = await doIt(token);
        if(res.status === 401 || res.status === 403){
            // Előbb néma frissítés; csak ha az sem megy, kérünk engedélyt gombbal.
            const quiet = await silentOnce(true);
            if(quiet) res = await doIt(quiet);
            else if(interactive){
                const t = await connectTasks();
                if(t) res = await doIt(t);
            }
        }
        if(!res.ok){ const e = new Error("Google Tasks hiba (" + res.status + ")"); e.status = res.status; throw e; }
        if(res.status === 204) return null;
        return res.json();
    }
    async function ensurePGList(interactive){
        if(pgListId) return pgListId;
        const data = await tasksFetch("/users/@me/lists?maxResults=100", { method:"GET" }, interactive);
        const found = (data.items || []).find(l => l.title === PG_LIST_TITLE);
        pgListId = found ? found.id
            : (await tasksFetch("/users/@me/lists", { method:"POST", body: JSON.stringify({ title: PG_LIST_TITLE }) }, interactive)).id;
        return pgListId;
    }
    async function loadPGTasks(interactive){
        await ensurePGList(interactive);
        const data = await tasksFetch(`/lists/${pgListId}/tasks?showCompleted=true&showHidden=true&maxResults=100`, { method:"GET" }, interactive);
        pgTasks = (data.items || []).filter(t => !t.deleted)
            .map(t => Object.assign({}, t, { listId: pgListId, listTitle: PG_LIST_TITLE }))
            .sort(pgTaskOrder);
        return pgTasks;
    }

    // ===== ÖSSZES GOOGLE TASKS LISTA =====
    // A PG Modul csak a saját listáját kezeli. A Feladatok panel és a naptár
    // viszont MINDEN listát mutat, mert a felhasználó máshol is vezet feladatot.
    let gtLists = [], gtTasks = [], gtLoadedAt = 0;
    async function loadAllTasks(interactive){
        const data = await tasksFetch("/users/@me/lists?maxResults=100", { method:"GET" }, interactive);
        gtLists = (data.items || []).map(l => ({ id: l.id, title: l.title || "Feladatok" }));
        // Ha a PG lista már létezik, innen is megvan az id-je – nem kell külön
        // lekérdezés, és véletlenül sem hozunk létre újat.
        const pg = gtLists.find(l => l.title === PG_LIST_TITLE);
        if(pg) pgListId = pg.id;
        const per = await Promise.all(gtLists.map(async l => {
            try {
                const d = await tasksFetch(`/lists/${l.id}/tasks?showCompleted=true&showHidden=true&maxResults=100`, { method:"GET" }, false);
                return (d.items || []).filter(t => !t.deleted)
                    .map(t => Object.assign({}, t, { listId: l.id, listTitle: l.title || "Feladatok" }));
            } catch(e){ return []; }   // egy lista hibája ne vigye el a többit
        }));
        gtTasks = per.flat();
        gtLoadedAt = Date.now();
        // A PG Modul a saját listájával dolgozik tovább, ugyanabból a töltésből.
        pgTasks = gtTasks.filter(t => t.listId === pgListId).sort(pgTaskOrder);
        try { renderSbFd(); renderMai(); } catch(_){}
        return gtTasks;
    }
    // A bal menüben a Feladatok mellett: hány feladat van még hátra (a PG Modul listája nélkül).
    // Piros, ha van lejárt határidejű; különben semleges. Pár másodpercenként frissül, így a
    // pipálás, felvétel, törlés után is magától igazodik.
    let fdSzamProba = false;
    function fdMenuSzam(){
        const link = document.querySelector('.nav a[data-page="feladatok"]'); if(!link) return;
        if(!gtLoadedAt){ if(!fdSzamProba && typeof getCalendarToken === "function"){ fdSzamProba = true; tasksForCalendar().catch(() => {}); } return; }
        const ma = new Date(); ma.setHours(0, 0, 0, 0);
        const holnap = new Date(ma); holnap.setDate(holnap.getDate() + 1);
        const l = gtTasks.filter(t => { if(t.deleted || t.listId === pgListId || !String(t.title || "").trim() || taskIsDone(t)) return false;
            const d = taskDue(t); return !!d && d.d < holnap; });   // mára esedékes vagy már lejárt
        const kesik = l.some(t => { const d = taskDue(t); return d && d.d < ma; });
        let b = link.querySelector('.nav-badge');
        if(!l.length){ if(b) b.remove(); return; }
        if(!b){ b = document.createElement('span'); b.className = 'nav-badge'; link.appendChild(b); }
        b.classList.toggle('semleges', !kesik);
        const sz = l.length > 99 ? '99+' : String(l.length);
        if(b.textContent !== sz) b.textContent = sz;
        b.title = `${l.length} feladat mára vagy lejárt` + (kesik ? ' (van köztük lejárt)' : '');
    }
    setTimeout(() => { fdMenuSzam(); setInterval(fdMenuSzam, 2500); }, 4000);
    // A globális keresőnek és a „Mai nap” kártyának: a feladatok (PG-lista nélkül) és a mára esedékes vagy lejárt feladatok.
    window.sfFeladatLista = async (frissit) => {
        if(!gtLoadedAt || frissit){ try { await tasksForCalendar(); } catch(e){} }
        return gtTasks.filter(t => !t.deleted && t.listId !== pgListId && String(t.title || "").trim());
    };
    window.sfFeladatEsedekes = async () => {
        const l = await window.sfFeladatLista();
        const ma = new Date(); ma.setHours(0, 0, 0, 0);
        const holnap = new Date(ma); holnap.setDate(holnap.getDate() + 1);
        return l.filter(t => !taskIsDone(t)).map(t => ({ t, d: taskDue(t) })).filter(x => x.d && x.d.d < holnap)
            .map(x => ({ id: x.t.id, cim: x.t.title, lista: x.t.listTitle || "", lejart: x.d.d < ma, ido: x.d.timed ? x.d.d : null }))
            .sort((a, b) => (b.lejart - a.lejart) || ((a.ido || 0) - (b.ido || 0)));
    };
    window.sfFeladatKesz = t => taskIsDone(t);
    function pgTaskOrder(a, b){
        const ca = taskIsDone(a), cb = taskIsDone(b);
        if(ca !== cb) return ca ? 1 : -1;
        return String(a.position || "").localeCompare(String(b.position || ""));
    }
    // A PG-lista feladatainál a "kész" a notes-ban tárolt metaadatban van (ez a
    // PG Modul régi megoldása), minden más listánál a Tasks API status mezőjében.
    function taskIsDone(t){
        return t.status === "completed" || (t.listId && t.listId === pgListId && !!pgMeta(t).done);
    }
    // A Google Tasks API a "due" mezőben csak a DÁTUMOT garantálja: a legtöbb
    // feladatnál 00:00Z-re vágja az időt. Ha mégis van benne óra/perc, kiírjuk.
    function taskDue(t){
        if(!t || !t.due) return null;
        const d = new Date(t.due);
        if(isNaN(d.getTime())) return null;
        const day = String(t.due).substring(0,10);
        // Az órát a Google Tasks nem tárolja – ha a Feladatok oldalon adtál
        // időpontot, az a saját mellék-táblánkból (task_meta) jön ide.
        const hm = taskTimeHM(t);
        if(hm){
            const loc = new Date(day + "T" + (hm.length === 4 ? "0" + hm : hm) + ":00");
            if(!isNaN(loc.getTime())) return { ymd: day, timed: true, d: loc };
        }
        const timed = !(d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0);
        return { ymd: day, timed, d };
    }

    // ===== A FELADATOK PLUSZ MEZŐI (Firestore: task_meta/{uid}) =====
    // A Google Tasks nem tud prioritást tárolni, a "due" mezőben pedig levágja
    // az órát. Ezért az időpont – és idegen listán a prioritás – a Firestore-ba
    // kerül, a feladat azonosítójához kötve. Ami MEHET a Google-be, az oda megy:
    //  · a cím, a "kész" és a határidő DÁTUMA mindig a Google Tasksban él,
    //  · a jegyzet idegen listán a Tasks saját notes mezője (ott is látszik),
    //  · a PG listán a jegyzet és a prioritás a notes-beli PG-metaadat marad,
    //    különben a PG Modul nem találná meg őket.
    let taskMetaMap = null, taskMetaLoaded = false, taskMetaError = "";
    const isPgTask = t => !!(t && t.listId && pgListId && t.listId === pgListId);
    function taskMetaOf(t){
        const id = typeof t === "string" ? t : (t && t.id);
        return (taskMetaMap && id && taskMetaMap[id]) || {};
    }
    async function loadTaskMeta(force){
        const uid = (window.sfCurrentUser && window.sfCurrentUser.uid) || "";
        if(!uid) return {};
        if(taskMetaLoaded && !force) return taskMetaMap || {};
        // A hibát MEGJEGYEZZÜK. Némán elnyelve a prioritás és az ismétlődés
        // egyszerűen eltűnne a következő betöltéskor, és úgy nézne ki, mintha
        // el sem mentettük volna – a felhasználó pedig újra nekifutna.
        try { taskMetaMap = await getTaskMeta(uid) || {}; taskMetaError = ""; }
        catch(e){ taskMetaMap = taskMetaMap || {}; taskMetaError = fsErrText(e); }
        taskMetaLoaded = true;
        return taskMetaMap;
    }
    // A Firestore jogosultsági hibája angolul és önmagában semmit nem mond:
    // "Missing or insufficient permissions". Pontosan ez jön akkor is, ha a
    // szabály a firestore.rules fájlban már benne van, de a Firebase-ben még
    // nincs közzétéve – a fájlt ugyanis a Firestore NEM innen olvassa.
    function fsErrText(e){
        const msg = String((e && e.message) || e || "");
        const denied = (e && e.code === "permission-denied") || /insufficient permissions/i.test(msg);
        return denied
            ? "a szerver visszautasította (hiányzó jogosultság). Ha ez minden feladatnál előjön, a Firestore biztonsági szabályát közzé kell tenni a Firebase konzolban."
            : (msg || "ismeretlen hiba");
    }
    async function taskMetaSet(id, patch){
        const uid = (window.sfCurrentUser && window.sfCurrentUser.uid) || "";
        if(!uid || !id) return;
        taskMetaMap = taskMetaMap || {};
        // Az üres értéket is kiírjuk, nem töröljük a kulcsot: a Firestore merge
        // mélyen fésül össze, ezért a törlés csak üres értékkel jut át.
        const elozo = taskMetaMap[id];
        taskMetaMap[id] = Object.assign({}, taskMetaMap[id], patch);
        try { await saveTaskMeta(uid, { [id]: taskMetaMap[id] }); }
        catch(e){
            // Ha az írás elhasalt, a helyi másolatot VISSZA kell állítani.
            // Különben a képernyőn ott marad a "Magas" és a "↻ Naponta",
            // mintha elmentettük volna – és csak a következő betöltéskor
            // derülne ki, hogy nyomtalanul eltűnt.
            if(elozo === undefined) delete taskMetaMap[id]; else taskMetaMap[id] = elozo;
            throw e;
        }
    }
    const taskTags = t => String(taskMetaOf(t).tg || "").split(",").map(x => x.trim()).filter(Boolean);
    // Azonos címke ne szerepeljen kétszer más-más kis/nagybetűvel.
    function fdCleanTags(str){
        const ki = [], latott = new Set();
        for(const x of String(str || "").split(",").map(v => v.trim()).filter(Boolean)){
            const k = x.toLowerCase();
            if(!latott.has(k)){ latott.add(k); ki.push(x); }
        }
        return ki.slice(0, 12);
    }
    const fdAllTags = () => [...new Set(gtTasks.flatMap(taskTags).map(x => x.trim()))]
        .sort((a, b) => a.localeCompare(b, "hu"));

    function taskTimeHM(t){
        const hm = taskMetaOf(t).hm;
        return (hm && /^\d{1,2}:\d{2}$/.test(hm)) ? hm : "";
    }
    // ===== ISMÉTLŐDŐ FELADATOK =====
    // A Google Tasks nyilvános API-ja NEM tud ismétlődést tárolni (a Task
    // erőforrásban nincs ilyen mező), ezért az ismétlődést az app kezeli: a
    // szabály a saját mellék-táblánkba kerül (task_meta, mint az óra), és amikor
    // a feladatot kipipálod, MI hozzuk létre a következő előfordulást.
    const FD_REPEATS = [
        ["",         "Nem ismétlődik"],
        ["nap",      "Naponta"],
        ["munkanap", "Munkanapokon"],
        ["het",      "Hetente"],
        ["ket_het",  "Kéthetente"],
        ["honap",    "Havonta"],
        ["ev",       "Évente"],
    ];
    // EGYÉNI ISMÉTLŐDÉS
    // Ugyanabban a "rep" mezőben él, mint a kész szabályok, csak összetett
    // alakban: "egyedi:<egység>:<n>:<napok>:<vége>", például
    //   egyedi:het:2:1,3::            – kéthetente hétfőn és szerdán
    //   egyedi:nap:3::2026-12-31      – háromnaponta, 2026.12.31-ig
    // Így a korábban mentett "nap"/"het"/… értékek változatlanul működnek,
    // és nem kell új mezőt bevezetni a task_meta-ba.
    const FD_UNIT_1 = { nap:"Naponta", het:"Hetente", honap:"Havonta", ev:"Évente" };
    const FD_UNIT_N = { nap:"naponta", het:"hetente", honap:"havonta", ev:"évente" };
    const FD_UNITS  = [["nap","nap"], ["het","hét"], ["honap","hónap"], ["ev","év"]];
    // A getDay() sorrendje vasárnappal kezd, a magyar hét hétfővel – a gombok
    // ezért ebben a sorrendben állnak, az ÉRTÉK viszont marad a getDay()-é.
    const FD_DAYS = [["1","H"], ["2","K"], ["3","Sze"], ["4","Cs"], ["5","P"], ["6","Szo"], ["0","V"]];

    function fdParseRep(rep){
        const s = String(rep || "");
        if(s.slice(0, 7) !== "egyedi:") return null;
        const r = s.split(":");
        const freq = FD_UNIT_1[r[1]] ? r[1] : "het";
        return {
            freq,
            n: Math.max(1, Math.min(365, parseInt(r[2], 10) || 1)),
            days: freq === "het" ? String(r[3] || "").split(",").filter(x => /^[0-6]$/.test(x)) : [],
            until: /^\d{4}-\d{2}-\d{2}$/.test(r[4] || "") ? r[4] : "",
        };
    }
    const fdRepStr = c => `egyedi:${c.freq}:${c.n}:${c.days.join(",")}:${c.until}`;

    function FD_REPEAT_LABEL(k){
        const c = fdParseRep(k);
        if(!c) return (FD_REPEATS.find(r => r[0] === k) || ["",""])[1];
        let s = c.n === 1 ? FD_UNIT_1[c.freq] : `${c.n} ${FD_UNIT_N[c.freq]}`;
        if(c.days.length){
            const sorrend = FD_DAYS.map(d => d[0]);
            s += " (" + c.days.slice().sort((a, b) => sorrend.indexOf(a) - sorrend.indexOf(b))
                          .map(d => (FD_DAYS.find(x => x[0] === d) || ["",""])[1]).join(", ") + ")";
        }
        if(c.until) s += " – " + c.until.split("-").join(".") + "-ig";
        return s;
    }
    function taskRepeat(t){
        const r = taskMetaOf(t).rep || "";
        if(fdParseRep(r)) return r;
        return FD_REPEATS.some(x => x[0] === r && r) ? r : "";
    }
    // A következő határidő az ELŐZŐ határidőből számolva – nem a mai napból –,
    // hogy a sorozat ne csússzon el, ha valaki később pipál. Lejárt feladatnál
    // viszont előretekerjük az első jövőbeli alkalomig: egy két hete lejárt heti
    // feladatból ne szülessen megint lejárt.
    function fdNextDue(ymdStr, repKey){
        if(!ymdStr || !repKey) return "";
        const d = new Date(ymdStr + "T00:00:00");
        if(isNaN(d)) return "";
        const today = new Date(); today.setHours(0,0,0,0);

        const egyedi = fdParseRep(repKey);
        if(egyedi){
            const c = egyedi;
            // A hét eleje a HÉTFŐ – ehhez mérjük, hány hét telt el, mert az
            // "minden 2. héten" a hetek számára vonatkozik, nem 14 napra: a
            // kijelölt napok a SAJÁT hetükön belül bármelyik sorrendben jöhetnek.
            const hetfo = x => { const m = new Date(x); m.setHours(0,0,0,0); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; };
            const horgony = hetfo(d);
            const lep = () => {
                if(c.freq === "het" && c.days.length){
                    // Napról napra lépünk a következő kijelölt napig, közben a
                    // közbülső heteket átugorjuk (0, n, 2n, … hét a horgonytól).
                    for(let i = 0; i < 366 * 2; i++){
                        d.setDate(d.getDate() + 1);
                        const hetek = Math.round((hetfo(d) - horgony) / 604800000);
                        if(hetek % c.n === 0 && c.days.includes(String(d.getDay()))) return true;
                    }
                    return false;
                }
                if(c.freq === "nap"){ d.setDate(d.getDate() + c.n); return true; }
                if(c.freq === "het"){ d.setDate(d.getDate() + 7 * c.n); return true; }
                // Hónap/év léptetésnél a naiv setMonth túlcsordul (jan. 31. + 1
                // hónap a JS-ben márc. 3.), ezért a hónap utolsó napjára vágjuk.
                const nap = d.getDate();
                d.setDate(1);
                if(c.freq === "honap") d.setMonth(d.getMonth() + c.n);
                else d.setFullYear(d.getFullYear() + c.n);
                const utolso = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
                d.setDate(Math.min(nap, utolso));
                return true;
            };
            if(!lep()) return "";
            let g = 0;
            while(d < today && g++ < 400){ if(!lep()) return ""; }
            const eredmeny = ymd(d);
            // A sorozat vége: ezen túl nem születik új alkalom.
            if(c.until && eredmeny > c.until) return "";
            return eredmeny;
        }

        const step = () => {
            if(repKey === "nap") d.setDate(d.getDate() + 1);
            else if(repKey === "munkanap"){ do { d.setDate(d.getDate() + 1); } while(d.getDay() === 0 || d.getDay() === 6); }
            else if(repKey === "het") d.setDate(d.getDate() + 7);
            else if(repKey === "ket_het") d.setDate(d.getDate() + 14);
            else if(repKey === "honap" || repKey === "ev"){
                // Hónap/év léptetésnél a naiv setMonth túlcsordul (jan. 31. + 1
                // hónap a JS-ben márc. 3.), ezért a hónap utolsó napjára vágjuk.
                const day = d.getDate();
                d.setDate(1);
                if(repKey === "honap") d.setMonth(d.getMonth() + 1);
                else d.setFullYear(d.getFullYear() + 1);
                const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
                d.setDate(Math.min(day, last));
            }
            else return false;
            return true;
        };
        if(!step()) return "";
        let guard = 0;
        while(d < today && guard++ < 400) step();
        return ymd(d);
    }
    function taskPrio(t){
        return (isPgTask(t) ? pgMeta(t).p : taskMetaOf(t).p) || "";
    }
    function taskNote(t){
        return String((isPgTask(t) ? pgMeta(t).note : t && t.notes) || "");
    }
    // Egy feladat mentése: minden mező oda kerül, ahová tartozik.
    // A megadott kulcsok mennek csak – ami nincs a "f" objektumban, az marad.
    async function taskSaveFields(t, f){
        const body = {};
        if(f.title !== undefined && f.title !== (t.title || "")) body.title = f.title;
        if(f.date !== undefined){
            const cur = t.due ? String(t.due).substring(0,10) : "";
            if(f.date !== cur) body.due = f.date ? f.date + "T00:00:00.000Z" : null;
        }
        if(isPgTask(t)){
            const meta = pgMeta(t);
            if(f.prio !== undefined) meta.p = f.prio;
            if(f.note !== undefined) meta.note = f.note;
            if(f.prio !== undefined || f.note !== undefined) body.notes = JSON.stringify(meta);
        } else if(f.note !== undefined && f.note !== String(t.notes || "")){
            // Idegen listán a notes a felhasználó saját jegyzete – ide csak az
            // kerül, amit ő maga írt be, JSON-metaadat SOHA.
            body.notes = f.note;
        }
        if(Object.keys(body).length){
            await tasksFetch(`/lists/${t.listId}/tasks/${t.id}`, { method:"PATCH", body: JSON.stringify(body) }, true);
            Object.assign(t, body);
            const p2 = pgTasks.find(x => x.id === t.id); if(p2) Object.assign(p2, body);
        }
        const mp = {};
        if(f.hm !== undefined) mp.hm = f.hm || "";
        if(f.rep !== undefined) mp.rep = f.rep || "";
        if(!isPgTask(t) && f.prio !== undefined) mp.p = f.prio || "";
        if(f.tags !== undefined) mp.tg = f.tags || "";
        if(Object.keys(mp).length){
            try { await taskMetaSet(t.id, mp); }
            catch(e){
                // Ide már csak azután jutunk, hogy a Google Tasks-ba menő rész
                // (cím, jegyzet, határidő dátuma) SIKERESEN kiment. Ha ezt sima
                // hibaként dobnánk tovább, a felhasználó azt látná, hogy semmi
                // nem mentődött – pedig a fele igen. Ezért megjelöljük, hogy a
                // hívó pontosan tudja: csak a prioritás és az időpont maradt le.
                const err = new Error(fsErrText(e));
                err.metaOnly = true;
                throw err;
            }
        }
    }
    const taskTimeLabel = due => due && due.timed ? pad2(due.d.getHours()) + ":" + pad2(due.d.getMinutes()) : "";
    function taskDueLabel(t){
        const due = taskDue(t); if(!due) return "";
        const lbl = due.ymd.slice(5).split("-").reverse().join(".") + ".";
        const tm = taskTimeLabel(due);
        return tm ? lbl + " " + tm : lbl;
    }
    function taskSortKey(a, b){
        const da = taskDue(a), db = taskDue(b);
        if(!!da !== !!db) return da ? -1 : 1;              // határidős előre
        if(da && db && +da.d !== +db.d) return da.d - db.d;
        return String(a.position || "").localeCompare(String(b.position || ""));
    }
    async function taskSetDone(t, done){
        if(t.listId && t.listId === pgListId){
            // A PG Modul a notes-ban tartja a saját metaadatát (típus, prioritás),
            // ezért itt maradunk annál – különben elvesznének a PG mezők.
            const meta = pgMeta(t); meta.done = done;
            await tasksFetch(`/lists/${t.listId}/tasks/${t.id}`, { method:"PATCH", body: JSON.stringify({ notes: JSON.stringify(meta) }) }, true);
            t.notes = JSON.stringify(meta);
            const p2 = pgTasks.find(x => x.id === t.id); if(p2) p2.notes = t.notes;
        } else {
            // Idegen listán a notes a felhasználó saját jegyzete – SOHA nem írjuk
            // felül; a Tasks API saját status mezőjét használjuk.
            await tasksFetch(`/lists/${t.listId}/tasks/${t.id}`, { method:"PATCH",
                body: JSON.stringify(done ? { status:"completed" } : { status:"needsAction", completed: null }) }, true);
            t.status = done ? "completed" : "needsAction";
        }
    }
    // A naptár és a Feladatok panel közös, csendes betöltése: ha nincs Tasks
    // jogosultság, üres listát adunk – a naptár ettől még működjön.
    // Pipálás után elég a chipek állapotát átírni – nem kell újratölteni az
    // egész naptárat (az visszaugratná a görgetést és újra lekérné a heti
    // eseményeket is).
    function refreshCalTaskChips(){
        document.querySelectorAll("[data-gtask]").forEach(el => {
            const t = gtTasks.find(x => x.id === el.dataset.gtask); if(!t) return;
            const done = taskIsDone(t);
            el.classList.toggle("done", done);
            const dot = el.querySelector(".wk-task-dot");
            if(dot) dot.classList.toggle("done", done);
            el.style.opacity = "";
        });
    }
    // App-ikon jelvény (telepített appnál): a mára szóló és lejárt feladatok + a nekem kiadott nyitott akcióterv/feladat száma
    function sfJelvenyFrissit(){
        if(!("setAppBadge" in navigator)) return;
        try {
            const ma = fdToday();
            const n = gtTasks.filter(t => { if(taskIsDone(t)) return false; const d = taskDue(t); return d && d.ymd <= ma; }).length
                + (typeof pgMyAkciok === "function" ? pgMyAkciok().filter(a => !a.done).length : 0);
            (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
        } catch(_){}
    }
    window.sfJelvenyFrissit = sfJelvenyFrissit;
    async function tasksForCalendar(){
        try {
            if(!gtLoadedAt || Date.now() - gtLoadedAt > 60000) await loadAllTasks(false);
            await loadTaskMeta();
            sfJelvenyFrissit();
            return gtTasks;
        } catch(e){ return []; }
    }

    const PG_PRIO_CLASS = { 'Alacsony': 'low', 'Közepes': 'mid', 'Magas': 'high' };
    const PG_PRIOS = ['Alacsony','Közepes','Magas'];
    const PG_MONTHS_HU = ['Január','Február','Március','Április','Május','Június','Július','Augusztus','Szeptember','Október','November','December'];
    const PG_MON_SHORT = ['jan.','febr.','márc.','ápr.','máj.','jún.','júl.','aug.','szept.','okt.','nov.','dec.'];

    // A Személyes PG napirendje, a papíralapú/Notion sablon sorrendjében.
    // A bal oldali kulcs megy a Firestore-ba, a címke csak megjelenítés – így a
    // szöveg átírható anélkül, hogy a korábbi PG-k kipipálásai elvesznének.
    const PG_AGENDA = [
        { t:'PG lefolyása', items:[
            ['terv',        'Heti / havi terv átnézése (Sikerfüzet)'],
            ['aktivitas',   'Aktivitási lista / PG feladatok'],
            ['potencial',   'Ügyfél potenciál átnézése'],
            ['elemzes',     'Elemzések / tanácsadások átbeszélése (tényadatok)'],
            ['karrierterv', 'Karrierterv átbeszélése'],
            ['munkatarsak', 'Munkatársak átbeszélése'],
            ['toborzas',    'Toborzás'],
            ['kovpozicio',  'Következő karrierpozíció átbeszélése'],
            ['intervencio', 'Intervenció / BM kezelés'],
            ['pgfeladat',   'PG feladatok átnézése'],
        ]},
        { t:'PG egyéb', items:[
            ['warmup',   'Warmup'],
            ['telparty', 'Telefonparty tervezés'],
            ['training', 'Training'],
        ]},
    ];
    const PG_PROGRESS = ['Aktív MT','Új MT','Passzív MT','Kilépett'];
    const PG_TIPUS = ['FIX PG','Ad-hoc PG','Intervenciós PG'];

    // A Csendes PG a bővített sablon pontjait követi. Ami az appban már megvan
    // (struktúra rajz, karrier check lista, költségvetés, ügyfélállomány, és a
    // 8. pont motivációs céljai), az nem üres mező, hanem élő panel – lásd
    // pgLiveHtml(). A motivációs célt nem hetente írod újra: a Célok oldalon él.
    const PG_CSENDES_GROUPS = [
        { t:'1. Ügyfelek',                     f:[['ugyfelAkt','Aktuális hét'],['ugyfelKov','Következő hét']] },
        { t:'2. Struktúra – PG-k',             f:[['pgAkt','Aktuális heti PG-k'],['pgKov','Következő heti PG-k']] },
        { t:'4. Feladatok a struktúrához',     f:[['strFeladat','']] },
        { t:'6. Költségvetés',                 f:[['koltsegvetes','Megjegyzés a hónaphoz']] },
        { t:'7. Előző hét / hónap értékelése', f:[['ertekeles',''],['evesAllas','Éves terv állása']] },
        { t:'9. Ötletek',                      f:[['otletek','']] },
    ];
    // A sablon 10–17. pontja (milyen lesz az új pozíció, a rendezvény, a
    // díszvendég…) nem heti kérdés: egyszer írod meg a célpozícióhoz. Ezért a
    // Karrier-létrán él, a Csendes PG csak emlékeztetőként mutatja.
    const PG_MIERT_FIELDS = [
        ['pozicio',    'Hogy néz ki az új pozíció?'],
        ['anyagi',     'Hogyan hat az anyagi helyzetemre?'],
        ['szabadido',  'Hogy hat a szabadidőmre?'],
        ['elonyok',    'Milyen személyes előnyökkel jár?'],
        ['csalad',     'Milyen előnyöket jelent a családomnak?'],
        ['rendezveny', 'Milyen lesz az előléptetési rendezvény?'],
        ['meghivok',   'Kiket fogok meghívni?'],
        ['diszvendeg', 'Ki lesz a díszvendég?'],
    ];
    const PG_KARRIER_ORDER = ['base','rep1','rep2','rep3','fiok','bl'];
    const PG_VIZIO = [['y1','1 év: '], ['y3','3 év: '], ['y5','5 év: ']];
    // A struktúra-pont ugyanaz a szabály, mint a Struktúra oldalon: csak az
    // első szint számít, a tetején álló (te) nem.
    const PG_STR_POINTS = { leader:2, member:1, new:0 };

    function pgMeta(t){ try { return JSON.parse(t.notes || '{}'); } catch(e){ return {}; } }

    // ---- állapot ----
    let pgTab = 'bed';                // bed | akcio (Bedolgozás oldal) · csendes (külön oldal)
    let pgRecs = [], pgAkciok = [];
    let pgOpenId = null;              // épp szerkesztett Személyes PG
    let pgCsendesWeek = isoWeekKey(new Date());
    let pgAkcioFilter = 'open';
    let pgLive = null;                // a Csendes PG élő adatpanelje
    let pgMiertOpen = false;

    const pgToday = () => new Date().toISOString().substring(0,10);
    function pgOwnUid(){ return (window.sfCurrentUser && window.sfCurrentUser.uid) || ''; }
    function pgOwnName(){ const u = window.sfCurrentUser || {}; return u.name || u.email || ''; }
    // A PG oldal mindig a bejelentkezett felhasználó szemszögéből dolgozik:
    // vezetőként a beosztottjaiddal tartott PG-idet látod, munkatársként a rád
    // bízott akcióterveket. A "ránézés" (view-as) itt nem értelmezhető, mert a
    // jegyzet szándékosan nem megosztott.
    function pgEmployees(){
        return (window.sfEmployeesList || []).filter(e =>
            e.uid !== pgOwnUid() && (window.sfIsAdmin || (window.sfVisibleUids && window.sfVisibleUids.has(e.uid))));
    }
    function pgEmpName(uid){
        if(uid === pgOwnUid()) return pgOwnName();
        const e = (window.sfEmployeesList || []).find(x => x.uid === uid);
        return e ? (e.name || e.email) : '—';
    }
    function pgDateLabel(d){
        if(!d) return '—';
        const p = String(d).split('-');
        if(p.length < 3) return d;
        return `${p[0]}. ${PG_MON_SHORT[+p[1]-1] || p[1]} ${+p[2]}.`;
    }
    // ---- ISO hét ↔ dátum ----
    function pgWeekMonday(key){
        const m = String(key||'').match(/^(\d{4})-W(\d{2})$/);
        if(!m) return new Date();
        const jan4 = new Date(+m[1], 0, 4);
        const mon = new Date(jan4);
        mon.setDate(jan4.getDate() - ((jan4.getDay()+6)%7) + (+m[2]-1)*7);
        mon.setHours(0,0,0,0);
        return mon;
    }
    function pgWeekShift(key, delta){ const d = pgWeekMonday(key); d.setDate(d.getDate() + delta*7); return isoWeekKey(d); }
    function pgWeekLabel(key){
        const mon = pgWeekMonday(key), sun = new Date(mon); sun.setDate(mon.getDate()+6);
        const w = String(key||'').split('-W')[1] || '';
        const f = d => `${PG_MON_SHORT[d.getMonth()]} ${d.getDate()}.`;
        return `${mon.getFullYear()}. ${+w}. hét · ${f(mon)} – ${f(sun)}`;
    }
    function pgWeekOfDate(ds){ return ds ? isoWeekKey(new Date(ds + 'T12:00:00')) : ''; }

    // ---- betöltés ----
    async function pgLoadAll(){
        if(!isConfigured){ pgRecs = []; pgAkciok = []; return; }
        const [recs, akciok] = await Promise.all([getPGs(pgOwnUid()), getAkciok(pgOwnUid())]);
        pgRecs = recs || [];
        pgAkciok = akciok || [];
    }
    // A saját Személyes PG-im (amiket én tartottam) + a saját Csendes PG-im.
    function pgMyPersonal(){
        return pgRecs.filter(r => r.type === 'szemelyes' && r.leaderUid === pgOwnUid())
            .sort((a,b) => String(b.date||'').localeCompare(String(a.date||'')));
    }
    function pgMyCsendes(week){
        return pgRecs.find(r => r.type === 'csendes' && r.mtUid === pgOwnUid() && r.week === week) || null;
    }
    // A rám bízott akciótervek (bárki adta), plusz amit magamnak vettem fel.
    function pgMyAkciok(){
        return pgAkciok.filter(a => a.mtUid === pgOwnUid())
            .sort((a,b) => (a.done?1:0) - (b.done?1:0) || String(a.due||'9999').localeCompare(String(b.due||'9999')));
    }
    function pgAkciokOf(pgId){ return pgAkciok.filter(a => a.fromPgId === pgId); }

    // ---- ikonok / apró építőelemek ----
    const pgSel = (name, val, opts, attrs) => `<select class="pg-inp" data-pgf="${name}"${attrs||''}>${
        opts.map(o => `<option value="${escM(o)}"${o===val?' selected':''}>${escM(o)}</option>`).join('')}</select>`;

    function pgShell(){
        return `
        <div class="pg-hero">
            <div class="pg-hero-txt"><h2>Bedolgozás</h2><p>Az új munkatárs útja lépésről lépésre – a kiadott házi feladatok a <b>Feladatok</b> közé kerülnek.</p></div>
        </div>
        <div id="pgMount">${sfVaz()}</div>`;
    }

    // ===== SZEMÉLYES PG =====
    function pgPersonalListHtml(){
        const leader = !!window.sfIsLeader;
        const emps = pgEmployees();
        const recs = pgMyPersonal();
        const mine = pgMyAkciok().filter(a => !a.done);

        // Munkatársként a PG jegyzete szándékosan nem látszik – amit a PG-ből
        // megkapsz, az az akcióterv. Ezért nekik ez a fül az akciótervekről szól.
        const inbox = `<section class="card pg-inbox">
            <div class="card-head"><h2><span class="icon">${pgIc('<path d="M4 12h4l2 3h4l2-3h4"/><path d="M5 6h14l2 6v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6z"/>')}</span>Rám bízott akciótervek</h2><span class="pg-count">${mine.length} nyitott</span></div>
            <div class="card-body">
                ${mine.length ? `<div class="pg-ak-list">${mine.slice(0,4).map(pgAkcioRowHtml).join('')}</div>`
                              : `<div class="pg-empty">Nincs nyitott akcióterved.</div>`}
                <div class="pg-inbox-foot">
                    <span class="pg-note-txt">A vezető PG-jegyzete privát – amit a PG-ből átveszel, az az akcióterv.</span>
                    <a class="link" href="#" data-pgtab="akcio">Összes akcióterv →</a>
                </div>
            </div></section>`;

        if(!leader) return inbox;

        const rows = recs.length ? (() => {
            const groups = {}, order = [];
            recs.forEach(r => {
                const ym = String(r.date||'').substring(0,7) || 'unknown';
                if(!groups[ym]){ groups[ym] = []; order.push(ym); }
                groups[ym].push(r);
            });
            return order.map(ym => {
                const [y,m] = ym.split('-');
                const lab = m ? `${PG_MONTHS_HU[+m-1]} ${y}` : 'Ismeretlen dátum';
                return `<div class="pg-group">${escM(lab)}</div>` + groups[ym].map(r => {
                    const ak = pgAkciokOf(r.id);
                    const akDone = ak.filter(a => a.done).length;
                    const agendaN = Object.values(r.agenda||{}).filter(Boolean).length;
                    return `<button class="pg-rec" data-pgopen="${r.id}">
                        <span class="pg-rec-date">${escM(pgDateLabel(r.date))}</span>
                        <span class="pg-rec-name">${escM(r.mtName || pgEmpName(r.mtUid))}</span>
                        <span class="pg-chip">${escM(r.pgTipus || 'FIX PG')}</span>
                        <span class="pg-chip alt">${escM(r.progress || 'Aktív MT')}</span>
                        <span class="pg-rec-meta">${agendaN} napirendi pont</span>
                        <span class="pg-rec-ak${ak.length && akDone===ak.length ? ' full' : ''}">${ak.length ? `${akDone}/${ak.length} akcióterv` : 'nincs akcióterv'}</span>
                    </button>`;
                }).join('');
            }).join('');
        })() : `<div class="pg-empty">Még nincs rögzített PG. Válassz munkatársat, és indíts egyet.</div>`;

        const newBar = emps.length ? `<div class="pg-new">
                <select id="pgNewMt">${emps.map(e => `<option value="${escM(e.uid)}">${escM(e.name || e.email)}</option>`).join('')}</select>
                <input type="date" id="pgNewDate" value="${pgToday()}">
                <button class="btn primary" id="pgNewBtn" style="background:var(--blue);color:#fff;border-color:var(--blue);">+ Új PG</button>
            </div>` : `<div class="pg-empty">Nincs hozzád rendelt munkatárs. Az Admin → Hozzáférés fülön állítható be, ki tartozik hozzád.</div>`;

        return `${inbox}
        <section class="card pg-card">
            <div class="card-head"><h2><span class="icon">${pgIc('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5"/><path d="M16 11h5M18.5 8.5v5"/>')}</span>Heti PG-k</h2><span class="pg-count">${recs.length} alkalom</span></div>
            <div class="card-body">${newBar}${rows}</div>
        </section>`;
    }

    function pgAgendaHtml(rec){
        const a = rec.agenda || {};
        const cols = PG_AGENDA.map(g => `<div class="pg-ag-col">
            <h4>${escM(g.t)}</h4>
            ${g.items.map(([k,label]) => `<label class="pg-ag-item"><input type="checkbox" data-pgag="${k}"${a[k]?' checked':''}><span>${escM(label)}</span></label>`).join('')}
        </div>`).join('');
        const custom = (rec.custom || []);
        const customHtml = `<div class="pg-ag-col">
            <h4>Személyre szabott</h4>
            ${custom.map((c,i) => `<label class="pg-ag-item"><input type="checkbox" data-pgcust="${i}"${c.d?' checked':''}><span>${escM(c.t||'')}</span><button class="pg-x" data-pgcustdel="${i}" title="Törlés">×</button></label>`).join('')}
            <div class="pg-ag-add"><input type="text" id="pgCustInp" placeholder="Saját napirendi pont…" maxlength="200"><button class="pg-ag-addbtn" id="pgCustAdd">+</button></div>
        </div>`;
        return `<div class="pg-agenda">${cols}${customHtml}</div>`;
    }

    // Az "Előző PG Highlight" nem kézi másolás: az ugyanazzal a munkatárssal
    // tartott, dátum szerint közvetlenül megelőző PG jegyzetét hozza be.
    function pgPrevHighlight(rec){
        const prev = pgRecs
            .filter(r => r.type === 'szemelyes' && r.mtUid === rec.mtUid && r.leaderUid === rec.leaderUid
                      && r.id !== rec.id && String(r.date||'') <= String(rec.date||''))
            .sort((a,b) => String(b.date||'').localeCompare(String(a.date||'')))[0];
        if(!prev) return null;
        const ak = pgAkciokOf(prev.id);
        return { rec: prev, ak };
    }

    function pgPersonalEditHtml(rec){
        const emps = pgEmployees();
        const prev = pgPrevHighlight(rec);
        const ak = pgAkciokOf(rec.id);
        const prevAkHtml = prev && prev.ak.length
            ? `<ul class="pg-prev-ak">${prev.ak.map(a => `<li class="${a.done?'done':''}"><span class="pg-prev-mark">${a.done?'✓':'○'}</span>${escM(a.text||'')}</li>`).join('')}</ul>`
            : '';
        return `<section class="card pg-edit">
            <div class="card-head">
                <button class="pg-back" id="pgBack">← Vissza</button>
                <h2>${escM(rec.mtName || pgEmpName(rec.mtUid))} – ${escM(pgDateLabel(rec.date))}</h2>
                <span class="pg-saved" id="pgSaved"></span>
            </div>
            <div class="card-body">
                <div class="pg-meta">
                    <label>Munkatárs${emps.length ? `<select class="pg-inp" data-pgf="mtUid">${emps.map(e => `<option value="${escM(e.uid)}"${e.uid===rec.mtUid?' selected':''}>${escM(e.name||e.email)}</option>`).join('')}</select>` : `<input class="pg-inp" value="${escM(rec.mtName||'')}" disabled>`}</label>
                    <label>Dátum<input type="date" class="pg-inp" data-pgf="date" value="${escM(rec.date||'')}"></label>
                    <label>PG típus${pgSel('pgTipus', rec.pgTipus || PG_TIPUS[0], PG_TIPUS)}</label>
                    <label>Progress${pgSel('progress', rec.progress || PG_PROGRESS[0], PG_PROGRESS)}</label>
                </div>

                <h3 class="pg-h3">Napirend</h3>
                ${pgAgendaHtml(rec)}

                ${prev ? `<div class="pg-prev">
                    <div class="pg-prev-head">${pgIc('<path d="m11 17-5-5 5-5"/><path d="m18 17-5-5 5-5"/>')}<span>Előző PG – ${escM(pgDateLabel(prev.rec.date))}</span></div>
                    ${prev.rec.highlight ? `<p class="pg-prev-txt">${escM(prev.rec.highlight)}</p>` : `<p class="pg-prev-txt muted">Nem volt jegyzet.</p>`}
                    ${prevAkHtml}
                </div>` : ''}

                <h3 class="pg-h3">PG Highlight <span class="pg-lock" title="A munkatárs ezt nem látja">${pgIc('<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>')} csak te látod</span></h3>
                <textarea class="pg-ta" data-pgf="highlight" rows="5" placeholder="Miről volt szó, mit láttál, mit kell figyelned nála…">${escM(rec.highlight||'')}</textarea>

                <h3 class="pg-h3">Akciótervek <span class="pg-share" title="Ezt a munkatárs megkapja">${pgIc('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5 15.4 17.5M15.4 6.5 8.6 10.5"/>')} a munkatárs megkapja</span></h3>
                <div class="pg-ak-list">${ak.length ? ak.map(pgAkcioRowHtml).join('') : `<div class="pg-empty">Még nincs akcióterv ebből a PG-ből.</div>`}</div>
                ${pgAkcioAddHtml('pgEdit')}

                <div class="pg-edit-foot"><button class="pg-del-rec" id="pgDelRec">PG törlése</button></div>
            </div></section>`;
    }

    // ===== AKCIÓTERVEK =====
    // A Google Tasks fiókonként privát, megosztani nem lehet – ezért az akcióterv
    // a Firestore-ban él (ott látja a vezető és a munkatárs is), és a munkatárs
    // maga teszi ki a SAJÁT Tasks-listájába. A visszaírt taskId jelzi, hogy
    // kikerült már, így nem lesz belőle duplikátum.
    function pgAkcioRowHtml(a){
        const mine = a.mtUid === pgOwnUid();
        const today = pgToday();
        const late = a.due && a.due < today && !a.done;
        const kiadtam = a.leaderUid === pgOwnUid() && a.mtUid !== pgOwnUid();
        const from = kiadtam ? '→ ' + (a.mtName || pgEmpName(a.mtUid) || 'munkatárs')
                   : a.source === 'csendes' ? 'Csendes PG' : a.source === 'bedolgozas' ? (a.fromName || 'Bedolgozás')
                   : a.source === 'vezeto' ? (a.fromName || 'Vezető')
                   : (a.fromName ? `${a.fromName} · Heti PG` : 'Heti PG');
        return `<div class="pg-ak${a.done?' done':''}${late?' late':''}" data-akid="${escM(a.id)}">
            <label class="pg-ak-chk"><input type="checkbox" data-akdone="${escM(a.id)}"${a.done?' checked':''}${mine?'':' disabled'}></label>
            <span class="pg-ak-txt">${escM(a.text||'')}</span>
            <span class="pg-ak-from">${escM(from)}</span>
            <span class="pg-ak-prio ${PG_PRIO_CLASS[a.prio]||'low'}">${escM(a.prio||'Alacsony')}</span>
            <span class="pg-ak-due${late?' late':''}">${a.due ? escM(pgDateLabel(a.due)) : '—'}</span>
            <button class="pg-x" data-akdel="${escM(a.id)}" title="Törlés">×</button>
        </div>`;
    }

    // ---- Akcióterv és feladat: a vezető a munkatársainak is ad feladatot (a Sikerfüzet adatbázisában – a Google
    // Tasks fiókonként privát, oda nem írhatunk másnak). A munkatárs a Feladatok oldalán látja és pipálja ki.
    const fxAkMunkatarsak = () => (window.sfViewAsEmployees || []);
    function fxAkKiadHtml(fixMt){
        const emps = fxAkMunkatarsak(); if(!fixMt && !emps.length) return '';
        return `<div class="pg-ak-add fx-ak-kiad"${fixMt ? ` data-fixmt="${escM(fixMt)}"` : ''}>
            ${fixMt ? '' : `<select class="pg-ak-mt" aria-label="Munkatárs">${emps.map(e => `<option value="${escM(e.uid)}">${escM(e.name || e.email || '')}</option>`).join('')}</select>`}
            <input type="text" class="pg-ak-inp" placeholder="Feladat a munkatársnak…" maxlength="300">
            <select class="pg-ak-psel" aria-label="Prioritás">${PG_PRIOS.map(p => `<option value="${p}"${p === 'Közepes' ? ' selected' : ''}>${p}</option>`).join('')}</select>
            <input type="date" class="pg-ak-dsel" aria-label="Határidő">
            <button type="button" class="btn primary pg-ak-kiadbtn" style="background:var(--blue);color:#fff;border-color:var(--blue);">+ Kiadás</button>
        </div>`;
    }
    async function fxAkKiad(wrap){
        const inp = wrap.querySelector('.pg-ak-inp'), text = inp.value.trim(); if(!text){ inp.focus(); return null; }
        const mtUid = wrap.dataset.fixmt || (wrap.querySelector('.pg-ak-mt') || {}).value; if(!mtUid) return null;
        const emp = fxAkMunkatarsak().find(e => e.uid === mtUid) || {};
        const most = new Date().toISOString();
        const a = { mtUid, mtName: emp.name || emp.email || '', text, prio: wrap.querySelector('.pg-ak-psel').value, due: wrap.querySelector('.pg-ak-dsel').value,
                    source: 'vezeto', fromPgId: '', fromName: pgOwnName(), leaderUid: pgOwnUid(), leaderName: pgOwnName(),
                    done: false, taskId: '', created: most, updated: most };
        const gomb = wrap.querySelector('.pg-ak-kiadbtn'); gomb.disabled = true;
        try { a.id = isConfigured ? await addAkcio(a) : 'local-' + Date.now(); }
        catch(e){ gomb.disabled = false; alert('Nem sikerült kiadni a feladatot: ' + (e.message || e)); return null; }
        pgAkciok.push(a);
        return a;
    }
    function fxAkKiadBekot(gyoker, utana){
        gyoker.querySelectorAll('.fx-ak-kiad').forEach(w => {
            const indit = async () => { if(await fxAkKiad(w)) utana(); };
            w.querySelector('.pg-ak-kiadbtn').addEventListener('click', indit);
            w.querySelector('.pg-ak-inp').addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); indit(); } });
        });
    }
    function pgAkcioAddHtml(scope){
        return `<div class="pg-ak-add" data-akscope="${scope}">
            <input type="text" class="pg-ak-inp" placeholder="Új akcióterv…" maxlength="300">
            <select class="pg-ak-psel">${PG_PRIOS.map(p => `<option value="${p}"${p==='Közepes'?' selected':''}>${p}</option>`).join('')}</select>
            <input type="date" class="pg-ak-dsel">
            <button class="btn primary pg-ak-addbtn" style="background:var(--blue);color:#fff;border-color:var(--blue);">+ Hozzáad</button>
        </div>`;
    }

    function pgAkcioTabHtml(){
        const all = pgMyAkciok();
        const list = pgAkcioFilter === 'all' ? all
                   : pgAkcioFilter === 'done' ? all.filter(a => a.done)
                   : all.filter(a => !a.done);
        const fb = (v,l) => `<button class="${pgAkcioFilter===v?'active':''}" data-akfilter="${v}">${l}</button>`;
        const openN = all.filter(a => !a.done).length;
        return `<section class="card pg-card">
            <div class="card-head"><h2><span class="icon">${pgIc('<path d="M9 11l3 3L20 6"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>')}</span>Akcióterveim</h2><span class="pg-count">${openN} nyitott · ${all.length-openN} kész</span></div>
            <div class="card-body">
                <div class="pg-filter">${fb('open','Nyitott')}${fb('done','Kész')}${fb('all','Mind')}</div>
                <div class="pg-ak-list">${list.length ? list.map(pgAkcioRowHtml).join('') : `<div class="pg-empty">Nincs ilyen akcióterv.</div>`}</div>
                ${pgAkcioAddHtml('pgTab')}
                <p class="pg-note-txt">A munkatárs a saját Akciótervek fülén látja a neki kiadott feladatokat, és ő pipálja ki őket.</p>
            </div></section>`;
    }

    // ===== CSENDES PG =====
    // Élő adatpanel: amit az app már tud, azt nem kell újra begépelni.
    async function pgLoadLive(){
        const uid = pgOwnUid();
        if(!uid || !isConfigured){ pgLive = { off:true }; return; }
        // a SZEM adatai (pénzügyek, célok) privátak – a Csendes PG nem olvassa őket
        const [tree, karrier] = await Promise.all([
            getStructure(uid).catch(()=>null),
            getKarrierLetra(uid).catch(()=>null),
        ]);
        pgLive = { tree, karrier: karrier || {}, esem: null };
        // jövő hét OVB-s időpontjai a saját naptárból (a Csendes PG oldalsávjához) – a háttérben
        const kezd = pgWeekShift(pgCsendesWeek, 1), tol = pgWeekMonday(kezd), ig = new Date(tol); ig.setDate(ig.getDate() + 7);
        const cel = pgLive;
        Promise.resolve(typeof window.sfEsemenyekKozott === 'function' ? window.sfEsemenyekKozott(tol, ig, true) : null)
            .then(l => { cel.esem = Array.isArray(l) ? l.filter(x => x.tip || /telefon\s*part|\bpg\b/i.test(x.cim)) : []; })
            .catch(() => { cel.esem = []; })
            .finally(() => { if(pgLive === cel && pgTab === 'csendes' && !document.querySelector('#pgMount textarea:focus, #pgMount input:focus')) renderPG(); });
    }
    function pgStrPoints(tree){
        if(!tree || !tree.children) return 0;
        return tree.children.reduce((s,c) => s + (PG_STR_POINTS[c.role] || 0), 0);
    }
    function pgStrCount(tree){ return tree && tree.children ? tree.children.length : 0; }
    // A karrier-létra szintjei és kritériumai (korábban a Struktúra oldal paneljéből; a Karrierterv is ezt használja).
    const KARRIER_TIERS = [
        { tier:'base', title:'Tevékenység megkezdéséhez szükséges', reqs:['Pénzügyi tanácsadási alapoktatás',
            'Komplett munkatársi anyag alapján OVB és MNB regisztráció, biztosításközvetítői igazolvány kiállítása',
            'Vállalkozás (számlaképesség)', 'Felügyeleti hatósági vizsga vagy egyéb jogszabályi előírásnak megfelelő végzettség'] },
        { tier:'rep1', title:'Reprezentáns I', reqs:['Tevékenység kezdete'] },
        { tier:'rep2', title:'Reprezentáns II', reqs:['500 ES saját termelés'] },
        { tier:'rep3', title:'Reprezentáns III', reqs:['2 000 ES saját termelés'] },
        { tier:'fiok', title:'Fiókvezető', reqs:['1 600 ES saját termelés, 3 Reprezentáns II (negyedéven át aktív)', 'Mérés: 3 000 ES/negyedév – a kinevezés előtti 3 hónap', 'A mérés kezdetéig meg kell lennie a többi feltételnek'] },
        { tier:'bl', title:'Területi vezető (BL)', reqs:['2 400 ES egyéni termelés', 'Mérés: 5 000 ES/negyedév, két negyedéven át – a kinevezés előtti 6 hónap', 'A mérés kezdetéig meg kell lennie a többi feltételnek', 'Aktív státusz: 3 000 ES/negyedév'] },
    ];
    function pgKarrierTiers(){ return KARRIER_TIERS; }
    function pgNextTier(karrier){
        const tiers = pgKarrierTiers();
        return tiers.find(t => !karrier['done_' + t.tier]) || null;
    }
    function pgLiveHtml(){
        if(!pgLive) return `<div class="card pg-loading">Élő adatok betöltése…</div>`;
        const uid = pgOwnUid();
        const clients = (window.sfAllClients || []).filter(c => c.ownerUid === uid);
        const ugyfel = clients.filter(c => !c.mt), mtj = clients.filter(c => c.mt);
        const aktiv = ugyfel.filter(c => c.status && !regIsClosed(c.status) && c.status !== 'Inaktív' && c.status !== 'Archív').length;
        const nextWeek = pgWeekShift(pgCsendesWeek, 1);
        const pgThis = pgRecs.filter(r => r.type==='szemelyes' && r.leaderUid===uid && pgWeekOfDate(r.date)===pgCsendesWeek).length;
        const pgNext = pgRecs.filter(r => r.type==='szemelyes' && r.leaderUid===uid && pgWeekOfDate(r.date)===nextWeek).length;

        const k = pgLive.karrier || {};
        const nt = pgNextTier(k);
        const karrierHtml = nt
            ? `<div class="pg-live-target">${escM(nt.title)}${k[nt.tier] ? `<span class="pg-live-date">cél: ${escM(pgDateLabel(k[nt.tier]))}</span>` : ''}</div>
               ${nt.reqs.length ? `<ul class="pg-live-reqs">${nt.reqs.map(r => `<li>${escM(r)}</li>`).join('')}</ul>` : ''}`
            : `<div class="pg-live-target">Minden szint megvan 🎉</div>`;

        // Költségvetés: az aktuális hónap sora a Pénzügyek oldalról.
        const mon = pgWeekMonday(pgCsendesWeek);
        const py = mon.getFullYear(), pm = mon.getMonth();
        const pr = pgLive.penz && pgLive.penz.months && pgLive.penz.months[String(py)] ? (pgLive.penz.months[String(py)][pm] || {}) : {};
        const ft = n => (n == null || n === '') ? '—' : new Intl.NumberFormat('hu-HU').format(Math.round(n)) + ' Ft';
        const megmaradt = (pr.bev != null && pr.kolt != null) ? pr.bev - pr.kolt : null;

        // A vízió a Célok oldalról jön – itt csak emlékeztető, nem szerkeszthető.
        const viz = (pgLive.celok && pgLive.celok.vizio) || {};
        const vizFilled = PG_VIZIO.filter(([k]) => (viz[k]||'').trim());
        const vizioHtml = vizFilled.length
            ? `<ul class="pg-live-vizio">${vizFilled.map(([k,label]) =>
                `<li><b>${escM(label)}</b>${escM(viz[k])}</li>`).join('')}</ul>`
            : `<div class="pg-live-none">Még nincs kitöltve – a Célok oldalon írhatod meg.</div>`;

        const box = (title, page, body) => `<div class="pg-live-box">
            <div class="pg-live-head"><span>${escM(title)}</span><a class="link" href="#" data-pggo="${page}">megnyitás →</a></div>
            ${body}</div>`;

        return `<div class="pg-live">
            ${box('1. Ügyfelek', 'ugyfelek', `<div class="pg-live-nums">
                <span><b>${ugyfel.length}</b>ügyfél</span><span><b>${aktiv}</b>folyamatban</span><span><b>${mtj.length}</b>MT-jelölt</span></div>`)}
            ${box('2–3. Struktúra', 'struktura', `<div class="pg-live-nums">
                <span><b>${pgStrCount(pgLive.tree)}</b>első szint</span><span><b>${pgStrPoints(pgLive.tree)}</b>struktúra pont</span><span><b>${pgThis}/${pgNext}</b>PG e héten / jövő héten</span></div>`)}
            ${box('5. Következő karrierpozíció', 'struktura', karrierHtml)}
        </div>`;
    }

    // ===== CSENDES PG – vezetett, lépésenkénti nézet =====
    // Hét lépés, egyszerre egy kérdés. A számokat az app hozza (Havi terv, ügyfelek, struktúra, karrier),
    // csak azt kell leírni, amit a számok nem mondanak el; koppintható címkék, és lépésenként akcióterv.
    // A végén a hét 3 vállalása akciótervvé válik. Tárolás: a heti rekord csendes{} mezőjében
    // (a régi mezőnevek maradnak: ugyfelAkt, ugyfelKov, pgAkt, pgKov, strFeladat, koltsegvetes, ertekeles, evesAllas, otletek).
    const CS_LEPES = [
        { k:'ert', t:'Értékelés', q:'Hogy ment a hét?', al:'A számok a Havi tervből jönnek – csak azt írd le, amit a számok nem mondanak el.',
          m:[['ertekeles','Mi segített, mi akadt el?'],['evesAllas','Éves terv állása']], ch:['Megvolt a heti cél','Jó telefonparty','Sok lemondás','Kevés elemzés-időpont','Ajánlás-kérés elmaradt','Kevés idő','Betegség / szabadság'] },
        { k:'ugy', t:'Ügyfelek', q:'Kikkel haladsz, és kik jönnek jövő héten?', al:'Gondold végig a folyamatban lévő ügyfeleidet: kinél mi a következő lépés?',
          m:[['ugyfelAkt','Aktuális hét'],['ugyfelKov','Következő hét']], ch:['Kiértékelő telefon kell','Ajánlást kérni','Szerviz esedékes','Elakadt ügyfél','Új TA-időpont kell','Lezárandó ügyfél'] },
        { k:'str', t:'Struktúra & PG-k', q:'Kivel tartasz PG-t, mire van szüksége a csapatnak?', al:'Az első szinted és a PG-id a Struktúrából és a Személyes PG-kből.',
          m:[['pgAkt','Aktuális heti PG-k'],['pgKov','Következő heti PG-k'],['strFeladat','Feladatok a struktúrához']], ch:['Új munkatárs-jelölt','Felvételi időpont kell','Bedolgozás','Valaki lemaradt','Elismerés jár valakinek','Karrierterv-beszélgetés (PG2)'] },
        { k:'kar', t:'Karrier', q:'Mit teszel a héten a következő szintért?', al:'A következő pozíció feltételei a Karrier-létráról; a részletes terv a Karrierterv oldalon.',
          m:[['karrier','Mit teszel érte a héten?']], ch:['Termelés a terv szerint','Lemaradtam a tervtől','Struktúra-építés kell','Képzés / vizsga esedékes'] },
        { k:'penz', t:'Pénz', q:'Rendben van a havi költségvetés?', al:'A pénzügyeid privátak – itt csak a megjegyzésed szerepel.',
          m:[['koltsegvetes','Megjegyzés a hónaphoz']], ch:['Költségvetésen belül','Túlköltés','Nagyobb kiadás jön','Megtakarítás megvolt'] },
        { k:'otl', t:'Ötletek', q:'Mi jutott eszedbe a héten?', al:'Bármi: új ügyfélkör, rendezvény, jobb módszer – ne vesszen el.',
          m:[['otletek','']], ch:[] },
        { k:'vall', t:'A hét 3 vállalása', q:'Mi az a 3 dolog, amit jövő héten biztosan megcsinálsz?', al:'Ezekből akcióterv lesz – a Feladatoknál és a Sikerfüzeten is látod őket.', m:[], ch:[] },
    ];
    const csLepesMost = {};               // hét → lépés index (csak ebben a munkamenetben)
    let csIdoKezd = Date.now(), csIdoHet = '', csIdoTimer = null;
    const csC = () => { const r = pgMyCsendes(pgCsendesWeek); return (r && r.csendes) || {}; };
    const csVanBenne = (c, l) => l.m.some(([k]) => String(c[k] || '').trim()) || ((c.ch || {})[l.k] || []).length > 0
        || (l.k === 'vall' && (c.vall || []).some(v => v && String(v.t || '').trim()));
    function csSorozat(){
        // egymást követő hetek (a mostaniból vagy az előzőből visszafelé), amikor volt Csendes PG
        const van = w => { const r = pgMyCsendes(w), c = (r && r.csendes) || {}; return !!(c.kesz || CS_LEPES.some(l => csVanBenne(c, l))); };
        let w = isoWeekKey(new Date()), n = 0;
        if(!van(w)) w = pgWeekShift(w, -1);
        while(n < 104 && van(w)){ n++; w = pgWeekShift(w, -1); }
        return n;
    }
    function csSzamokHtml(){
        const h = typeof window.sfHaviHetSzamok === 'function' ? window.sfHaviHetSzamok(pgWeekMonday(pgCsendesWeek)) : null;
        if(!h) return '';
        const mut = [[0,'Kontakt'],[2,'Elemzés'],[4,'Tanácsadás'],[6,'ES']];
        if(!mut.some(([i]) => h.cel[i] || h.van[i])) return `<p class="cs-ures">A Havi tervben erre a hétre még nincs szám – a „Számok felvitele” gombbal töltheted ki.</p>`;
        return `<div class="cs-szamok">${mut.map(([i, n]) => { const c = h.cel[i], v = h.van[i], p = c ? Math.min(100, Math.round(v / c * 100)) : (v ? 100 : 0);
            return `<div class="cs-szam${c && v >= c ? ' jo' : c && p < 60 ? ' gy' : ''}"><small>${n}</small><b>${Math.round(v)}${c ? ` <em>/ ${Math.round(c)}</em>` : ''}</b><div class="cs-m"><i style="width:${p}%"></i></div></div>`; }).join('')}</div>`;
    }
    function csAdatHtml(l){
        const uid = pgOwnUid();
        const sz = (n, t) => `<div class="cs-szam"><small>${t}</small><b>${n}</b></div>`;
        if(l.k === 'ert') return csSzamokHtml();
        if(l.k === 'ugy'){
            const cl = (window.sfAllClients || []).filter(c => c.ownerUid === uid && !c.mt);
            const st = s => cl.filter(c => regStatusNorm(c.status) === s).length;
            const fo = cl.filter(c => c.status && !regIsClosed(c.status) && c.status !== 'Inaktív' && c.status !== 'Archív').length;
            return `<div class="cs-szamok">${sz(fo, 'Folyamatban')}${sz(st('Elemzés'), 'Elemzésben')}${sz(st('Tanácsadás'), 'Tanácsadáson')}${sz(st('Szerviz'), 'Szervizen')}</div>`;
        }
        if(l.k === 'str'){
            if(!pgLive || pgLive.off) return '';
            const nw = pgWeekShift(pgCsendesWeek, 1);
            const pgDb = w => pgRecs.filter(r => r.type === 'szemelyes' && r.leaderUid === uid && pgWeekOfDate(r.date) === w).length;
            return `<div class="cs-szamok">${sz(pgStrCount(pgLive.tree), 'Első szint')}${sz(pgStrPoints(pgLive.tree), 'Struktúra pont')}${sz(pgDb(pgCsendesWeek), 'PG e héten')}${sz(pgDb(nw), 'PG jövő héten')}</div>`;
        }
        if(l.k === 'kar'){
            if(!pgLive || pgLive.off) return '';
            const k = pgLive.karrier || {}, nt = pgNextTier(k);
            return `<div class="cs-kar">${nt ? `<b>Következő: ${escM(nt.title)}</b>${k[nt.tier] ? `<span>cél: ${escM(pgDateLabel(k[nt.tier]))}</span>` : ''}
                ${nt.reqs.length ? `<ul>${nt.reqs.map(r => `<li>${escM(r)}</li>`).join('')}</ul>` : ''}` : '<b>Minden szint megvan 🎉</b>'}
                <a class="link" href="#" data-pggo="karrierterv">Karrierterv megnyitása →</a></div>`;
        }
        return '';
    }
    function csVallHtml(c, rec){
        const v = (c.vall || []).slice(); while(v.length < 3) v.push({ t: '', due: '' });
        const ak = rec ? pgAkciokOf(rec.id) : [];
        return `<div class="cs-vall">${v.slice(0, 3).map((x, i) => `<div class="cs-v${x.akId ? ' kesz' : ''}"><i>${i + 1}</i>
                <input type="text" data-csvall="${i}" value="${escM(x.t || '')}" placeholder="${['pl. 4 elemzés-időpont a szerdai telefonpartyn', 'pl. PG Rolanddal – a karrierterve', 'pl. 2 ajánlás kérése a szervizeken'][i]}" maxlength="200"${x.akId ? ' disabled' : ''}>
                <input type="date" data-csvalld="${i}" value="${escM(x.due || '')}" aria-label="Határidő"${x.akId ? ' disabled' : ''}>
                ${x.akId ? '<span class="cs-v-ok">✓ akcióterv</span>' : ''}</div>`).join('')}</div>
            ${ak.length ? `<h4 class="cs-h4">A hét akciótervei</h4><div class="pg-ak-list">${ak.map(pgAkcioRowHtml).join('')}</div>` : ''}`;
    }
    function pgCsendesHtml(){
        const rec = pgMyCsendes(pgCsendesWeek), c = (rec && rec.csendes) || {};
        const thisWeek = isoWeekKey(new Date());
        if(csIdoHet !== pgCsendesWeek){ csIdoHet = pgCsendesWeek; csIdoKezd = Date.now(); }
        let li = csLepesMost[pgCsendesWeek];
        if(li == null){ li = c.kesz ? CS_LEPES.length - 1 : Math.max(0, CS_LEPES.findIndex(l => !csVanBenne(c, l))); csLepesMost[pgCsendesWeek] = li; }
        const l = CS_LEPES[li], ch = (c.ch || {})[l.k] || [], sajatCh = ch.filter(x => !l.ch.includes(x));
        const sor = csSorozat(), kesz = !!c.kesz;
        const lista = CS_LEPES.map((x, i) => `<li class="${i === li ? 'most' : csVanBenne(c, x) ? 'kesz' : ''}" data-csl="${i}"><i>${csVanBenne(c, x) && i !== li ? '✓' : i + 1}</i>${escM(x.t)}${i === li ? '<small>most</small>' : ''}</li>`).join('');
        const mezok = l.m.map(([k, cim]) => `<label class="cs-mezo">${cim ? `<span>${escM(cim)}</span>` : ''}<textarea class="pg-ta" data-pgcs="${k}" rows="${l.m.length > 1 ? 2 : 3}" placeholder="…">${escM(c[k] || '')}</textarea></label>`).join('');
        const chipek = l.ch.length || sajatCh.length ? `<div class="cs-cimke">Mi igaz a hétre? <span>– koppints rá, vagy add hozzá a sajátodat</span></div>
            <div class="cs-chipek">${l.ch.concat(sajatCh).map(x => `<button type="button" class="cs-chip${ch.includes(x) ? ' on' : ''}" data-cschip="${escM(x)}">${escM(x)}</button>`).join('')}<button type="button" class="cs-chip plusz" data-cssajat>+ saját</button></div>` : '';
        const kov = CS_LEPES[li + 1];
        const nav = `<div class="cs-lab">${li > 0 ? `<button type="button" class="cs-gomb" data-csl="${li - 1}">‹ Vissza</button>` : '<span></span>'}
            <span class="pg-saved" id="pgSaved"></span>
            ${kov ? `<button type="button" class="cs-gomb fo" data-csl="${li + 1}">Tovább: ${escM(kov.t)} ›</button>`
                  : `<button type="button" class="cs-gomb fo" data-cskesz>${kesz ? 'Újra lezárom ✓' : 'Kész a heti PG ✓'}</button>`}</div>`;
        // oldalsáv: jövő heti naptár + a miértem
        const k = (pgLive && pgLive.karrier) || {}, terv = k.terv || {};
        const miert = String(terv.miert || '').trim() || (PG_MIERT_FIELDS.map(([f]) => String((k.miert || {})[f] || '').trim()).find(Boolean) || '');
        const esem = (pgLive && Array.isArray(pgLive.esem)) ? pgLive.esem : null;
        const NAP = ['V','H','K','Sze','Cs','P','Szo'];
        const esemHtml = esem === null ? '<p class="cs-ures">A naptár betöltése…</p>' : esem.length
            ? esem.slice(0, 9).map(x => `<div class="cs-esem"><time>${NAP[x.nap.getDay()]} ${x.egesz ? '' : String(x.nap.getHours()).padStart(2, '0') + ':' + String(x.nap.getMinutes()).padStart(2, '0')}</time><span>${escM(String(x.cim).replace(/^[✅❌]\s*/, '').replace(/\s*\((E|TA|SZ|F1|F2)\).*$/, ''))}</span>${x.tip ? `<em class="t-${escM(x.tip)}">${escM(x.tip)}</em>` : ''}</div>`).join('')
            : '<p class="cs-ures">Nincs OVB-s időpont a jövő hétre a naptárban.</p>';
        const perc = Math.floor((Date.now() - csIdoKezd) / 1000);
        return `<div class="cs">
            ${sfLapFej('Csendes PG', `${escM(pgWeekLabel(pgCsendesWeek))} · heti 15 perc önmagaddal`, `<div class="cs-fej-j">${sor ? `<span class="cs-pill tuz" title="Ennyi egymást követő héten volt Csendes PG-d">🔥 ${sor} hete egymás után</span>` : ''}${kesz ? '<span class="cs-pill ok">✓ A hét PG-je kész</span>' : ''}
                    <div class="pg-week"><button data-pgweek="-1" title="Előző hét">‹</button><span>KW ${escM(String(pgCsendesWeek).split('-W')[1] || '')}</span><button data-pgweek="1" title="Következő hét">›</button>
                    ${pgCsendesWeek !== thisWeek ? `<button class="pg-week-now" data-pgweek="0">Aktuális hét</button>` : ''}</div></div>`)}
            <div class="cs-lay">
                <aside class="card cs-k"><ul class="cs-lepes">${lista}</ul>
                    <div class="cs-ido">Eltelt idő<b id="csIdo">${Math.floor(perc / 60)}:${String(perc % 60).padStart(2, '0')}</b><div class="cs-ido-sav"><i id="csIdoSav" style="width:${Math.min(100, perc / 9)}%"></i></div><small>cél: kb. 15 perc</small></div></aside>
                <section class="card cs-k cs-fo">
                    <div class="cs-lsz">${li + 1} / ${CS_LEPES.length} · ${escM(l.t)}</div>
                    <h2>${escM(l.q)}</h2><p class="cs-al">${escM(l.al)}</p>
                    ${csAdatHtml(l)}
                    ${l.k === 'vall' ? csVallHtml(c, rec) : `${chipek}${mezok}
                        <details class="cs-akc"><summary>＋ Akcióterv ebből a témából</summary>${pgAkcioAddHtml('pgCs')}</details>`}
                    ${nav}
                </section>
                <aside class="card cs-k cs-oldal"><h3>Jövő héten a naptárban</h3>${esemHtml}
                    ${miert ? `<div class="cs-miert"><b>Miért csinálom?</b>„${escM(miert)}”<a class="link cs-miert-gomb" href="#" data-csmiert>Mind a 8 kérdés ✎</a></div>` : `<div class="cs-miert ures"><b>Miért csinálom?</b>Még nincs megírva. <a class="link cs-miert-gomb" href="#" data-csmiert>Megírom ✎</a></div>`}</aside>
            </div></div>`;
    }
    // Csendes PG: lépés, címkék, vállalások, lezárás
    async function csMent(patch){
        const r = await pgEnsureCsendes(); if(!r) return null;
        const csendes = Object.assign({}, r.csendes || {}, typeof patch === 'function' ? patch(r.csendes || {}) : patch);
        await pgPersist(r, { csendes }); return r;
    }
    function csBekot(m){
        const q = sel => [...m.querySelectorAll(sel)];
        q('[data-csl]').forEach(b => b.addEventListener('click', () => { csLepesMost[pgCsendesWeek] = +b.dataset.csl; renderPG(); window.scrollTo({ top: 0, behavior: 'smooth' }); }));
        const li = csLepesMost[pgCsendesWeek] || 0, lk = CS_LEPES[li] && CS_LEPES[li].k;
        q('[data-cschip]').forEach(b => b.addEventListener('click', async () => {
            const x = b.dataset.cschip; b.classList.toggle('on');
            await csMent(c => { const ch = Object.assign({}, c.ch || {}), l = (ch[lk] || []).slice(), i = l.indexOf(x); if(i >= 0) l.splice(i, 1); else l.push(x); ch[lk] = l; return { ch }; });
            renderPG();
        }));
        q('[data-cssajat]').forEach(b => b.addEventListener('click', async () => {
            const x = (prompt('Saját címke:') || '').trim().slice(0, 60); if(!x) return;
            await csMent(c => { const ch = Object.assign({}, c.ch || {}), l = (ch[lk] || []).slice(); if(!l.includes(x)) l.push(x); ch[lk] = l; return { ch }; });
            renderPG();
        }));
        const vallMent = (i, kulcs, ert) => pgDebounce('csv' + i + kulcs, () => csMent(c => { const v = (c.vall || []).slice(); while(v.length < 3) v.push({ t: '', due: '' }); v[i] = Object.assign({}, v[i], { [kulcs]: ert }); return { vall: v }; }));
        q('[data-csvall]').forEach(inp => inp.addEventListener('input', () => vallMent(+inp.dataset.csvall, 't', inp.value)));
        q('[data-csvalld]').forEach(inp => inp.addEventListener('change', () => vallMent(+inp.dataset.csvalld, 'due', inp.value)));
        q('[data-cskesz]').forEach(b => b.addEventListener('click', async () => {
            b.disabled = true;
            // a beírt mezők mentése előbb (ne vesszen el a még várakozó gépelés)
            const v = q('[data-csvall]').map(inp => ({ t: inp.value.trim(), due: (m.querySelector(`[data-csvalld="${inp.dataset.csvall}"]`) || {}).value || '' }));
            const r = await pgEnsureCsendes(); if(!r){ b.disabled = false; return; }
            const regi = (r.csendes && r.csendes.vall) || [];
            const uj = [];
            for(let i = 0; i < 3; i++){
                const x = Object.assign({}, regi[i] || {}, v[i] && !(regi[i] && regi[i].akId) ? v[i] : {});
                if(x.t && !x.akId){
                    const a = { mtUid: pgOwnUid(), mtName: pgOwnName(), text: x.t, prio: 'Magas', due: x.due || '', source: 'csendes', fromPgId: r.id, fromName: '',
                        leaderUid: pgOwnUid(), leaderName: pgOwnName(), done: false, taskId: '', created: new Date().toISOString(), updated: new Date().toISOString() };
                    try { a.id = isConfigured ? await addAkcio(a) : 'local-' + Date.now() + i; pgAkciok.push(a); x.akId = a.id; }
                    catch(e){ alert('Nem sikerült akciótervet létrehozni: ' + (e.message || e)); }
                }
                uj.push(x);
            }
            const ido = Math.round((Date.now() - csIdoKezd) / 1000) + (+(r.csendes || {}).ido || 0);
            await pgPersist(r, { csendes: Object.assign({}, r.csendes || {}, { vall: uj, kesz: new Date().toISOString(), ido }) });
            csIdoKezd = Date.now();
            renderPG(); pgFlash('A heti PG kész – szép munka! 🎉');
        }));
        // időmérő (csak amíg a Csendes PG látszik)
        clearInterval(csIdoTimer);
        csIdoTimer = setInterval(() => {
            const el = document.getElementById('csIdo'); if(!el){ clearInterval(csIdoTimer); return; }
            const s = Math.floor((Date.now() - csIdoKezd) / 1000); el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
            const sav = document.getElementById('csIdoSav'); if(sav) sav.style.width = Math.min(100, s / 9) + '%';
        }, 1000);
    }

    // ===== RENDER + MENTÉS =====
    function pgFlash(msg){
        const el = document.getElementById('pgSaved'); if(!el) return;
        el.textContent = msg || 'Mentve';
        el.classList.add('on');
        clearTimeout(el._t);
        el._t = setTimeout(() => el.classList.remove('on'), 1600);
    }
    const pgDebounced = {};
    function pgDebounce(key, fn, ms){
        clearTimeout(pgDebounced[key]);
        pgDebounced[key] = setTimeout(fn, ms == null ? 600 : ms);
    }
    async function pgPersist(rec, patch){
        Object.assign(rec, patch);
        rec.updated = new Date().toISOString();
        if(!isConfigured) return;
        try { await savePG(rec.id, Object.assign({}, patch, { updated: rec.updated })); pgFlash(); }
        catch(e){ console.warn('PG mentése sikertelen:', e); pgFlash('Mentés sikertelen'); }
    }
    // A heti Csendes PG rekord csak akkor jön létre, amikor tényleg írsz bele –
    // így nem keletkezik üres bejegyzés minden meglátogatott hétre. Ha két mező
    // mentése egyszerre indul, mindkettő ugyanarra a létrehozásra vár, különben
    // két rekord keletkezne ugyanarra a hétre.
    const pgCsendesPending = {};
    async function pgEnsureCsendes(){
        const week = pgCsendesWeek;
        const found = pgMyCsendes(week);
        if(found) return found;
        if(pgCsendesPending[week]) return pgCsendesPending[week];
        pgCsendesPending[week] = (async () => {
            const mon = pgWeekMonday(week);
            const rec = {
                type:'csendes', mtUid: pgOwnUid(), mtName: pgOwnName(),
                leaderUid: pgOwnUid(), leaderName: pgOwnName(),
                week, date: mon.toISOString().substring(0,10),
                csendes:{}, created: new Date().toISOString(), updated: new Date().toISOString(),
            };
            if(isConfigured){
                try { rec.id = await addPG(rec); } catch(e){ console.warn('Csendes PG létrehozása sikertelen:', e); return null; }
            } else { rec.id = 'local-' + Date.now(); }
            pgRecs.push(rec);
            return rec;
        })();
        try { return await pgCsendesPending[week]; }
        finally { delete pgCsendesPending[week]; }
    }

    function renderPG(){
        const m = document.getElementById('pgMount'); if(!m) return;
        if(pgTab === 'szemelyes'){
            const rec = pgOpenId ? pgRecs.find(r => r.id === pgOpenId) : null;
            m.innerHTML = rec ? pgPersonalEditHtml(rec) : pgPersonalListHtml();
        } else if(pgTab === 'bed'){
            m.innerHTML = bedSablon ? (bedOpen ? bedReszletHtml(bedOpen) : bedListaHtml()) : sfVaz();
            wireBed(m);
        } else if(pgTab === 'csendes'){
            m.innerHTML = pgCsendesHtml();
        } else {
            m.innerHTML = pgAkcioTabHtml();
        }
        // A fülsor jelvénye (nyitott akciótervek) a listával együtt változik.
        const badge = document.querySelector('.pg-tabs [data-pgtab="akcio"]');
        if(badge){
            const n = pgMyAkciok().filter(a => !a.done).length;
            badge.innerHTML = 'Akciótervek' + (n ? ` <span class="pg-badge">${n}</span>` : '');
        }
        wirePGPage();
    }

    // ---- akciótervek ----
    async function pgAddAkcio(scope){
        const wrap = document.querySelector(`.pg-ak-add[data-akscope="${scope}"]`); if(!wrap) return;
        const inp = wrap.querySelector('.pg-ak-inp');
        const text = inp.value.trim(); if(!text) return;
        const prio = wrap.querySelector('.pg-ak-psel').value;
        const due = wrap.querySelector('.pg-ak-dsel').value;

        // A leaderUid mindig az, aki az akciótervet kiadja (Csendes PG-nél
        // saját magad) – ezen szűr a vezetői lekérdezés és a Firestore-szabály.
        let mtUid = pgOwnUid(), mtName = pgOwnName(), source = 'csendes', fromPgId = '', fromName = '';
        if(scope === 'pgEdit'){
            const rec = pgRecs.find(r => r.id === pgOpenId); if(!rec) return;
            mtUid = rec.mtUid; mtName = rec.mtName || pgEmpName(rec.mtUid);
            source = 'szemelyes'; fromPgId = rec.id; fromName = pgOwnName();
        } else if(scope === 'pgCs'){
            const rec = await pgEnsureCsendes(); if(!rec) return;
            fromPgId = rec.id;
        }
        const a = { mtUid, mtName, text, prio, due, source, fromPgId, fromName,
                    leaderUid: pgOwnUid(), leaderName: pgOwnName(),
                    done:false, taskId:'', created:new Date().toISOString(), updated:new Date().toISOString() };
        if(isConfigured){
            try { a.id = await addAkcio(a); } catch(e){ alert('Nem sikerült menteni az akciótervet: ' + (e.message||e)); return; }
        } else { a.id = 'local-' + Date.now(); }
        pgAkciok.push(a);
        renderPG();
        const ni = document.querySelector(`.pg-ak-add[data-akscope="${scope}"] .pg-ak-inp`);
        if(ni) ni.focus();
    }
    async function pgToggleAkcio(id, done){
        const a = pgAkciok.find(x => x.id === id); if(!a) return;
        a.done = done; a.doneAt = done ? pgToday() : '';
        if(isConfigured){
            try { await saveAkcio(id, { done, doneAt: a.doneAt, updated: new Date().toISOString() }); }
            catch(e){ console.warn('Akcióterv mentése sikertelen:', e); }
        }
        // Ha már kikerült a Google Tasks-ba, ott is pipáljuk – különben két
        // helyen kellene ugyanazt lekövetni. Ha nem megy, az akcióterv attól
        // még átállt, ezért csak figyelmeztetünk.
        if(a.taskId && pgListId){
            try {
                const t = pgTasks.find(x => x.id === a.taskId);
                const meta = t ? pgMeta(t) : {};
                meta.done = done;
                await tasksFetch(`/lists/${pgListId}/tasks/${a.taskId}`, { method:'PATCH', body: JSON.stringify({ notes: JSON.stringify(meta) }) }, false);
                if(t) t.notes = JSON.stringify(meta);
                if(document.getElementById('railFeladatokMount')) renderRailFeladatok();
            } catch(e){ console.warn('A Google Task frissítése sikertelen:', e); }
        }
        renderPG();
    }
    async function pgDelAkcio(id){
        if(!confirm('Biztosan törlöd ezt az akciótervet?')) return;
        if(isConfigured){ try { await deleteAkcio(id); } catch(e){ alert('Nem sikerült törölni: ' + (e.message||e)); return; } }
        pgAkciok = pgAkciok.filter(a => a.id !== id);
        renderPG();
    }
    async function pgPushAkcio(id){
        const a = pgAkciok.find(x => x.id === id); if(!a || a.taskId) return;
        try {
            await ensurePGList(true);
            const meta = { p: a.prio || 'Alacsony', type:'szemelyes', done: !!a.done, note:'', created: pgToday(), akcioId: a.id };
            const body = { title: a.text, notes: JSON.stringify(meta) };
            if(a.due) body.due = a.due + 'T00:00:00.000Z';
            const t = await tasksFetch(`/lists/${pgListId}/tasks`, { method:'POST', body: JSON.stringify(body) }, true);
            a.taskId = t.id;
            if(isConfigured) await saveAkcio(id, { taskId: t.id, updated: new Date().toISOString() });
            await loadAllTasks(true);
            renderPG();
            if(document.getElementById('railFeladatokMount')) renderRailFeladatok();
        } catch(e){ alert('Nem sikerült kitenni a Google Tasks-ba: ' + (e.message || e)); }
    }

    // „Miért akarom a következő pozíciót?” – a 8 kérdés (karrier_letra/{uid}.miert), a Csendes PG oldalsávjából szerkeszthető
    function pgMiertAblak(){
        const uid = pgOwnUid(); if(!uid) return;
        const m = Object.assign({}, ((pgLive && pgLive.karrier) || {}).miert || {});
        const ov = document.createElement('div'); ov.className = 'modal-overlay';
        ov.innerHTML = `<div class="modal kt2-modal szeles" role="dialog" aria-modal="true"><div class="modal-head">Miért akarom a következő pozíciót?</div>
            <div class="modal-body"><p class="kt2-ures" style="margin:0 0 12px">Egyszer írod meg a célpozícióhoz – a Csendes PG oldalsávjában emlékeztetőül látod.</p>
                <div class="karrier-miert-grid">${PG_MIERT_FIELDS.map(([f, l]) => `<label>${escM(l)}<textarea data-pgmiert="${f}" rows="3" placeholder="…">${escM(m[f] || '')}</textarea></label>`).join('')}</div></div>
            <div class="modal-foot"><span class="kt2-hiba"></span><button class="btn" data-pgmzar>Mégse</button><button class="btn primary" data-pgmment>Mentés</button></div></div>`;
        document.body.appendChild(ov);
        ov.addEventListener('click', async e => {
            if(e.target === ov || e.target.closest('[data-pgmzar]')) return ov.remove();
            const b = e.target.closest('[data-pgmment]'); if(!b) return;
            const uj = {}; ov.querySelectorAll('[data-pgmiert]').forEach(t => { uj[t.dataset.pgmiert] = t.value.trim(); });
            b.disabled = true;
            try {
                if(isConfigured) await saveKarrierLetraMezok(uid, { miert: uj });
                if(pgLive && pgLive.karrier) pgLive.karrier.miert = Object.assign({}, pgLive.karrier.miert || {}, uj);
                ov.remove(); renderPG();
            } catch(err){ b.disabled = false; ov.querySelector('.kt2-hiba').textContent = 'Nem sikerült menteni: ' + (err.message || err); }
        });
        ov.querySelector('textarea')?.focus();
    }

    // ---- események ----
    function wirePGPage(){
        const m = document.getElementById('pgMount'); if(!m) return;
        const q = sel => [...m.querySelectorAll(sel)];

        q('[data-pgtab]').forEach(el => el.addEventListener('click', e => { e.preventDefault(); pgSetTab(el.dataset.pgtab); }));
        q('[data-pggo]').forEach(el => el.addEventListener('click', e => {
            e.preventDefault();
            if(el.dataset.pggo === 'karrierterv'){ window.sfStrFulNyit('kt'); return; }
            const l = document.querySelector(`.nav a[data-page="${el.dataset.pggo}"]`); if(l) l.click();
        }));
        q('[data-csmiert]').forEach(el => el.addEventListener('click', e => { e.preventDefault(); pgMiertAblak(); }));
        q('[data-akfilter]').forEach(b => b.addEventListener('click', () => { pgAkcioFilter = b.dataset.akfilter; renderPG(); }));
        q('[data-akdone]').forEach(cb => cb.addEventListener('change', () => pgToggleAkcio(cb.dataset.akdone, cb.checked)));
        q('[data-akdel]').forEach(b => b.addEventListener('click', () => pgDelAkcio(b.dataset.akdel)));
        q('[data-akpush]').forEach(b => b.addEventListener('click', () => pgPushAkcio(b.dataset.akpush)));
        q('.pg-ak-add').forEach(w => {
            const scope = w.dataset.akscope;
            w.querySelector('.pg-ak-addbtn').addEventListener('click', () => pgAddAkcio(scope));
            w.querySelector('.pg-ak-inp').addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); pgAddAkcio(scope); } });
        });

        // --- Személyes PG: lista ---
        const newBtn = document.getElementById('pgNewBtn');
        if(newBtn) newBtn.addEventListener('click', pgNewRecord);
        q('[data-pgopen]').forEach(b => b.addEventListener('click', () => { pgOpenId = b.dataset.pgopen; renderPG(); }));

        // --- Személyes PG: szerkesztő ---
        const back = document.getElementById('pgBack');
        if(back) back.addEventListener('click', () => { pgOpenId = null; renderPG(); });
        const rec = pgOpenId ? pgRecs.find(r => r.id === pgOpenId) : null;
        if(rec){
            q('[data-pgf]').forEach(el => {
                const f = el.dataset.pgf;
                const handler = () => {
                    const patch = { [f]: el.value };
                    if(f === 'mtUid') patch.mtName = pgEmpName(el.value);
                    pgPersist(rec, patch).then(() => { if(f === 'mtUid' || f === 'date') renderPG(); });
                };
                if(el.tagName === 'TEXTAREA' || el.type === 'text') el.addEventListener('input', () => pgDebounce('f'+f, handler));
                else el.addEventListener('change', handler);
            });
            q('[data-pgag]').forEach(cb => cb.addEventListener('change', () => {
                const agenda = Object.assign({}, rec.agenda || {});
                agenda[cb.dataset.pgag] = cb.checked;
                pgPersist(rec, { agenda });
            }));
            q('[data-pgcust]').forEach(cb => cb.addEventListener('change', () => {
                const custom = (rec.custom || []).map((c,i) => i === +cb.dataset.pgcust ? Object.assign({}, c, { d: cb.checked }) : c);
                pgPersist(rec, { custom });
            }));
            q('[data-pgcustdel]').forEach(b => b.addEventListener('click', () => {
                const custom = (rec.custom || []).filter((_,i) => i !== +b.dataset.pgcustdel);
                pgPersist(rec, { custom }).then(renderPG);
            }));
            const cAdd = document.getElementById('pgCustAdd'), cInp = document.getElementById('pgCustInp');
            const addCustom = () => {
                const t = (cInp.value || '').trim(); if(!t) return;
                const custom = (rec.custom || []).concat([{ t, d:false }]);
                pgPersist(rec, { custom }).then(renderPG);
            };
            if(cAdd) cAdd.addEventListener('click', addCustom);
            if(cInp) cInp.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); addCustom(); } });
            const delRec = document.getElementById('pgDelRec');
            if(delRec) delRec.addEventListener('click', () => pgDeleteRecord(rec));
        }

        // --- Csendes PG ---
        q('[data-pgweek]').forEach(b => b.addEventListener('click', async () => {
            const d = +b.dataset.pgweek;
            pgCsendesWeek = d === 0 ? isoWeekKey(new Date()) : pgWeekShift(pgCsendesWeek, d);
            renderPG();
            await pgLoadLive();
            if(pgTab === 'csendes') renderPG();
        }));
        q('[data-pgcs]').forEach(ta => ta.addEventListener('input', () => pgDebounce('cs'+ta.dataset.pgcs, async () => {
            const r = await pgEnsureCsendes(); if(!r) return;
            const csendes = Object.assign({}, r.csendes || {});
            csendes[ta.dataset.pgcs] = ta.value;
            pgPersist(r, { csendes });
        })));
        const mt = document.getElementById('pgMiertToggle');
        if(mt) mt.addEventListener('click', () => { pgMiertOpen = !pgMiertOpen; renderPG(); });
        if(pgTab === 'csendes') csBekot(m);
    }

    function pgSetTab(tab){
        pgTab = tab;
        pgOpenId = null; bedOpen = null;
        document.querySelectorAll('.pg-tabs [data-pgtab]').forEach(b => b.classList.toggle('active', b.dataset.pgtab === tab));
        renderPG();
        if(tab === 'csendes' && !pgLive) pgLoadLive().then(() => { if(pgTab === 'csendes') renderPG(); });
    }

    async function pgNewRecord(){
        const mtSel = document.getElementById('pgNewMt'), dInp = document.getElementById('pgNewDate');
        if(!mtSel) return;
        const mtUid = mtSel.value;
        const rec = {
            type:'szemelyes', mtUid, mtName: pgEmpName(mtUid),
            leaderUid: pgOwnUid(), leaderName: pgOwnName(),
            date: (dInp && dInp.value) || pgToday(),
            pgTipus: PG_TIPUS[0], progress: PG_PROGRESS[0],
            agenda:{}, custom:[], highlight:'',
            created:new Date().toISOString(), updated:new Date().toISOString(),
        };
        rec.week = pgWeekOfDate(rec.date);
        if(isConfigured){
            try { rec.id = await addPG(rec); } catch(e){ alert('Nem sikerült létrehozni a PG-t: ' + (e.message||e)); return; }
        } else { rec.id = 'local-' + Date.now(); }
        pgRecs.push(rec);
        pgOpenId = rec.id;
        renderPG();
    }
    async function pgDeleteRecord(rec){
        const ak = pgAkciokOf(rec.id);
        if(!confirm(`Törlöd ezt a PG-t?${ak.length ? `\n\nA hozzá tartozó ${ak.length} akcióterv megmarad a munkatársnál.` : ''}`)) return;
        if(isConfigured){ try { await deletePG(rec.id); } catch(e){ alert('Nem sikerült törölni: ' + (e.message||e)); return; } }
        pgRecs = pgRecs.filter(r => r.id !== rec.id);
        pgOpenId = null;
        renderPG();
    }

    // A jobb oldali sáv "Feladatok" füle és a PG oldal ugyanabból a Google Tasks
    // listából dolgozik – egy adatváltozás után mindkettőt frissítjük.
    // ===== Ügyfélhez kötött feladatok: a task_meta „uf” (ügyfél-azonosító) és „ufn” (név) kulcsa =====
    const ufUgyfelek = () => { const m = new Map();
        [].concat(window.sfAllClients || [], typeof registry !== "undefined" ? registry : []).forEach(r => { if(r && r.id && String(r.name || "").trim() && !m.has(r.id)) m.set(r.id, r); });
        return [...m.values()].sort((a, b) => String(a.name).localeCompare(String(b.name), "hu")); };
    const ufKeres = nev => { const n = String(nev || "").trim().toLowerCase(); if(!n) return null;
        return ufUgyfelek().find(r => String(r.name).trim().toLowerCase() === n) || null; };
    const ufDatalist = id => `<datalist id="${id}">${ufUgyfelek().map(r => `<option value="${escM(r.name)}">${escM([r.phone, r.lakhely].filter(Boolean).join(" · "))}</option>`).join("")}</datalist>`;
    async function ufKot(taskId, r){ await taskMetaSet(taskId, { uf: r ? r.id : "", ufn: r ? String(r.name).trim() : "" }); }
    // a 10 perces adatlap „Feladatok” része ebből olvas (null: még töltődik)
    let ufToltes = null;
    window.sfUgyfelFeladatok = cid => {
        if(!cid) return [];
        if(!taskMetaLoaded || !gtTasks.length){
            if(!ufToltes) ufToltes = Promise.resolve().then(() => loadAllTasks(false)).then(() => loadTaskMeta()).catch(() => {}).then(() => { if(typeof window.sfUgyfelFeladatFrissit === "function") window.sfUgyfelFeladatFrissit(); });
            if(!taskMetaLoaded) return null;
        }
        return gtTasks.filter(t => taskMetaOf(t).uf === cid).map(t => ({ id: t.id, title: t.title || "", ymd: (taskDue(t) || {}).ymd || "", kesz: taskIsDone(t),
            allapot: (TK_ALLAPOT.find(x => x[0] === tkAllapot(t)) || [])[1] || "", prio: taskPrio(t) }))
            .sort((a, b) => (a.ymd || "9999").localeCompare(b.ymd || "9999"));
    };
    window.sfFeladatKesz = (id, kesz) => pgToggle(id, !!kesz);
    let fdMegnyitas = false;
    window.sfFeladatMegnyit = id => { fdOpenId = id; fdListSel = ""; fdFilter = "aktiv"; fxFul = "sajat";
        fdMegnyitas = true; const a = document.querySelector('[data-page="feladatok"]'); if(a) a.click(); fdMegnyitas = false; setTimeout(() => renderFeladatok(), 0); };
    // a Feladatok menüpontra koppintva mindig a „Ma” nézet nyílik (gépen és telefonon is)
    window.sfFdMa = () => { if(fdMegnyitas) return; fdFilter = "ma"; fdListSel = ""; fdOpenId = null; fdMobSzuro = false; fdPrio = ""; fdTag = ""; fdSearch = "";
        if(fxFul !== "sajat"){ fxFul = "sajat"; store.save("sf_fx_ful", fxFul); } };
    function refreshPGViews(){
        sfJelvenyFrissit(); renderSbFd(); renderMai();
        if (typeof window.sfUgyfelFeladatFrissit === "function") window.sfUgyfelFeladatFrissit();
        if (document.getElementById("pgMount")) renderPG();
        if (document.getElementById("railFeladatokMount")) renderRailFeladatok();
        const fp = document.getElementById("page-feladatok");
        if (fp && !fp.hidden && document.getElementById("feladatokBody")) renderFeladatok();
    }

    // Az ügyfél-adatlapról ("+ Feladat") indított Google Task. Az ügyfélkezelés a
    // klasszikus scriptben él, a Tasks-kapcsolat itt – ezért ez a híd. Szándékosan
    // csak Google Task lesz belőle, akcióterv nem: az a PG kimenete.
    // A Google Tasks listák az ügyfél-adatlapnak (klasszikus script) is kellenek,
    // hogy a felhasználó megválaszthassa, hova kerüljön a feladat. A listát csak
    // akkor kérjük le, ha még nincs meg – a modul amúgy is betölti indulás után.
    window.sfTaskLists = async function(){
        if(!gtLists.length){
            try { await loadAllTasks(false); } catch(e){ /* nincs kapcsolat – üres lista */ }
        }
        return { lists: gtLists.map(l => ({ id: l.id, title: l.title })), pgListId };
    };
    // listId nélkül a PG lista a cél – így a korábbi hívások változatlanul működnek.
    window.sfCreateTask = async function(title, notes, due, listId, ugyfel){
        const t = String(title || '').trim();
        if(!t) throw new Error('Üres feladat.');
        if(!listId) await ensurePGList(true);
        const target = listId || pgListId;
        const body = { title: t };
        if(target === pgListId){
            // A PG listán a notes a modul metaadata (JSON), a jegyzet abban utazik.
            const meta = { p:'Közepes', type:'szemelyes', done:false, note:'', created: new Date().toISOString().substring(0,10) };
            body.notes = JSON.stringify(Object.assign(meta, notes ? { note: String(notes) } : {}));
        } else if(notes){
            // Idegen listán a notes a felhasználóé – JSON-metaadat SOHA nem kerül bele,
            // különben a Google Tasks appjában olvashatatlan kupac lenne belőle.
            body.notes = String(notes);
        }
        if(due) body.due = due + 'T00:00:00.000Z';
        const created = await tasksFetch(`/lists/${target}/tasks`, { method:'POST', body: JSON.stringify(body) }, true);
        if(ugyfel && ugyfel.id && created && created.id){ try { await ufKot(created.id, ugyfel); } catch(e){ console.warn("Az ügyfél-kötés nem mentődött:", e); } }
        await loadAllTasks(true);
        refreshPGViews();
        return created;
    };

    // ===================== FELADATOK OLDAL =====================
    // A jobb sáv gyors listája mellé a teljes kezelés: minden Google Tasks
    // listával, szerkeszthető címmel, jegyzettel, prioritással, dátummal és
    // ÓRÁVAL. Ami a Google Tasksban is elfér, az oda megy (cím, kész, dátum,
    // idegen listán a jegyzet); az óra és a prioritás a task_meta-ba – lásd
    // a taskSaveFields() feletti magyarázatot.
    const FD_PRIOS = ["Alacsony","Közepes","Magas"];
    const FD_PRIO_CLASS = { "Alacsony":"low", "Közepes":"mid", "Magas":"high" };
    // A prioritás jele az iOS Emlékeztetők mintájára: alacsony "!", közepes
    // "!!", magas "!!!". A JEL IS hordozza a szintet, nem csak a szín – aki a
    // zöldet és a pirosat nem különbözteti meg, annak is egyértelmű marad.
    const FD_PRIO_MARK = { "Alacsony":"!", "Közepes":"!!", "Magas":"!!!" };
    const FD_FILTERS = [["ma","Ma"],["het","Ezen a héten"],["aktiv","Összes"],["lejart","Lejárt"],["kesz","Kész"]];
    // Apple Emlékeztetők: az okos listák saját színe és ikonja, a saját listák sorban kapnak színt.
    const FD_SMART = { ma:["#007aff","naptar"], het:["#ff3b30","ora"], aktiv:["#3a3a3c","talca"], lejart:["#ff9500","jel"], kesz:["#8e8e93","pipa"] };
    const FD_SMART_SVG = {
        naptar:'<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
        ora:'<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
        talca:'<path d="M4 13l2.5-7h11L20 13v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M4 13h4.5l1 2h5l1-2H20"/>',
        jel:'<path d="M12 4v10M12 18.5v.5"/>',
        pipa:'<path d="M6 12.5l4 4 8-9"/>',
    };
    const FD_LIST_COLORS = ["#007aff","#ff9500","#34c759","#ff3b30","#af52de","#a2845e","#ff2d55","#5ac8fa","#ffcc00"];
    let fdFilter = "ma", fdPrio = "", fdTag = "", fdSearch = "", fdOpenId = null, fdAddListId = "", fdBusy = false, fdListSel = "";
    // Telefonon (mint az iPhone Emlékeztetők): előbb az áttekintő (csempék + listák), koppintásra a lista részletei.
    let fdMobReszlet = false, fdMobKeres = false, fdMobSzuro = false, fdMobUj = false, fxListLap = false;
    // Az összecsukott listák a böngészőben megmaradnak – különben minden
    // betöltéskor újra be kellene csukni őket.
    const FD_FOLD_KEY = "sf_fd_folded";
    // A listák sorrendje. A Google Tasks sorrendje az alap; ez csak akkor tér
    // el tőle, ha a felhasználó átrendezi. Azért itt tartjuk és nem a Google-nél,
    // mert a Tasks API a listák átrendezését nem teszi lehetővé.
    const FD_ORDER_KEY = "sf_fd_order";
    let fdOrder = (() => { try { return JSON.parse(localStorage.getItem(FD_ORDER_KEY)) || []; } catch(e){ return []; } })();
    const fdSaveOrder = () => { try { localStorage.setItem(FD_ORDER_KEY, JSON.stringify(fdOrder)); } catch(e){} };
    // Ismeretlen lista a végére, de egymáshoz képest a Google sorrendjében:
    // a rendezés stabil, ezért az azonos rangúak nem keverednek össze.
    const fdRank = id => { const i = fdOrder.indexOf(id); return i < 0 ? 9999 : i; };
    const fdListEmpty = id => !gtTasks.some(t => t.listId === id && fdVisible(t));
    // A húzott lista a cél HELYÉRE kerül, a többi eggyel arrébb csúszik.
    function fdPlaceList(dragId, celId){
        if(!dragId || !celId || dragId === celId) return;
        const sorrend = gtLists.map(l => l.id).sort((a, b) => fdRank(a) - fdRank(b));
        const lathato = sorrend.filter(x => !fdListEmpty(x));
        const honnan = lathato.indexOf(dragId), hova = lathato.indexOf(celId);
        if(honnan < 0 || hova < 0) return;
        lathato.splice(hova, 0, lathato.splice(honnan, 1)[0]);
        fdOrder = [...lathato, ...sorrend.filter(fdListEmpty)];
        fdSaveOrder();
        renderFeladatok();
    }
    function fdMoveList(id, dir){
        // A mozgatás csak a LÁTHATÓ listák között értelmes. Az üres listák
        // rejtve vannak; ha a csere közéjük esne, a gomb látszólag nem csinálna
        // semmit – kétszer kellene kattintani egyetlen lépésért.
        const sorrend = gtLists.map(l => l.id).sort((a, b) => fdRank(a) - fdRank(b));
        const lathato = sorrend.filter(x => !fdListEmpty(x));
        const i = lathato.indexOf(id), j = i + dir;
        if(i < 0 || j < 0 || j >= lathato.length) return;
        [lathato[i], lathato[j]] = [lathato[j], lathato[i]];
        fdOrder = [...lathato, ...sorrend.filter(fdListEmpty)];
        fdSaveOrder();
        renderFeladatok();
    }
    let fdFolded = new Set((() => { try { return JSON.parse(localStorage.getItem(FD_FOLD_KEY)) || []; } catch(e){ return []; } })());
    const fdSaveFolded = () => { try { localStorage.setItem(FD_FOLD_KEY, JSON.stringify([...fdFolded])); } catch(e){} };

    const fdToday = () => new Date().toISOString().substring(0,10);
    function fdWeekEnd(){
        const d = new Date(); d.setDate(d.getDate() + (7 - (d.getDay() || 7)));
        return d.toISOString().substring(0,10);
    }
    // Csak a szűrősáv állapota szerint – a keresés és a prioritás külön szűr,
    // hogy a fülek számlálói ezekkel együtt mozogjanak.
    function fdInFilter(t, filter){
        const done = taskIsDone(t), due = taskDue(t), today = fdToday();
        if(filter === "kesz") return done;
        if(done) return false;
        if(filter === "ma") return !!due && due.ymd <= today;
        if(filter === "het") return !!due && due.ymd <= fdWeekEnd();
        if(filter === "lejart") return !!due && due.ymd < today;
        if(filter === "kozelgo") return !!due && due.ymd > today;
        return true;                       // "aktiv"
    }
    function fdInSide(t){
        if(fdPrio && taskPrio(t) !== fdPrio) return false;
        if(fdTag && !taskTags(t).some(x => x.toLowerCase() === fdTag.toLowerCase())) return false;
        const q = fdSearch.trim().toLowerCase();
        if(!q) return true;
        return [t.title, taskNote(t), t.listTitle, taskTags(t).join(" ")]
            .some(v => String(v || "").toLowerCase().includes(q));
    }
    const fdVisible = t => fdInFilter(t, fdFilter) && fdInSide(t);

    // "Ma", "Holnap", "Tegnap", különben "okt. 12." – az Emlékeztetők szóhasználatával.
    // ===== Emlékeztetők-szerű kezelés: természetes nyelvű dátum, gyors felvitel, késleltetett pipa =====
    const fdPad = n => String(n).padStart(2, "0");
    const fdYmdL = d => `${d.getFullYear()}-${fdPad(d.getMonth() + 1)}-${fdPad(d.getDate())}`;
    const fdMaL = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
    const fdPlusz = n => { const d = fdMaL(); d.setDate(d.getDate() + n); return d; };
    // „Hívd fel Pétert holnap 9-kor” → { cim:"Hívd fel Pétert", datum:"2026-10-09", hm:"09:00" }
    function fdNyelv(szoveg){
        let s = " " + String(szoveg || "") + " ", datum = "", hm = "";
        const V = "(?=$|[\\s,.!?;])";
        const vag = re => { const m = s.match(re); if(m) s = s.slice(0, m.index) + " " + s.slice(m.index + m[0].length); return m; };
        const ora = (napszak, h, p) => { h = +h; p = +(p || 0);
            if(/^(délután|du|este)/i.test(napszak || "") && h < 12) h += 12;
            return h <= 23 && p <= 59 ? `${fdPad(h)}:${fdPad(p)}` : ""; };
        let m = vag(new RegExp("\\s(reggel|délelőtt|délután|este|de\\.?|du\\.?)?\\s*(\\d{1,2})(?:[:.](\\d{2}))?\\s*(?:-?kor|-?kör|-?órakor|h)" + V, "i"));
        if(m) hm = ora(m[1], m[2], m[3]);
        if(!hm && (m = vag(new RegExp("\\s(reggel|délelőtt|délután|este|de\\.?|du\\.?)\\s+(\\d{1,2})(?:[:.](\\d{2}))?" + V, "i")))) hm = ora(m[1], m[2], m[3]);
        if(!hm && (m = vag(new RegExp("\\s(\\d{1,2}):(\\d{2})" + V)))) hm = ora("", m[1], m[2]);
        if((m = vag(new RegExp("\\s(holnapután)" + V, "i")))) datum = fdYmdL(fdPlusz(2));
        else if((m = vag(new RegExp("\\s(holnap)" + V, "i")))) datum = fdYmdL(fdPlusz(1));
        else if((m = vag(new RegExp("\\s(ma)" + V, "i")))) datum = fdYmdL(fdMaL());
        else if((m = vag(new RegExp("\\s(jövő\\s+hét(?:en|re)?)" + V, "i")))){ const d = fdMaL(); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); datum = fdYmdL(d); }
        else if((m = vag(new RegExp("\\s(hétvég(?:e|én|ére))" + V, "i")))){ const d = fdMaL(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7)); datum = fdYmdL(d); }
        if(!datum){
            const NAP = [["hétfő(?:n|re)?", 1], ["kedd(?:en|re)?", 2], ["szerd(?:a|án|ára)", 3], ["csütörtök(?:ön|re)?", 4], ["péntek(?:en|re)?", 5], ["szombat(?:on|ra)?", 6], ["vasárnap(?:ra)?", 0]];
            for(const [minta, wd] of NAP){
                if((m = vag(new RegExp("\\s(" + minta + ")" + V, "i")))){ const d = fdMaL(); d.setDate(d.getDate() + (((wd - d.getDay()) + 7) % 7 || 7)); datum = fdYmdL(d); break; }
            }
        }
        if(!datum && (m = vag(new RegExp("\\s(jan|feb|márc?|ápr|máj|jún|júl|aug|szept?|okt|nov|dec)[a-záéíóöőúüű]*\\.?\\s*(\\d{1,2})\\.?(?:-?(?:án|én|ig|re))?" + V, "i")))){
            const HO = ["jan","feb","már","ápr","máj","jún","júl","aug","sze","okt","nov","dec"];
            const ho = HO.findIndex(x => m[1].toLowerCase().startsWith(x)), nap = +m[2], ma = fdMaL();
            if(ho >= 0 && nap >= 1 && nap <= 31){ let d = new Date(ma.getFullYear(), ho, nap); if(d < ma) d = new Date(ma.getFullYear() + 1, ho, nap); datum = fdYmdL(d); }
        }
        if(!datum && (m = vag(new RegExp("\\s(?:(\\d{4})[./-]\\s?)?(\\d{1,2})[./-]\\s?(\\d{1,2})\\.?" + V)))){
            const ma = fdMaL(), ho = +m[2] - 1, nap = +m[3];
            if(ho >= 0 && ho <= 11 && nap >= 1 && nap <= 31){ let d = new Date(m[1] ? +m[1] : ma.getFullYear(), ho, nap); if(!m[1] && d < ma) d.setFullYear(d.getFullYear() + 1); datum = fdYmdL(d); }
        }
        // csak időpont: ma, ha még előttünk van, különben holnap
        if(hm && !datum){ const most = new Date(), [h, p] = hm.split(":").map(Number); datum = fdYmdL(h * 60 + p > most.getHours() * 60 + most.getMinutes() ? fdMaL() : fdPlusz(1)); }
        const cim = s.replace(/\s+/g, " ").replace(/^[\s,;-]+|[\s,;-]+$/g, "").trim();
        return { cim: cim || String(szoveg || "").trim(), datum, hm, talalt: !!(datum || hm) };
    }
    const fdGyorsNap = k => k === "ma" ? fdYmdL(fdMaL()) : k === "holnap" ? fdYmdL(fdPlusz(1))
        : k === "hetvege" ? (() => { const d = fdMaL(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7)); return fdYmdL(d); })()
        : k === "jovohet" ? (() => { const d = fdMaL(); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); return fdYmdL(d); })() : "";
    // Új feladat egy lépésben: cím + (felismert vagy választott) határidő + időpont.
    // Stoa rögzítő panel / hangjegyzet: természetes nyelvű gyors feladat („holnap 9:00 szerelő hívása”) az alap listába
    window.sfFeladatGyors = async nyers => {
        const p = fdNyelv(nyers);
        try { await tasksForCalendar(); } catch(_){}
        const listId = fdAddListId || pgListId || (await ensurePGList(true));
        const uj = await fdLetrehoz(listId, p.cim, p.datum, p.hm);
        try { await loadAllTasks(false); refreshPGViews(); } catch(_){}
        return { ...p, id: uj && uj.id, listId };
    };
    window.sfFeladatNyelv = fdNyelv;   // a globális kereső gyors feladat-előnézetéhez
    window.sfFeladatTorol = async (listId, id) => { await tasksFetch(`/lists/${listId}/tasks/${id}`, { method:"DELETE" }, true); try { await loadAllTasks(false); refreshPGViews(); } catch(_){} };
    async function fdLetrehoz(listId, cim, datum, hm){
        const b = { title: cim };
        if(listId === pgListId) b.notes = JSON.stringify({ p:"", type:"szemelyes", done:false, note:"", created: fdToday() });
        if(datum) b.due = datum + "T00:00:00.000Z";
        const uj = await tasksFetch(`/lists/${listId}/tasks`, { method:"POST", body: JSON.stringify(b) }, true);
        if(hm && uj && uj.id){ try { await taskMetaSet(uj.id, { hm }); } catch(e){} }
        return uj;
    }
    // Kipipálás mint az iPhone-on: a kör kitöltődik, a sor 1,5 mp-ig még látszik
    // (ennyi ideig visszavonható), csak utána kerül a kész feladatok közé.
    const fdPipaIdo = {};
    function fdPipa(cb, id){
        const sor = cb.closest(".fd-row, .rf-row");
        if(cb.checked){
            sor && sor.classList.add("fd-pipalva");
            clearTimeout(fdPipaIdo[id]);
            fdPipaIdo[id] = setTimeout(() => { delete fdPipaIdo[id]; pgToggle(id, true); }, 1500);
        } else if(fdPipaIdo[id]){
            clearTimeout(fdPipaIdo[id]); delete fdPipaIdo[id]; sor && sor.classList.remove("fd-pipalva");
        } else pgToggle(id, false);
    }
    let fdUjNap = "", fdUjNyers = false, fdUjFokusz = false;

    function fdNapSzo(ymd){
        const d0 = new Date(fdToday() + "T00:00:00"), d = new Date(ymd + "T00:00:00");
        const k = Math.round((d - d0) / 864e5);
        if(k === 0) return "Ma"; if(k === 1) return "Holnap"; if(k === -1) return "Tegnap";
        const HO = ["jan.","febr.","márc.","ápr.","máj.","jún.","júl.","aug.","szept.","okt.","nov.","dec."];
        return (d.getFullYear() !== d0.getFullYear() ? d.getFullYear() + ". " : "") + HO[d.getMonth()] + " " + d.getDate() + ".";
    }
    function fdRowHtml(t){
        const done = taskIsDone(t), due = taskDue(t), prio = taskPrio(t);
        const overdue = due && due.ymd < fdToday() && !done;
        const tm = due ? taskTimeLabel(due) : "";
        const note = taskNote(t).replace(/\s+/g, " ").trim();
        const open = fdOpenId === t.id;
        const rp = taskRepeat(t), tags = taskTags(t);
        const meta = [
            due ? `<span class="fd-due${overdue ? " overdue" : ""}${due.timed ? " timed" : ""}">${escM(fdNapSzo(due.ymd) + (tm ? ", " + tm : ""))}</span>` : "",
            rp ? `<span class="fd-rep" title="Ismétlődő: ${escM(FD_REPEAT_LABEL(rp))}">↻ ${escM(FD_REPEAT_LABEL(rp))}</span>` : "",
            ...tags.map(x => `<span class="fd-tag">#${escM(x)}</span>`),
        ].filter(Boolean).join("");
        const varo = !!fdPipaIdo[t.id];
        return `<div class="fd-row${done ? " done" : ""}${open ? " open" : ""}${varo ? " fd-pipalva" : ""}" data-fdrow="${escM(t.id)}" data-fdsrc="${escM(t.listId || "")}" draggable="true" style="--lc:${fdListColor(t.listId)}">
            <label class="fd-check" title="Kész"><input type="checkbox" data-fdtoggle="${escM(t.id)}"${done || varo ? " checked" : ""}></label>
            <span class="fd-main">
                <span class="fd-title">${prio ? `<span class="fd-prio ${FD_PRIO_CLASS[prio] || "mid"}" title="${escM(prio)} prioritás">${escM(FD_PRIO_MARK[prio] || "!")}</span>` : ""}${escM(t.title || "(névtelen feladat)")}</span>
                ${note ? `<span class="fd-note-preview">${sfLinkify(escM(note.slice(0, 300)))}</span>` : ""}
                ${meta ? `<span class="fd-meta">${meta}</span>` : ""}
            </span>
            <button class="fd-info" data-fdinfo="${escM(t.id)}" title="Részletek" aria-label="Részletek">i</button>
        </div>`;
    }

    function fdDetailHtml(t){
        const date = t.due ? String(t.due).substring(0,10) : "";
        const hm = taskTimeHM(t), prio = taskPrio(t), repKey = taskRepeat(t);
        const egyedi = fdParseRep(repKey);
        // Ha még nincs egyéni szabály, a mezők ésszerű kiindulóval nyílnak.
        const e = egyedi || { freq: "het", n: 2, days: [], until: "" };
        return `<div class="fd-detail" data-fddetail="${escM(t.id)}">
            <div class="fd-f fd-f-full"><label>Feladat</label><input type="text" data-fdf="title" value="${escM(t.title || "")}" maxlength="500"></div>
            <div class="fd-f fd-f-full"><label>Jegyzet</label><textarea data-fdf="note" rows="3" placeholder="Amit tudni érdemes róla…">${escM(taskNote(t))}</textarea>
                ${(() => {
                    // Szövegdobozban nem lehet kattintható link, ezért a
                    // megtalált hivatkozásokat alatta soroljuk fel.
                    const l = sfLinksOf(taskNote(t));
                    if(!l.length) return "";
                    const rovid = u => { const x = u.replace(/^https?:\/\//, ""); return escM(x.length > 46 ? x.slice(0, 46) + "…" : x); };
                    return `<div class="fd-links">${l.map(u =>
                        `<a href="${escM(u)}" target="_blank" rel="noopener noreferrer" title="${escM(u)}">↗ ${rovid(u)}</a>`).join("")}</div>`;
                })()}
            </div>
            <div class="fd-f fd-f-full"><label>Címkék</label>
                <input type="text" data-fdf="tags" list="fdTagOpts" value="${escM(taskTags(t).join(", "))}"
                       placeholder="Vesszővel elválasztva – pl. Ügyfél, Sürgős" maxlength="200">
                <datalist id="fdTagOpts">${fdAllTags().map(x => `<option value="${escM(x)}"></option>`).join("")}</datalist>
            </div>
            <div class="fd-f"><label>Prioritás</label><select data-fdf="prio">
                <option value=""${prio ? "" : " selected"}>—</option>
                ${FD_PRIOS.map(o => `<option value="${escM(o)}"${o === prio ? " selected" : ""}>${escM(FD_PRIO_MARK[o])} ${escM(o)}</option>`).join("")}
            </select></div>
            <div class="fd-f"><label>Határidő</label><input type="date" data-fdf="date" value="${escM(date)}"></div>
            <div class="fd-f"><label>Időpont</label><input type="time" data-fdf="hm" value="${escM(hm)}"></div>
            <div class="fd-f"><label>Ismétlődés</label><select data-fdf="rep">
                ${FD_REPEATS.map(([k, lab]) => `<option value="${escM(k)}"${k === repKey ? " selected" : ""}>${escM(lab)}</option>`).join("")}
                <option value="egyedi"${egyedi ? " selected" : ""}>Egyéni…</option>
            </select></div>
            <div class="fd-f fd-f-full fd-repc" data-fdrep${egyedi ? "" : " hidden"}>
                <label>Egyéni ismétlődés</label>
                <div class="fd-repc-sor">
                    <span>Minden</span>
                    <input type="number" data-fdf="repN" min="1" max="365" step="1" value="${e.n}">
                    <select data-fdf="repUnit">
                        ${FD_UNITS.map(([k, lab]) => `<option value="${k}"${k === e.freq ? " selected" : ""}>${escM(lab)}</option>`).join("")}
                    </select>
                    <span data-fdrepday${e.freq === "het" ? "" : " hidden"}>ezeken a napokon:</span>
                    <span class="fd-days" data-fdrepday${e.freq === "het" ? "" : " hidden"}>
                        ${FD_DAYS.map(([v, lab]) => `<button type="button" class="fd-day${e.days.includes(v) ? " on" : ""}" data-fdday="${v}">${escM(lab)}</button>`).join("")}
                    </span>
                    <span class="fd-repc-vege">Vége:</span>
                    <input type="date" data-fdf="repUntil" value="${escM(e.until)}" title="Üresen hagyva nem áll le">
                </div>
                <div class="fd-repc-sug">${e.freq === "het" && !e.days.length
                    ? "Nap kijelölése nélkül a határidő napján ismétlődik." : "&nbsp;"}</div>
            </div>
            <div class="fd-hint">${isPgTask(t)
                ? "A prioritás és a jegyzet a Bedolgozás oldallal közös. Az időpontot a Google Tasks nem tudja tárolni, ezért az csak itt és a naptárban látszik."
                : "A cím, a jegyzet és a határidő dátuma a Google Tasksba is átmegy. A prioritást és az időpontot a Google Tasks nem tudja tárolni, ezért az csak itt és a naptárban látszik."}</div>
            <div class="fd-acts">
                <span class="fd-listnm">${escM(t.listTitle || "Feladatok")}</span>
                <button class="btn fd-lap-torol" data-fddel="${escM(t.id)}">Törlés</button>
                <button class="btn primary" data-fdsave="${escM(t.id)}" style="background:var(--blue);color:#fff;border-color:var(--blue);">Kész</button>
            </div>
        </div>`;
    }

    // A lista színe: a saját sorrendjében a következő Apple-szín (mint az Emlékeztetőkben).
    function fdListColor(id){
        const sorrend = gtLists.map(l => l.id).sort((a, b) => fdRank(a) - fdRank(b));
        const i = sorrend.indexOf(id);
        return FD_LIST_COLORS[(i < 0 ? 0 : i) % FD_LIST_COLORS.length];
    }
    // Elrendezés (a felhasználó választása: „B” idő szerinti csoportok + „A” bal oldali lista):
    // balra a nézetek és a listák darabszámmal, középen fent négy számláló (Lejárt / Ma / Holnap /
    // Később), alatta a feladatok idő szerint csoportosítva, mindegyiken a listája címkeként;
    // gépen jobbra a kijelölt feladat részletei. Új feladat: jobb alsó lebegő + gomb.
    const FX_NEZET = [["aktiv","Összes","#1f5fd0"],["ma","Ma esedékes","#dc2626"],["het","Ezen a héten","#d97706"],["lejart","Lejárt","#b91c1c"],["kesz","Kész","#16a34a"]];
    function fxRowHtml(t){
        const done = taskIsDone(t), due = taskDue(t), prio = taskPrio(t), varo = !!fdPipaIdo[t.id];
        const ma = fdToday(), lej = due && due.ymd < ma && !done, mai = due && due.ymd === ma && !done;
        const tm = due ? taskTimeLabel(due) : "", rp = taskRepeat(t);
        const napja = lej ? Math.round((new Date(ma + "T00:00:00") - new Date(due.ymd + "T00:00:00")) / 864e5) : 0;
        const l = gtLists.find(x => x.id === t.listId);
        // Egységes sor (a Stoa Feladatokkal azonos felépítés): pipa balra, cím a prioritás-jellel, alatta a jegyzet
        // első sora, majd egy sorban: nap · idő · ismétlés · lista (a lista saját színével) · címkék
        const jel = { "Magas": "!!!", "Közepes": "!!", "Alacsony": "!" }[prio] || "";
        // a PG Modul listáján a notes belső adat (JSON) – abból csak a valódi jegyzet látszódjon
        const jegyzet = (() => { if(isPgTask(t)){ try { return String((pgMeta(t) || {}).note || "").split("\n").map(x => x.trim()).find(Boolean) || ""; } catch(_){ return ""; } }
            const n = String(t.notes || "").split("\n").map(x => x.trim()).find(Boolean) || ""; return /^\{".*\}$/.test(n) ? "" : n; })();
        // a Ma és a Holnap csoportban a nap neve fölösleges (a csoport címe mondja)
        const csopNap = fdFilter !== "kesz" && due && !done && (due.ymd === ma || due.ymd === fdYmdL(fdPlusz(1)));
        const napSzo = due && !csopNap ? fdNapSzo(due.ymd) + (lej && napja > 1 && !tm ? ` (${napja} napja)` : "") : "";
        const meta = [napSzo ? `<span class="fx-m-nap${lej ? " lej" : mai ? " ma" : ""}">${escM(napSzo)}</span>` : "", tm ? escM(tm) : "",
            rp ? "↻ " + escM(FD_REPEAT_LABEL(rp)) : "", !fdListSel && l ? `<u>${escM(l.title)}</u>` : "",
            ...taskTags(t).map(x => `#${escM(x)}`)].filter(Boolean).join(" · ");
        return `<div class="pg-rec fx-t fx-s2 fd-row${done ? " done" : ""}${fdOpenId === t.id ? " open" : ""}${varo ? " fd-pipalva" : ""}${lej ? " lej" : ""}" data-fdrow="${escM(t.id)}" data-fdsrc="${escM(t.listId || "")}" draggable="true" style="--lc:${fdListColor(t.listId)}">
            <label class="fd-check" title="Kész"><input type="checkbox" data-fdtoggle="${escM(t.id)}"${done || varo ? " checked" : ""} aria-label="Kész"></label>
            <span class="fx-n3-ido${lej ? " lej" : ""}">${escM(mai ? (tm || "") : due ? (() => { const d = new Date(due.ymd + "T12:00:00"); const r = due.ymd === fdYmdL(fdPlusz(1)) ? "holnap" : due.ymd === fdYmdL(fdPlusz(-1)) ? "tegnap" : d.toLocaleDateString("hu-HU", due.ymd.slice(0, 4) === ma.slice(0, 4) ? { month: "short", day: "numeric" } : { year: "numeric", month: "short", day: "numeric" }); return r + (tm ? " " + tm : ""); })() : "")}</span>
            <span class="fx-n3-ik">${prio ? `<b class="p${{ "Magas": 3, "Közepes": 2, "Alacsony": 1 }[prio]}" title="${escM(prio)} prioritás">⚑</b>` : ""}${rp ? `<i title="${escM(FD_REPEAT_LABEL(rp))}">↻</i>` : ""}</span>
            <i class="fx-n3-dot" title="${escM(l ? l.title : "")}"></i>
            <span class="fx-col fx-c-hat${lej ? " lej" : mai ? " ma" : ""}">${due ? escM(fdNapSzo(due.ymd)) + (lej && napja > 1 ? ` (${napja} napja)` : "") : "—"}</span>
            <span class="fx-col fx-c-ido">${escM(tm || "")}</span>
            <span class="fx-col fx-c-ism">${rp ? "↻ " + escM(FD_REPEAT_LABEL(rp)) : ""}</span>
            <span class="fx-col fx-c-lis">${l ? `<i></i>${escM(l.title)}` : ""}${taskTags(t).length ? `<small>${taskTags(t).map(x => "#" + escM(x)).join(" ")}</small>` : ""}</span>
            <span class="fx-col fx-c-pri ${{ "Magas": "p3", "Közepes": "p2", "Alacsony": "p1" }[prio] || ""}">${escM(prio || "")}</span>
            <span class="fx-s2-t"><span class="pg-rec-name fd-title">${jel ? `<s class="fx-pr" title="${escM(prio)} prioritás">${jel}</s> ` : ""}${escM(t.title || "(névtelen feladat)")}</span>${jegyzet ? `<span class="fx-s2-mj">${escM(jegyzet)}</span>` : ""}${meta ? `<em class="fx-s2-m">${meta}</em>` : ""}</span>
        </div>`;
    }
    // A kijelölt feladat részletei (a „B” terv szerint): lista-címke, nagy cím, alatta kulcs–érték
    // sorok (Határidő, Időpont, Lista, Prioritás, Ismétlődés, Címkék), jegyzet, és Kész / Törlés.
    // Minden változás azonnal mentődik.
    function fxReszlHtml(t){
        const date = t.due ? String(t.due).substring(0, 10) : "", hm = taskTimeHM(t), prio = taskPrio(t), repKey = taskRepeat(t);
        const egyedi = repKey && !FD_REPEATS.some(([k]) => k === repKey);
        const l = gtLists.find(x => x.id === t.listId), done = taskIsDone(t);
        const datumSzo = date ? new Date(date + "T12:00:00").toLocaleDateString("hu-HU", { year: "numeric", month: "long", day: "numeric", weekday: "long" }) : "";
        const ik = d => `<span class="fx-r-ik">${d}</span>`;
        const IK = {
            nap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8 13.5h.01M12 13.5h.01M16 13.5h.01M8 16.5h.01M12 16.5h.01"/></svg>',
            ora: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
            ism: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3"/></svg>',
            lista: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9 7h11M9 12h11M9 17h11"/><circle cx="4.5" cy="7" r=".8"/><circle cx="4.5" cy="12" r=".8"/><circle cx="4.5" cy="17" r=".8"/></svg>',
            cimke: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9 4 7 20M17 4l-2 16M4 9h16M3 15h16"/></svg>',
            prio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 4v11M12 19.5v.5"/></svg>' };
        // A választók: a látszó érték egy felirat, fölötte átlátszó <select> – így a pötty közvetlenül az érték mellé kerül.
        const ert = (sel, felirat, pont) => `<span class="fx-r-ert">${pont ? '<i class="fx-r-pont"></i>' : ""}<span data-fxert>${escM(felirat)}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m8 10 4-4 4 4M8 14l4 4 4-4"/></svg>${sel}</span>`;
        const kapcs = (k, on) => `<button type="button" class="fx-kapcs${on ? " on" : ""}" data-fxkapcs="${k}" role="switch" aria-checked="${on}"><i></i></button>`;
        return `<div class="fx-r" data-fddetail="${escM(t.id)}" style="--lc:${fdListColor(t.listId)}">
            <div class="fx-r-csop fx-r-fo">
                <textarea class="fx-r-cim" data-fdf="title" rows="1" maxlength="500" aria-label="Feladat">${escM(t.title || "")}</textarea>
                <textarea class="fx-r-jegyz" data-fdf="note" rows="1" placeholder="Jegyzetek és URL">${escM(taskNote(t))}</textarea>
            </div>
            <div class="fx-r-fc">Dátum és idő</div>
            <div class="fx-r-csop">
                <div class="fx-r-sor">${ik(IK.nap)}<span class="fx-r-t"><b>Dátum</b>${date ? `<label class="fx-r-al fx-r-datum">${escM(datumSzo)}<input type="date" data-fdf="date" value="${escM(date)}" aria-label="Dátum"></label>` : `<input type="hidden" data-fdf="date" value="">`}</span>${kapcs("date", !!date)}</div>
                <div class="fx-r-sor">${ik(IK.ora)}<span class="fx-r-t"><b>Idő</b>${hm ? `<label class="fx-r-al fx-r-datum">${escM(hm)}<input type="time" data-fdf="hm" value="${escM(hm)}" aria-label="Időpont"></label>` : `<input type="hidden" data-fdf="hm" value="">`}</span>${kapcs("hm", !!hm)}</div>
            </div>
            <div class="fx-r-csop">
                <label class="fx-r-sor">${ik(IK.ism)}<span class="fx-r-t"><b>Ismétlés</b></span>
                    ${ert(`<select data-fdf="rep">${FD_REPEATS.map(([k, lab]) => `<option value="${escM(k)}"${k === repKey ? " selected" : ""}>${escM(k ? lab : "Soha")}</option>`).join("")}${egyedi ? `<option value="${escM(repKey)}" selected>${escM(FD_REPEAT_LABEL(repKey))}</option>` : ""}</select>`, repKey ? FD_REPEAT_LABEL(repKey) : "Soha")}</label>
            </div>
            <div class="fx-r-fc">Rendszerezés</div>
            <div class="fx-r-csop">
                <label class="fx-r-sor">${ik(IK.lista)}<span class="fx-r-t"><b>Lista</b></span>
                    ${ert(`<select data-fxlista>${gtLists.slice().sort((a, b) => fdRank(a.id) - fdRank(b.id)).map(x => `<option value="${escM(x.id)}"${x.id === t.listId ? " selected" : ""}>${escM(x.title)}</option>`).join("")}</select>`, l ? l.title : "", true)}</label>
                <label class="fx-r-sor">${ik(IK.cimke)}<span class="fx-r-t"><b>Címkék</b></span>
                    <input type="text" data-fdf="tags" value="${escM(taskTags(t).join(", "))}" placeholder="Nincs" maxlength="200"></label>
            </div>
            <div class="fx-r-csop">
                <label class="fx-r-sor">${ik(IK.prio)}<span class="fx-r-t"><b>Prioritás</b></span>
                    ${ert(`<select data-fdf="prio"><option value=""${prio ? "" : " selected"}>Nincs</option>${FD_PRIOS.map(o => `<option value="${escM(o)}"${o === prio ? " selected" : ""}>${escM(o)}</option>`).join("")}</select>`, prio || "Nincs")}</label>
            </div>
            <div class="fx-r-gombok"><button type="button" class="btn primary fx-r-kesz" data-fxkesz="${escM(t.id)}">${done ? "↺ Visszanyitás" : "✓ Kész"}</button><button type="button" class="btn fx-r-torol" data-fddel="${escM(t.id)}">Törlés</button><span class="fx-r-allapot" data-fxallapot></span></div>
        </div>`;
    }
    let fxIdo = '';
    const FX_IDO = {
        lej: ['#dc2626', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 6v8M12 18.5v.5"/></svg>'],
        ma: ['#1f5fd0', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>'],
        holnap: ['#0891b2', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'],
        kes: ['#64748b', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>'] };   // a kiválasztott időkártya: '' | lej | ma | holnap | kes
    // Fő fülek: „Saját feladataim” (Google Tasks + a nekem kiadott akcióterv/feladat) és – akinek vannak
    // munkatársai – „Akcióterv és feladat MT-nek” (a kiadott feladatok munkatársanként + kiadás).
    let fxFul = store.load("sf_fx_ful", "sajat");
    const fxVanMt = () => typeof fxAkMunkatarsak === "function" && fxAkMunkatarsak().length > 0;
    function fxFoFulek(){
        if(!fxVanMt()) return "";
        const nyitott = pgAkciok.filter(a => a.leaderUid === pgOwnUid() && a.mtUid !== pgOwnUid() && !a.done).length;
        const sajatDb = gtTasks.filter(t => !taskIsDone(t)).length + pgMyAkciok().filter(a => !a.done).length;
        return `<div class="fx-fofulek" role="tablist">
            <button type="button" role="tab" data-fxful="sajat" class="${fxFul !== "mt" ? "on" : ""}" aria-selected="${fxFul !== "mt"}"><span class="fx-ful-h">Saját feladataim</span><span class="fx-ful-r">Saját</span>${sajatDb ? ` <span class="pg-badge">${sajatDb}</span>` : ""}</button>
            <button type="button" role="tab" data-fxful="mt" class="${fxFul === "mt" ? "on" : ""}" aria-selected="${fxFul === "mt"}"><span class="fx-ful-h">Akcióterv és feladat MT-nek</span><span class="fx-ful-r">MT-knek</span>${nyitott ? ` <span class="pg-badge">${nyitott}</span>` : ""}</button>
        </div>`;
    }
    function fxMtFulHtml(){
        const kiadott = pgAkciok.filter(a => a.leaderUid === pgOwnUid() && a.mtUid !== pgOwnUid());
        const sorr = (x, y) => String(x.due || "9999").localeCompare(String(y.due || "9999"));
        const mtk = fxAkMunkatarsak().slice().sort((x, y) => String(x.name || x.email).localeCompare(String(y.name || y.email), "hu"));
        const csop = mtk.map(e => ({ e, ny: kiadott.filter(a => a.mtUid === e.uid && !a.done).sort(sorr), k: kiadott.filter(a => a.mtUid === e.uid && a.done) }))
            .filter(g => g.ny.length || g.k.length);
        return `<section class="card pg-card fx-ak fx-mt"><div class="card-head"><h2><span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></svg></span>Akcióterv és feladat – munkatársaknak</h2><span class="pg-count">${kiadott.filter(a => !a.done).length} nyitott · ${kiadott.filter(a => a.done).length} kész</span></div>
            <div class="card-body">
                <div class="fx-ak-al" style="margin-top:0">Új feladat kiadása</div>
                ${fxAkKiadHtml("")}
                ${csop.length ? csop.map(g => `<div class="fx-ak-al">${escM(g.e.name || g.e.email || "")} <span class="fx-mt-db">${g.ny.length} nyitott${g.k.length ? ` · ${g.k.length} kész` : ""}</span></div>
                    ${g.ny.length ? `<div class="pg-ak-list">${g.ny.map(pgAkcioRowHtml).join("")}</div>` : ""}
                    ${g.k.length ? `<details class="fx-mt-kesz"><summary>Kész (${g.k.length})</summary><div class="pg-ak-list">${g.k.map(pgAkcioRowHtml).join("")}</div></details>` : ""}`).join("")
                  : `<div class="pg-empty" style="margin-top:12px">Még nem adtál ki feladatot a munkatársaidnak.</div>`}
                <p class="pg-note-txt">A munkatárs a saját Feladatok oldalán, az „Akcióterv és feladat” részben látja, és ő pipálja ki – a pipát itt is látod.</p>
            </div></section>`;
    }
    // gépen: az MT-knek kiadott feladatok ugyanabban a designban, mint a saját lista (Lejárt / Ma / Később blokkok)
    let fxMtSz = "";
    const fxMono = n => String(n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join("").toUpperCase() || "?";
    function fxMtSorHtml(a){
        const ma = pgToday(), lej = a.due && a.due < ma && !a.done, mai = a.due === ma;
        const nev = a.mtName || pgEmpName(a.mtUid) || "munkatárs";
        const dt = !a.due ? "" : mai ? "ma" : (() => { const d = new Date(a.due + "T12:00:00"); return a.due === fdYmdL(fdPlusz(1)) ? "holnap" : a.due === fdYmdL(fdPlusz(-1)) ? "tegnap"
            : d.toLocaleDateString("hu-HU", a.due.slice(0, 4) === ma.slice(0, 4) ? { month: "short", day: "numeric" } : { year: "numeric", month: "short", day: "numeric" }); })();
        const p = { "Magas": 3, "Közepes": 2, "Alacsony": 1 }[a.prio] || 0;
        return `<div class="pg-rec fx-t fx-s2 fx-mt-sor${a.done ? " done" : ""}" data-akid="${escM(a.id)}">
            <label class="fd-check" title="A munkatárs pipálja ki"><input type="checkbox" data-akdone="${escM(a.id)}"${a.done ? " checked" : ""} disabled></label>
            <span class="fx-n3-ido${lej ? " lej" : ""}">${escM(dt)}</span>
            <span class="fx-s2-t"><span class="pg-rec-name fd-title">${p ? `<s class="tk-pr p${p}" title="${escM(a.prio)} prioritás">${"!".repeat(p)}</s>` : ""}${escM(a.text || "")}</span></span>
            <span class="fx-mt-ki"><i>${escM(fxMono(nev))}</i>${escM(nev)}</span>
            <button class="pg-x fx-mt-x" data-akdel="${escM(a.id)}" title="Törlés">×</button></div>`;
    }
    function fxMtLapHtml(){
        const ma = pgToday();
        const kiadott = pgAkciok.filter(a => a.leaderUid === pgOwnUid() && a.mtUid !== pgOwnUid() && (!fxMtSz || a.mtUid === fxMtSz));
        const sorr = (x, y) => String(x.due || "9999").localeCompare(String(y.due || "9999"));
        const ny = kiadott.filter(a => !a.done).sort(sorr), kesz = kiadott.filter(a => a.done).sort((x, y) => String(y.doneAt || y.due || "").localeCompare(String(x.doneAt || x.due || "")));
        const lej = ny.filter(a => a.due && a.due < ma), mai = ny.filter(a => a.due === ma), kes = ny.filter(a => !a.due || a.due > ma);
        const emp = fxMtSz && fxAkMunkatarsak().find(e => e.uid === fxMtSz);
        // ugyanazok a csoportok és sorok, mint a saját feladatoknál (Lejárt · Ma · Később · Kész), összecsukható fejléccel
        const csop = [["mtlej", "Lejárt", lej], ["mtma", "Ma", mai], ["mtkes", "Később", kes], ["mtkesz", "Kész", kesz]];
        const csopHtml = csop.filter(x => x[2].length).map(([k, n, l]) => { const csuk = tkCsuk.has(k);
            const ik = k === "mtlej" ? '<i class="tk-cs-pont"></i>' : k === "mtkesz" ? `<i class="tk-cs-pipa">${tkIk("pipa", 3)}</i>` : `<i class="tk-cs-nyil">${tkIk("nyil", 2.4)}</i>`;
            const kk = { mtlej: "lej", mtma: "ma", mtkes: "kes", mtkesz: "kesz" }[k];
            return `<section class="tk-cs tk-cs-${kk}${csuk ? " csuk" : ""}"><button type="button" class="tk-cs-fej" data-tkcsuk="${k}" aria-expanded="${!csuk}">${ik}<span>${escM(n)}</span><em>${l.length}</em></button>
                ${csuk ? "" : `<div class="tk-cs-l">${l.map(fxMtTkSor).join("")}</div>`}</section>`; }).join("");
        return `<section class="fx-ak fx-mt2">
            <div class="fx-mt2-kiad"><b>Új feladat kiadása${emp ? ` – ${escM(emp.name || emp.email)}` : ""}</b>${fxAkKiadHtml(fxMtSz || "")}</div>
            ${csopHtml}
            ${!ny.length ? `<div class="pg-empty fx-ures">${kiadott.length ? "Minden kiadott feladat kész. 🎉" : "Még nem adtál ki feladatot" + (emp ? " neki." : " a munkatársaidnak.")}</div>` : ""}
            <p class="pg-note-txt">A munkatárs a saját Feladatok oldalán, az „Akcióterv és feladat” részben látja, és ő pipálja ki – a pipát itt is látod.</p></section>`;
    }
    // egy kiadott akcióterv sora a saját feladatok sorának mintájára (kész: pipás kör, áthúzott cím)
    function fxMtTkSor(a){
        const ma = pgToday(), lej = a.due && a.due < ma && !a.done, mai = a.due === ma && !a.done;
        const nev = a.mtName || pgEmpName(a.mtUid) || "munkatárs";
        const p = { "Magas": 3, "Közepes": 2, "Alacsony": 1 }[a.prio] || 0;
        return `<div class="fd-row tk-sor fx-mt-tk${a.done ? " done" : ""}${lej ? " lej" : ""}" data-akid="${escM(a.id)}">
            <label class="fd-check tk-kor" title="A munkatárs pipálja ki"><input type="checkbox" data-akdone="${escM(a.id)}"${a.done ? " checked" : ""} disabled aria-label="Kész"><i>${tkIk("pipa", 3)}</i></label>
            <span class="tk-dat${lej ? " lej" : mai ? " ma" : ""}">${a.due ? `<span>${escM(tkDatumSzo({ ymd: a.due }))}</span>` : ""}</span>
            <span class="tk-cim"><b class="fd-title">${p ? `<s class="tk-pr p${p}" title="${escM(a.prio)} prioritás">${escM(FD_PRIO_MARK[a.prio] || "!")}</s>` : ""}${escM(a.text || "")}</b></span>
            <span class="tk-lc fx-mt-ki"><i>${escM(fxMono(nev))}</i>${escM(nev)}</span>
            <button type="button" class="pg-x fx-mt-x" data-akdel="${escM(a.id)}" title="Törlés">×</button>
        </div>`;
    }
    // ===== Feladatok – új elrendezés (tk): balra nézetek + listák, középen fejléc, Mind / Aktív / Kész fülek,
    // csoportok (Lejárt · Ma · Később · Kész), jobbra a kijelölt feladat részletei =====
    let tkTab = store.load("sf_tk_tab", "mind"), tkSort = store.load("sf_tk_sort", "datum"), tkTobb = false;
    let tkCsuk = new Set(store.load("sf_tk_csuk", []) || []);
    // Kanban nézet: Feladat (TO DO) · Folyamatban (IN PROGRESS) · Ellenőrzés (REVIEW) · Kész (DONE).
    // A „kész” a Google Tasks pipája; a köztes állapot a task_meta „st” kulcsában él.
    let tkKanban = store.load("sf_tk_kanban", false) === true, tkKbTobb = new Set();
    const TK_ALLAPOT = [["todo", "Feladat", "TO DO", "#64748b"], ["prog", "Folyamatban", "IN PROGRESS", "#2563eb"], ["review", "Ellenőrzés", "REVIEW", "#d97706"], ["kesz", "Kész", "DONE", "#16a34a"]];
    const TK_KB_MAX = 5;
    function tkAllapot(t){ if(taskIsDone(t)) return "kesz"; const v = taskMetaOf(t).st; return v === "prog" || v === "review" ? v : "todo"; }
    async function tkAllapotAllit(id, st){
        const t = gtTasks.find(x => x.id === id); if(!t || tkAllapot(t) === st) return;
        try {
            if(st === "kesz"){ await pgToggle(id, true); return; }
            if(taskIsDone(t)) await pgToggle(id, false);
            await taskMetaSet(id, { st: st === "todo" ? "" : st });
        } catch(e){ console.warn("Állapot mentése sikertelen:", e); if(typeof stRToast === "function") stRToast("Nem sikerült menteni az állapotot", fsErrText(e)); }
        renderFeladatok();
    }
    function tkKbKartya(t){
        const kesz = taskIsDone(t), due = taskDue(t), prio = taskPrio(t), ma = fdToday(), lej = due && due.ymd < ma && !kesz;
        const l = gtLists.find(x => x.id === t.listId), tg = taskTags(t);
        return `<div class="tk-kb-k${kesz ? " done" : ""}${lej ? " lej" : ""}${fdOpenId === t.id ? " open" : ""}" data-fdrow="${escM(t.id)}" data-fdsrc="${escM(t.listId || "")}" draggable="true" style="--lc:${fdListColor(t.listId)}">
            <div class="tk-kb-cim">${prio ? `<s class="tk-pr p${{ "Magas": 3, "Közepes": 2, "Alacsony": 1 }[prio]}" title="${escM(prio)} prioritás">${escM(FD_PRIO_MARK[prio] || "!")}</s>` : ""}<b>${escM(t.title || "(névtelen feladat)")}</b></div>
            ${tg.length ? `<div class="tk-kb-tg">${tg.map(x => `<span>#${escM(x)}</span>`).join("")}</div>` : ""}
            <div class="tk-kb-alj">${due ? `<span class="tk-kb-dat${lej ? " lej" : due.ymd === ma ? " ma" : ""}">${tkIk("nap", 2)}${escM(tkDatumSzo(due))}</span>` : ""}
                ${taskMetaOf(t).ufn ? `<span class="tk-kb-uf" title="Ügyfél">👤 ${escM(taskMetaOf(t).ufn)}</span>` : ""}
                ${!fdListSel && l ? `<span class="tk-kb-l"><i style="background:${fdListColor(l.id)}"></i>${escM(l.title)}</span>` : ""}</div>
        </div>`;
    }
    function tkKanbanHtml(nyitott, keszek){
        const oszl = { todo: [], prog: [], review: [], kesz: keszek };
        nyitott.slice().sort(taskSortKey).forEach(t => oszl[tkAllapot(t)].push(t));
        return `<div class="tk-kb" role="list">${TK_ALLAPOT.map(([k, n, en, c]) => { const l = oszl[k], tobb = tkKbTobb.has(k), lat = tobb ? l : l.slice(0, TK_KB_MAX), rejt = l.length - lat.length;
            return `<section class="tk-kb-o" data-tkkbcol="${k}" style="--c:${c}" role="listitem" aria-label="${escM(n)}">
                <div class="tk-kb-fej"><i></i><b>${escM(n)}</b><small>${en}</small><em>${l.length}</em></div>
                <div class="tk-kb-l-k">${lat.map(tkKbKartya).join("") || `<div class="tk-kb-ures">Húzz ide feladatot</div>`}
                    ${rejt > 0 ? `<button type="button" class="tk-kb-tobb" data-tkkbtobb="${k}">+ ${rejt} további</button>` : tobb && l.length > TK_KB_MAX ? `<button type="button" class="tk-kb-tobb" data-tkkbtobb="${k}">Kevesebb</button>` : ""}</div>
            </section>`; }).join("")}</div>`;
    }
    const TK_SVG = {
        ma: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="M9.5 14.5h5"/>',
        kozelgo: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="M10 13l2.5 2.5L10 18"/>',
        aktiv: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="m9 15 2 2 4-4"/>',
        lejart: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.3"/>',
        kesz: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
        ker: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
        szuro: '<path d="M4 5h16l-6 7.5V19l-4-2v-4.5z"/>',
        tobb: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
        plusz: '<path d="M12 5v14M5 12h14"/>',
        rend: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
        nyil: '<path d="m6 9 6 6 6-6"/>',
        nap: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4M8.5 14h.01M12 14h.01M15.5 14h.01"/>',
        ora: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
        ism: '<path d="M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3"/>',
        zaszlo: '<path d="M5 21V4.5h12l-2 4 2 4H5"/>',
        lista: '<path d="M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01"/>',
        cimke: '<path d="M3.5 12.2V5a1.5 1.5 0 0 1 1.5-1.5h7.2L21 12.3 12.3 21z"/><circle cx="8" cy="8" r="1.3"/>',
        kuka: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>',
        x: '<path d="M6 6l12 12M18 6 6 18"/>',
        pipa: '<path d="m6 12.5 4 4 8-9"/>',
        csoport: '<path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20"/><circle cx="10" cy="8" r="3.5"/><path d="M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.4M15.5 4.6a3.5 3.5 0 0 1 0 6.8"/>' };
    const tkIk = (k, sw) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw || 1.9}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TK_SVG[k]}</svg>`;
    const TK_NEZET = [["ma", "Ma"], ["kozelgo", "Közelgő"], ["aktiv", "Mind"], ["lejart", "Lejárt"], ["kesz", "Kész"]];
    const TK_PRIO_SZIN = { "Magas": "#e5484d", "Közepes": "#f5a524", "Alacsony": "#3b82f6" };
    // a nézet / lista alaphalmaza (a kész feladatokkal együtt – a fülek szűrnek tovább)
    function tkAlap(t){
        if(fdListSel) return t.listId === fdListSel;
        const d = taskDue(t), ma = fdToday(), kesz = taskIsDone(t);
        // Ma: a mára esedékes / lejárt nyitottak, és amit ma pipáltál ki
        if(fdFilter === "ma") return kesz ? (t.completed ? fdYmdL(new Date(t.completed)) === fdYmdL(fdMaL()) : false) : !!d && d.ymd <= ma;
        if(fdFilter === "kozelgo") return !!d && d.ymd > ma;
        if(fdFilter === "lejart") return !kesz && !!d && d.ymd < ma;
        if(fdFilter === "kesz") return kesz;
        return true;
    }
    // a Mind fülön a kész feladatokból csak az elmúlt hét napé látszik
    const tkFriss = t => { const c = String(t.completed || "").slice(0, 10); return !c || c >= fdYmdL(fdPlusz(-7)); };
    function tkDatumSzo(due){
        if(!due) return "";
        const ma = fdToday(), tm = taskTimeLabel(due);
        const r = due.ymd === ma ? "Ma" : due.ymd === fdYmdL(fdPlusz(1)) ? "Holnap" : due.ymd === fdYmdL(fdPlusz(-1)) ? "Tegnap"
            : new Date(due.ymd + "T12:00:00").toLocaleDateString("hu-HU", due.ymd.slice(0, 4) === ma.slice(0, 4) ? { month: "short", day: "numeric" } : { year: "numeric", month: "short", day: "numeric" });
        return r + (tm ? " " + tm : "");
    }
    function tkRowHtml(t){
        const kesz = taskIsDone(t), due = taskDue(t), prio = taskPrio(t), varo = !!fdPipaIdo[t.id];
        const ma = fdToday(), lej = due && due.ymd < ma && !kesz, mai = due && due.ymd === ma && !kesz;
        const l = gtLists.find(x => x.id === t.listId), rp = taskRepeat(t);
        const jegyzet = (() => { if(isPgTask(t)){ try { return String((pgMeta(t) || {}).note || "").split("\n").map(x => x.trim()).find(Boolean) || ""; } catch(_){ return ""; } }
            const n = String(t.notes || "").split("\n").map(x => x.trim()).find(Boolean) || ""; return /^\{".*\}$/.test(n) ? "" : n; })();
        const al = [jegyzet ? escM(jegyzet) : "", rp ? "↻ " + escM(FD_REPEAT_LABEL(rp)) : "", ...taskTags(t).map(x => "#" + escM(x)), taskMetaOf(t).ufn ? "👤 " + escM(taskMetaOf(t).ufn) : ""].filter(Boolean).join(" · ");
        return `<div class="fd-row tk-sor${kesz ? " done" : ""}${lej ? " lej" : ""}${fdOpenId === t.id ? " open" : ""}${varo ? " fd-pipalva" : ""}" data-fdrow="${escM(t.id)}" data-fdsrc="${escM(t.listId || "")}" draggable="true" style="--lc:${fdListColor(t.listId)}">
            <label class="fd-check tk-kor" title="${kesz ? "Visszanyitás" : "Kész"}"><input type="checkbox" data-fdtoggle="${escM(t.id)}"${kesz || varo ? " checked" : ""} aria-label="Kész"><i>${tkIk("pipa", 3)}</i></label>
            <span class="tk-dat${lej ? " lej" : mai ? " ma" : ""}">${due ? `<span>${escM(tkDatumSzo({ ymd: due.ymd }))}</span>${taskTimeLabel(due) ? `<small>${escM(taskTimeLabel(due))}</small>` : ""}` : ""}</span>
            <span class="tk-cim"><b class="fd-title">${prio ? `<s class="tk-pr p${{ "Magas": 3, "Közepes": 2, "Alacsony": 1 }[prio]}" title="${escM(prio)} prioritás">${escM(FD_PRIO_MARK[prio] || "!")}</s>` : ""}${escM(t.title || "(névtelen feladat)")}</b>${al ? `<small>${al}</small>` : ""}</span>
            <span class="tk-lc">${!fdListSel && l ? `<i style="background:${fdListColor(l.id)}"></i>${escM(l.title)}` : ""}</span>
        </div>`;
    }
    function tkReszlHtml(t){
        const date = t.due ? String(t.due).substring(0, 10) : "", hm = taskTimeHM(t), prio = taskPrio(t), repKey = taskRepeat(t);
        const egyedi = repKey && !FD_REPEATS.some(([k]) => k === repKey);
        const l = gtLists.find(x => x.id === t.listId), kesz = taskIsDone(t);
        const datumSzo = date ? tkDatumSzo({ ymd: date, timed: false }) : "Nincs";
        const ert = (sel, felirat, elo) => `<span class="fx-r-ert tk-ert">${elo || ""}<span data-fxert>${escM(felirat)}</span>${tkIk("nyil", 2.2)}${sel}</span>`;
        const sor = (ik, cim, jobb, cls) => `<div class="tk-r-sor${cls ? " " + cls : ""}"><span class="tk-r-ik">${ik}</span><b>${cim}</b><span class="tk-r-j">${jobb}</span></div>`;
        return `<div class="fx-r tk-r-b" data-fddetail="${escM(t.id)}" style="--lc:${fdListColor(t.listId)}">
            <div class="tk-r-fej"><button type="button" class="tk-x" data-fdcancel aria-label="Bezárás" title="Bezárás (Esc)">${tkIk("x", 2)}</button></div>
            <div class="tk-r-cimsor"><button type="button" class="tk-r-kor${kesz ? " on" : ""}" data-fxkesz="${escM(t.id)}" title="${kesz ? "Visszanyitás" : "Kész"}" aria-label="${kesz ? "Visszanyitás" : "Kész"}">${tkIk("pipa", 3)}</button>
                <textarea class="fx-r-cim" data-fdf="title" rows="1" maxlength="500" aria-label="Feladat">${escM(t.title || "")}</textarea></div>
            <textarea class="fx-r-jegyz" data-fdf="note" rows="2" placeholder="Jegyzetek és leírás…">${escM(taskNote(t))}</textarea>
            <div class="tk-r-tul">
                ${sor(tkIk("aktiv"), "Állapot", ert(`<select data-tkst="${escM(t.id)}">${TK_ALLAPOT.map(([k, n, en]) => `<option value="${k}"${k === tkAllapot(t) ? " selected" : ""}>${escM(n)} – ${en}</option>`).join("")}</select>`, (TK_ALLAPOT.find(x => x[0] === tkAllapot(t)) || [])[1] || "", `<i class="tk-pont" style="background:${(TK_ALLAPOT.find(x => x[0] === tkAllapot(t)) || [])[3]}"></i>`))}
                ${sor(tkIk("nap"), "Dátum", `<label class="tk-pill fx-r-datum${date ? " on" : ""}">${escM(datumSzo)}<input type="date" data-fdf="date" value="${escM(date)}" aria-label="Dátum"></label>${date ? `<button type="button" class="tk-torl" data-tktorol="date" title="Dátum törlése">${tkIk("x", 2.2)}</button>` : ""}`)}
                ${sor(tkIk("ora"), "Időpont", `<input type="time" class="tk-ido-be${hm ? " on" : ""}" data-fdf="hm" value="${escM(hm)}" step="300" aria-label="Időpont">${hm ? `<button type="button" class="tk-torl" data-tktorol="hm" title="Időpont törlése">${tkIk("x", 2.2)}</button>` : ""}`)}
                ${sor(tkIk("ism"), "Ismétlés", ert(`<select data-fdf="rep">${FD_REPEATS.map(([k, lab]) => `<option value="${escM(k)}"${k === repKey ? " selected" : ""}>${escM(k ? lab : "Soha")}</option>`).join("")}${egyedi ? `<option value="${escM(repKey)}" selected>${escM(FD_REPEAT_LABEL(repKey))}</option>` : ""}</select>`, repKey ? FD_REPEAT_LABEL(repKey) : "Soha"))}
                ${sor(`<span style="color:${TK_PRIO_SZIN[prio] || "var(--tk-mute)"}">${tkIk("zaszlo")}</span>`, "Prioritás", ert(`<select data-fdf="prio"><option value=""${prio ? "" : " selected"}>Nincs</option>${FD_PRIOS.slice().reverse().map(o => `<option value="${escM(o)}"${o === prio ? " selected" : ""}>${escM(o)}</option>`).join("")}</select>`, prio || "Nincs", prio ? `<i class="tk-pont" style="background:${TK_PRIO_SZIN[prio]}"></i>` : ""))}
                ${sor(tkIk("lista"), "Lista", ert(`<select data-fxlista>${gtLists.slice().sort((a, b) => fdRank(a.id) - fdRank(b.id)).map(x => `<option value="${escM(x.id)}"${x.id === t.listId ? " selected" : ""}>${escM(x.title)}</option>`).join("")}</select>`, l ? l.title : "", `<i class="tk-pont" style="background:${fdListColor(t.listId)}"></i>`))}
                ${(() => { const m = taskMetaOf(t); return sor(tkIk("csoport"), "Ügyfél", `<input type="text" class="tk-cimke-be tk-uf-be${m.uf ? " van" : ""}" data-tkuf="${escM(t.id)}" list="tkUfL" value="${escM(m.ufn || "")}" placeholder="+ Ügyfél" autocomplete="off" aria-label="Ügyfél">${ufDatalist("tkUfL")}${m.uf ? `<button type="button" class="tk-uf-nyit" data-tkufnyit="${escM(m.uf)}" title="Az ügyfél adatlapja">Adatlap ↗</button>` : ""}`); })()}
                ${sor(tkIk("cimke"), "Címkék", `<input type="text" class="tk-cimke-be${taskTags(t).length ? " van" : ""}" data-fdf="tags" value="${escM(taskTags(t).join(", "))}" placeholder="+ Címke" maxlength="200" aria-label="Címkék (vesszővel elválasztva)">`)}
            </div>
            <div class="tk-r-alj"><span class="fx-r-allapot" data-fxallapot></span><button type="button" class="tk-torles-gomb" data-fddel="${escM(t.id)}" title="A feladat törlése">${tkIk("kuka", 2)}<span>Törlés</span></button></div>
        </div>`;
    }
    function tkShellHtml(){
        if(!gtLists.length && pgTasks.length && pgListId) gtLists = [{ id: pgListId, title: PG_LIST_TITLE }];
        if(fdListSel && !gtLists.some(l => l.id === fdListSel)) fdListSel = "";
        if(fdFilter === "het") fdFilter = "aktiv";
        const sorrend = gtLists.slice().sort((a, b) => fdRank(a.id) - fdRank(b.id));
        if(!fdAddListId || !gtLists.some(l => l.id === fdAddListId))
            fdAddListId = ((sorrend.find(l => l.id !== pgListId) || sorrend[0]) || {}).id || pgListId || "";
        const ma = fdToday(), mt = fxFul === "mt" && fxVanMt();
        const db = k => gtTasks.filter(t => fdInFilter(t, k)).length;
        // a fülek: Mind (nyitott + friss kész), Aktív, Kész
        const alap = gtTasks.filter(t => tkAlap(t) && fdInSide(t));
        const nyitott = alap.filter(t => !taskIsDone(t)), keszek = alap.filter(t => taskIsDone(t)).sort((a, b) => String(b.completed || "").localeCompare(String(a.completed || "")));
        const keszFriss = keszek.filter(tkFriss);
        // a kész feladatok csak a Ma (ma kipipáltak) és a Kész nézetben látszanak; máshol csak a nyitottak
        const keszFul = !fdListSel && fdFilter === "ma";
        const tab = fdFilter === "kesz" && !fdListSel ? "kesz" : keszFul ? tkTab : "aktiv";
        const fulDb = { mind: nyitott.length + keszFriss.length, aktiv: nyitott.length, kesz: keszek.length };
        const nyl = tab === "kesz" ? [] : nyitott, kl = tab === "aktiv" ? [] : tab === "kesz" ? keszek.slice(0, 200) : keszFriss;
        // csoportok a rendezés szerint
        let csop = [];
        if(tkSort === "prio"){
            const p = t => taskPrio(t) || "";
            csop = [["p3", "Magas prioritás", nyl.filter(t => p(t) === "Magas")], ["p2", "Közepes prioritás", nyl.filter(t => p(t) === "Közepes")],
                ["p1", "Alacsony prioritás", nyl.filter(t => p(t) === "Alacsony")], ["p0", "Prioritás nélkül", nyl.filter(t => !p(t))]].map(([k, n, l]) => [k, n, l.sort(taskSortKey)]);
        } else if(tkSort === "nev"){
            csop = [["abc", "Feladatok", nyl.slice().sort((a, b) => String(a.title || "").localeCompare(String(b.title || ""), "hu"))]];
        } else {
            const d = t => taskDue(t);
            csop = [["lej", "Lejárt", nyl.filter(t => d(t) && d(t).ymd < ma)], ["ma", "Ma", nyl.filter(t => d(t) && d(t).ymd === ma)],
                ["kes", "Később", nyl.filter(t => d(t) && d(t).ymd > ma).sort(taskSortKey).concat(nyl.filter(t => !d(t)))]].map(([k, n, l]) => [k, n, k === "kes" ? l : l.sort(taskSortKey)]);
        }
        csop.push(["kesz", "Kész", kl]);
        // a Ma nézetben, ha minden mai feladat kész: kedves üzenet a lista helyén (a ma kipipáltak alatta maradnak)
        const maKesz = !fdListSel && fdFilter === "ma" && tab !== "kesz" && !nyitott.length && !fdSearch && !fdPrio && !fdTag;
        const maKeszHtml = maKesz ? `<div class="tk-maKesz"><span class="tk-maKesz-ik">${tkIk("kesz", 2.4)}</span><b>Mára mindent letudtál!</b><span>Szép munka volt – pihenj egy kicsit, megérdemled. 🌿</span></div>` : "";
        const csopHtml = maKeszHtml + csop.filter(x => x[2].length).map(([k, n, l]) => { const csuk = tkCsuk.has(k);
            const ik = k === "lej" ? '<i class="tk-cs-pont"></i>' : k === "kesz" ? `<i class="tk-cs-pipa">${tkIk("pipa", 3)}</i>` : `<i class="tk-cs-nyil">${tkIk("nyil", 2.4)}</i>`;
            return `<section class="tk-cs tk-cs-${k}${csuk ? " csuk" : ""}"><button type="button" class="tk-cs-fej" data-tkcsuk="${k}" aria-expanded="${!csuk}">${ik}<span>${escM(n)}</span><em>${l.length}</em></button>
                ${csuk ? "" : `<div class="tk-cs-l">${l.map(tkRowHtml).join("")}</div>`}</section>`; }).join("")
            || `<div class="tk-ures">${tkIk(tab === "kesz" ? "kesz" : "aktiv", 1.6)}<b>${fdSearch || fdPrio || fdTag ? "Nincs a szűrésnek megfelelő feladat." : tab === "kesz" ? "Még nincs kész feladat." : "Nincs hátralévő feladat. 🎉"}</b><span>${tab === "kesz" ? "" : "Új feladatot a jobb felső „Új feladat” gombbal vehetsz fel."}</span></div>`;
        const selList = fdListSel && gtLists.find(l => l.id === fdListSel);
        const fejCim = mt ? "Akcióterv MT-knek" : selList ? selList.title : (TK_NEZET.find(f => f[0] === fdFilter) || [, "Mind"])[1];
        const fejSzin = selList ? fdListColor(selList.id) : mt ? "#7c3aed" : fdFilter === "lejart" ? "#e5484d" : fdFilter === "kesz" ? "#16a34a" : "";
        const lejDb = nyitott.filter(t => { const d = taskDue(t); return d && d.ymd < ma; }).length;
        const ot = !mt && fdOpenId && gtTasks.find(x => x.id === fdOpenId);
        const akN = typeof pgMyAkciok === "function" ? pgMyAkciok().filter(a => !a.done) : [];
        const szuroBel = `<label>Prioritás<select id="fdPrioSel"><option value=""${fdPrio ? "" : " selected"}>Mind</option>${FD_PRIOS.slice().reverse().map(o => `<option value="${escM(o)}"${o === fdPrio ? " selected" : ""}>${escM(o)}</option>`).join("")}</select></label>
                ${(() => { const c = fdAllTags(); return c.length ? `<label>Címke<select id="fdTagSel"><option value=""${fdTag ? "" : " selected"}>Mind</option>${c.map(x => `<option${x === fdTag ? " selected" : ""}>${escM(x)}</option>`).join("")}</select></label>` : ""; })()}
                ${fdPrio || fdTag ? `<button type="button" class="tk-szuro-x" data-tkszurox>Szűrés törlése</button>` : ""}`;
        const telon = window.matchMedia && matchMedia("(max-width:760px)").matches;
        // A Szűrő gomb panelje – ugyanolyan, mint a Jegyzeteknél: nézetek, listák, prioritás, címke (Kanbanban is innen szűrsz)
        const tkSzDb = (fdListSel ? 1 : 0) + (fdPrio ? 1 : 0) + (fdTag ? 1 : 0);
        const tkGy = (attr, on, szin, cim, dbx, ik) => `<button type="button" class="jg-gy${on ? " on" : ""}" ${attr}>${ik ? `<span class="tk-gy-ik">${ik}</span>` : `<i style="--c:${szin}"></i>`}<span class="n">${escM(cim)}</span><span class="d">${dbx || ""}</span></button>`;
        const tkSzuroPop = `<div class="jg-szpop tk-szuro-pop tk-szpop" role="dialog" aria-label="Szűrés"><nav class="card jg-sb">
                <h4>Nézetek</h4>${TK_NEZET.map(([k, n]) => tkGy(`data-fdfilter="${k}" data-fxful="sajat"`, !mt && !fdListSel && fdFilter === k, "", n, k === "kesz" ? "" : db(k), tkIk(k))).join("")}
                <h4>Listák</h4>${sorrend.map(l => tkGy(`data-fdlist="${escM(l.id)}" data-fxful="sajat"`, !mt && fdListSel === l.id, fdListColor(l.id), l.title, gtTasks.filter(t => t.listId === l.id && !taskIsDone(t)).length)).join("")}
                <h4>Prioritás</h4><div class="jg-evek">${["", ...FD_PRIOS.slice().reverse()].map(o => `<button type="button" class="jg-ev${fdPrio === o ? " on" : ""}" data-tkprio="${escM(o)}">${o ? escM(o) : "Mind"}</button>`).join("")}</div>
                ${(() => { const c = fdAllTags(); return c.length ? `<h4>Címke</h4><div class="jg-evek">${["", ...c].map(x => `<button type="button" class="jg-ev${fdTag === x ? " on" : ""}" data-tktag="${escM(x)}">${x ? "#" + escM(x) : "Mind"}</button>`).join("")}</div>` : ""; })()}
            </nav><div class="jg-szlab">${fdPrio || fdTag || fdListSel ? `<button type="button" class="jg-szx" data-tkszurox>Szűrők törlése</button>` : "<span></span>"}<button type="button" class="btn primary" data-fdmszuro>${mt ? "Kész" : `${fulDb[tab]} feladat mutatása`}</button></div></div>`;
        const mtNyitott = fxVanMt() ? pgAkciok.filter(a => a.leaderUid === pgOwnUid() && a.mtUid !== pgOwnUid() && !a.done).length : 0;
        // Telefonon a „Nézet és szűrés” alsó lap: minden beállítás egy helyen (a fejléc alatti sor elején lévő gombról nyílik)
        const tkSzLapHtml = () => { const cs = (attr, on, cim) => `<button type="button" class="tk-szl-c${on ? " on" : ""}" ${attr}>${cim}</button>`;
            const c = fdAllTags();
            return `<div class="tk-szl-h" data-fdmszuro></div><div class="tk-szl" role="dialog" aria-label="Nézet és szűrés"><span class="tk-szl-fog" aria-hidden="true"></span>
                <div class="tk-szl-fej"><b>Nézet és szűrés</b>${tkSzDb ? `<button type="button" class="tk-szl-x" data-tkszurox>Szűrők törlése</button>` : ""}</div>
                <h4>Nézet</h4><div class="sf-seg tk-szl-seg" role="tablist" aria-label="Nézet"><button type="button" role="tab" class="${tkKanban ? "" : "on"}" data-tkkanban="0" aria-selected="${!tkKanban}">Lista</button><button type="button" role="tab" class="${tkKanban ? "on" : ""}" data-tkkanban="1" aria-selected="${tkKanban}">Kanban</button></div>
                ${tkKanban ? "" : `<h4>Rendezés</h4><div class="tk-szl-cs">${[["datum", "Dátum"], ["prio", "Prioritás"], ["nev", "Név"]].map(([k, n]) => cs(`data-tksort="${k}"`, tkSort === k, n)).join("")}</div>`}
                <h4>Lista</h4><div class="tk-szl-cs">${cs('data-fdfilter="aktiv" data-fxful="sajat"', !mt && !fdListSel && fdFilter !== "kesz", "Összes")}${sorrend.map(l => cs(`data-fdlist="${escM(l.id)}" data-fxful="sajat"`, !mt && fdListSel === l.id, `<i class="tk-lp" style="background:${fdListColor(l.id)}"></i>${escM(l.title)}`)).join("")}${cs('data-fdfilter="kesz" data-fxful="sajat"', !mt && !fdListSel && fdFilter === "kesz", "✓ Kész")}${cs("data-tkujlista", false, "+ Új lista")}</div>
                ${fxVanMt() ? `<h4>Csapat</h4><div class="tk-szl-cs">${cs('data-fxful="mt" data-fxmtsz=""', mt && !fxMtSz, `Akcióterv MT-knek${mtNyitott ? ` · ${mtNyitott}` : ""}`)}${fxAkMunkatarsak().slice().sort((x, y) => String(x.name || x.email).localeCompare(String(y.name || y.email), "hu")).map(e => cs(`data-fxful="mt" data-fxmtsz="${escM(e.uid)}"`, mt && fxMtSz === e.uid, escM(e.name || e.email || ""))).join("")}</div>` : ""}
                <h4>Prioritás</h4><div class="tk-szl-cs">${["", ...FD_PRIOS.slice().reverse()].map(o => cs(`data-tkprio="${escM(o)}"`, fdPrio === o, o ? escM(o) : "Mind")).join("")}</div>
                ${c.length ? `<h4>Címke</h4><div class="tk-szl-cs">${["", ...c].map(x => cs(`data-tktag="${escM(x)}"`, fdTag === x, x ? "#" + escM(x) : "Mind")).join("")}</div>` : ""}
                <div class="tk-szl-m"><button type="button" data-tkfrissit>Frissítés a Google Tasksból</button><a href="https://tasks.google.com/" target="_blank" rel="noopener">Megnyitás a Google Tasksban ↗</a></div>
                <button type="button" class="btn primary tk-szl-ok" data-fdmszuro>${fulDb[tab]} feladat mutatása</button></div>`; };
        return `
        ${taskMetaError ? `<div class="card jg-err"><div class="card-body"><b>A prioritás és az ismétlődés nem érhető el.</b> A feladatok címe és határideje a Google Tasksból rendben megjön, de a prioritást, az időpontot és az ismétlődést az app a saját táblájában tárolja – azt most nem sikerült beolvasni: ${escM(taskMetaError)}</div></div>` : ""}
        <div class="fx tk${ot ? " tk-nyitott" : ""}${tkKanban && !mt ? " tk-kb-mod" : ""}">
            <div class="tk-fej">
                <div class="tk-fej-t"><h2>Feladatok</h2><p>${gtTasks.filter(t => !taskIsDone(t)).length} hátra${db("lejart") ? ` · <b>${db("lejart")} lejárt</b>` : ""} · a Google Tasks listáid egy helyen</p></div>
                ${mt ? "" : `<div class="tk-eszk">
                    <label class="tk-ker">${tkIk("ker", 2)}<input type="search" id="fdSearch" placeholder="Keresés a feladatok között…" value="${escM(fdSearch)}" aria-label="Keresés a feladatok között"></label>
                    <span class="tk-szuro-w jg-szw"><button type="button" class="btn jg-szgomb tk-szgomb${fdMobSzuro ? " on" : ""}" data-fdmszuro aria-pressed="${fdMobSzuro}" aria-expanded="${fdMobSzuro}" title="Szűrés nézet, lista, prioritás és címke szerint">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16l-6 7v6l-4 2v-8z"/></svg>Szűrő${tkSzDb ? `<em>${tkSzDb}</em>` : ""}</button>
                        ${fdMobSzuro && !telon ? tkSzuroPop : ""}</span>
                    <div class="sf-seg tk-nezv" role="tablist" aria-label="Nézet"><button type="button" role="tab" class="${tkKanban ? "" : "on"}" data-tkkanban="0" aria-selected="${!tkKanban}">Lista</button><button type="button" role="tab" class="${tkKanban ? "on" : ""}" data-tkkanban="1" aria-selected="${tkKanban}">Kanban</button></div>
                    <label class="tk-rend tk-rend-fent${tkKanban ? " tk-rejt" : ""}">${tkIk("rend", 2)}<span>${{ datum: "Dátum szerint", prio: "Prioritás szerint", nev: "Név szerint" }[tkSort] || "Dátum szerint"}</span><select id="tkSort" aria-label="Rendezés">${[["datum", "Dátum szerint"], ["prio", "Prioritás szerint"], ["nev", "Név szerint"]].map(([k, n]) => `<option value="${k}"${tkSort === k ? " selected" : ""}>${n}</option>`).join("")}</select>${tkIk("nyil", 2.4)}</label>
                    <span class="tk-tobb-w"><button type="button" class="tk-ikg${tkTobb ? " on" : ""}" data-tktobb title="Továbbiak" aria-label="Továbbiak">${tkIk("tobb", 2.4)}</button>
                        ${tkTobb ? `<span class="tk-menu" role="menu"><button type="button" data-tkfrissit role="menuitem">Frissítés a Google Tasksból</button><button type="button" data-tkujlista role="menuitem">Új lista…</button><a href="https://tasks.google.com/" target="_blank" rel="noopener" role="menuitem">Megnyitás a Google Tasksban ↗</a></span>` : ""}</span>
                    <button type="button" class="tk-uj" data-fdfab>${tkIk("plusz", 2.6)}<span>Új feladat</span></button>
                </div>`}
            </div>
            ${fdMobSzuro && telon ? tkSzLapHtml() : ""}
            <div class="tk-racs">
            <nav class="tk-bal" aria-label="Feladat-nézetek">
                <section class="tk-doboz tk-doboz-nez"><div class="tk-bal-c"><span>Nézetek</span></div><div class="tk-doboz-b">
                ${TK_NEZET.map(([k, n]) => { const c = k === "kesz" ? 0 : db(k);
                    return `<button type="button" class="tk-bg${!mt && !fdListSel && fdFilter === k ? " on" : ""}${k === "lejart" ? " lej" : ""}${k === "kesz" ? " tk-bg-kesz" : ""}" data-fdfilter="${k}" data-fxful="sajat"><span class="tk-bg-ik">${tkIk(k)}</span><span class="tk-bg-n">${n}</span>${c ? `<em>${c}</em>` : ""}</button>`; }).join("")}
                </div></section>
                <section class="tk-doboz tk-doboz-lista"><div class="tk-bal-c"><span>Listák</span><button type="button" class="tk-ujlista" data-tkujlista title="Új lista" aria-label="Új lista">${tkIk("plusz", 2.2)}</button></div><div class="tk-doboz-b">
                ${sorrend.map(l => { const n = gtTasks.filter(t => t.listId === l.id && !taskIsDone(t)).length;
                    return `<button type="button" class="tk-bg${!mt && fdListSel === l.id ? " on" : ""}" data-fdlist="${escM(l.id)}" data-fxful="sajat" data-fdgroup="${escM(l.id)}" title="${escM(l.title)}"><span class="tk-bg-ik"><i class="tk-lp" style="background:${fdListColor(l.id)}"></i></span><span class="tk-bg-n">${escM(l.title)}</span>${n ? `<em>${n}</em>` : ""}</button>`; }).join("")}
                </div></section>
                ${fxVanMt() ? `<section class="tk-doboz tk-doboz-cs"><div class="tk-bal-c"><span>Csapat</span></div><div class="tk-doboz-b">
                    <button type="button" class="tk-bg${mt && !fxMtSz ? " on" : ""}" data-fxful="mt" data-fxmtsz=""><span class="tk-bg-ik">${tkIk("csoport")}</span><span class="tk-bg-n">Akcióterv MT-knek</span>${mtNyitott ? `<em>${mtNyitott}</em>` : ""}</button>
                    ${fxAkMunkatarsak().slice().sort((x, y) => String(x.name || x.email).localeCompare(String(y.name || y.email), "hu")).map(e => { const n = pgAkciok.filter(a => a.leaderUid === pgOwnUid() && a.mtUid === e.uid && !a.done).length;
                        return `<button type="button" class="tk-bg tk-bg-mt${fxMtSz === e.uid ? " on" : ""}" data-fxful="mt" data-fxmtsz="${escM(e.uid)}"><span class="tk-bg-ik"><i class="tk-av">${escM(fxMono(e.name || e.email))}</i></span><span class="tk-bg-n">${escM(e.name || e.email || "")}</span>${n ? `<em>${n}</em>` : ""}</button>`; }).join("")}</div></section>` : ""}
            </nav>
            <section class="tk-kozep">
                <div class="tk-kfej">
                    <span class="tk-kfej-ik"${fejSzin ? ` style="--tkf:${fejSzin}"` : ""}>${tkIk(mt ? "csoport" : "pipa", 2.8)}</span>
                    <b>${escM(fejCim)}</b><em>${mt ? `${mtNyitott} nyitott` : `${fulDb[tab]} feladat${lejDb && tab !== "kesz" ? ` · <i>${lejDb} lejárt</i>` : ""}`}</em>
                ${mt ? `</div><div class="tk-lista tk-mt">${fxMtLapHtml()}</div>` : `
                    ${keszFul && !tkKanban ? "" : `<span class="tk-fulek-he"></span>`}<div class="tk-fulek${keszFul && !tkKanban ? "" : " tk-rejt"}" role="tablist">${[["mind", "Mind"], ["aktiv", "Aktív"], ["kesz", "Kész"]].map(([k, n]) => `<button type="button" role="tab" class="${tab === k ? "on" : ""}" data-tktab="${k}" aria-selected="${tab === k}">${n}<em>${fulDb[k]}</em></button>`).join("")}</div>
                </div>
                ${tkKanban ? `<div class="tk-lista fx-lista tk-kb-w">${tkKanbanHtml(nyitott, fdFilter === "kesz" && !fdListSel ? keszek.slice(0, 200) : keszFriss)}</div>` : `<div class="tk-lista fx-lista">
                    ${akN.length && tab !== "kesz" ? `<section class="card pg-card fx-ak tk-ak"><div class="card-head"><h2>Akcióterv és feladat</h2><span class="pg-count">${akN.length} nyitott · a vezetődtől / Bedolgozásból</span></div><div class="card-body"><div class="pg-ak-list">${akN.map(pgAkcioRowHtml).join("")}</div></div></section>` : ""}
                    ${csopHtml}
                </div>`}`}
            </section>
            ${ot ? `<div class="tk-r-hatter" data-fdcancel></div><aside class="tk-r" role="dialog" aria-label="Részletek">${tkReszlHtml(ot)}</aside>`
                : `<aside class="tk-r tk-r-ures" aria-label="Részletek"><div class="tk-r-ures-b">
                    <span class="tk-r-ures-ik">${tkIk("aktiv", 1.7)}</span><b>Nincs kiválasztott feladat</b><span>Kattints egy feladatra – itt látod és szerkesztheted a dátumát, időpontját, prioritását és listáját.</span>
                    <div class="tk-r-ossz">${[["ma", "Ma esedékes"], ["lejart", "Lejárt"], ["kozelgo", "Közelgő"]].map(([k, n]) => `<button type="button" data-fdfilter="${k}" data-fxful="sajat"${k === "lejart" && db(k) ? ' class="lej"' : ""}><span>${tkIk(k)}</span>${n}<em>${db(k)}</em></button>`).join("")}</div>
                    ${mt ? "" : `<button type="button" class="tk-uj tk-uj-k" data-fdfab>${tkIk("plusz", 2.6)}<span>Új feladat</span></button>`}</div></aside>`}
            </div>
        </div>`;
    }
    function fdShellHtml(){ return tkShellHtml(); }
    function fdShellHtmlRegi(){
        if(!gtLists.length && pgTasks.length && pgListId) gtLists = [{ id: pgListId, title: PG_LIST_TITLE }];
        if(fdListSel && !gtLists.some(l => l.id === fdListSel)) fdListSel = "";
        const sorrend = gtLists.slice().sort((a, b) => fdRank(a.id) - fdRank(b.id));
        // új feladat alapból az első saját listába (nem a PG Modul listájába)
        if(!fdAddListId || !gtLists.some(l => l.id === fdAddListId))
            fdAddListId = ((sorrend.find(l => l.id !== pgListId) || sorrend[0]) || {}).id || pgListId || "";
        const addList = fdListSel || fdAddListId;
        const listaban = t => !fdListSel || t.listId === fdListSel;
        const nyitott = gtTasks.filter(t => !taskIsDone(t) && listaban(t) && fdInSide(t));
        const ma = fdToday(), holnap = fdYmdL(fdPlusz(1));
        const csop = { lej: [], ma: [], holnap: [], kes: [], nincs: [] };
        for(const t of nyitott){ const d = taskDue(t);
            if(!d) csop.nincs.push(t); else if(d.ymd < ma) csop.lej.push(t); else if(d.ymd === ma) csop.ma.push(t); else if(d.ymd === holnap) csop.holnap.push(t); else csop.kes.push(t); }
        const lathato = gtTasks.filter(t => listaban(t) && fdVisible(t));
        const lv = new Set(lathato.map(t => t.id));
        const szakaszok = fdFilter === "kesz"
            ? [["kesz", "Kész", lathato.sort((a, b) => String(b.completed || "").localeCompare(String(a.completed || "")))]]
            : [["lej", "Lejárt", csop.lej], ["ma", "Ma · " + fdNapSzo(ma).replace("Ma", new Date().toLocaleDateString("hu-HU", { month: "short", day: "numeric" })), csop.ma],
               ["holnap", "Holnap", csop.holnap], ["kes", "Később", csop.kes], ["nincs", "Nincs határidő", csop.nincs]]
                .map(([k, n, l]) => [k, n, l.filter(t => lv.has(t.id)).sort(taskSortKey)]);
        // napokra bontás: Lejárt, Ma, Holnap, majd minden további nap külön, végül Határidő nélkül
        const HETNAP = ["vasárnap", "hétfő", "kedd", "szerda", "csütörtök", "péntek", "szombat"];
        const hosszu = ymd => { const d = new Date(ymd + "T12:00:00"); return d.toLocaleDateString("hu-HU", { month: "short", day: "numeric" }); };
        const nagy = ymd => { const d = new Date(ymd + "T12:00:00"), k = Math.round((d - new Date(ma + "T12:00:00")) / 864e5);
            return k > 1 && k < 7 ? HETNAP[d.getDay()].replace(/^./, c => c.toUpperCase()) : d.toLocaleDateString("hu-HU", { month: "short", day: "numeric" }).replace(/^./, c => c.toUpperCase()); };
        let napok = [];
        if(fdFilter !== "kesz"){
            const lnap = szakaszok.find(x => x[0] === "lej")[2], mnap = szakaszok.find(x => x[0] === "ma")[2], hnap = szakaszok.find(x => x[0] === "holnap")[2], knap = szakaszok.find(x => x[0] === "kes")[2], nn = szakaszok.find(x => x[0] === "nincs")[2];
            const evszam = ymd => ymd.slice(0, 4) !== ma.slice(0, 4) ? " " + ymd.slice(0, 4) + "." : "";
            if(lnap.length) napok.push(["lej", "Lejárt", `${lnap.length} feladat`, lnap]);
            if(mnap.length) napok.push(["ma", "Ma", `${HETNAP[new Date(ma + "T12:00:00").getDay()]}, ${hosszu(ma)}`, mnap]);
            const kes = hnap.concat(knap).sort(taskSortKey).concat(nn);
            if(kes.length) napok.push(["kes", "Később", `${kes.length} feladat`, kes]);

        }
        const idoSz = { lej: ["lej"], ma: ["ma"], holnap: ["kes"], kes: ["kes"] }[fxIdo];
        const thead = `<div class="fx-thead" aria-hidden="true"><span></span><span>Feladat</span><span>Határidő</span><span>Idő</span><span>Ismétlés</span><span>Lista</span><span>Prioritás</span></div>`;
        const torzs = (fdFilter === "kesz" ? szakaszok.filter(x => x[2].length).map(([k, n, l]) => [k, n, "", l]) : napok.filter(x => !idoSz || idoSz.includes(x[0]))).map(([k, n, al, l]) =>
            `<div class="pg-group fx-cim fx-nap${k === "lej" ? " lej" : ""}" id="fxSz-${k}"><span>${escM(n)}</span><span>${escM(al || String(l.length))}</span></div>
             <div class="fx-sorok">${l.map(fxRowHtml).join("")}</div>`).join("")
            || `<div class="pg-empty fx-ures">${fdSearch || fdPrio || fdTag ? "Nincs a szűrésnek megfelelő feladat." : fdFilter === "kesz" ? "Még nincs kész feladat." : "Nincs hátralévő feladat. 🎉"}</div>`;
        // a számláló dobozok második sora: a legközelebbi feladat / időpont
        const elso = l => l.slice().sort(taskSortKey)[0];
        const kpiAl = { lej: (elso(csop.lej) || {}).title || "", ma: (() => { const t = csop.ma.slice().sort(taskSortKey).find(x => taskTimeLabel(taskDue(x))); return t ? "következő: " + taskTimeLabel(taskDue(t)) : ((elso(csop.ma) || {}).title || ""); })(),
            holnap: (() => { const t = elso(csop.holnap); if(!t) return ""; const tm = taskTimeLabel(taskDue(t)); return (tm ? tm + " " : "") + (t.title || ""); })(),
            kes: csop.nincs.length ? `+ ${csop.nincs.length} határidő nélkül` : ((elso(csop.kes) || {}).title || "") };
        const szaml = [["lej", "Lejárt", csop.lej.length], ["ma", "Ma", csop.ma.length], ["holnap", "Holnap", csop.holnap.length], ["kes", "Később", csop.kes.length + csop.nincs.length]];
        const db = k => gtTasks.filter(t => fdInFilter(t, k) && fdInSide(t)).length;
        const selList = fdListSel && gtLists.find(l => l.id === fdListSel);
        const fejCim = fxFul === "mt" && fxVanMt() ? "Akcióterv MT-knek" : selList ? selList.title : fdFilter === "aktiv" ? "Feladatok" : (FX_NEZET.find(f => f[0] === fdFilter) || [, "Feladatok"])[1];
        const osszHatra = gtTasks.filter(t => !taskIsDone(t)).length, osszLej = gtTasks.filter(t => { const d = taskDue(t); return d && !taskIsDone(t) && d.ymd < ma; }).length;
        const ot = fdOpenId && gtTasks.find(x => x.id === fdOpenId);
        const ikon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
        return `
        ${taskMetaError ? `<div class="card jg-err"><div class="card-body">
            <b>A prioritás és az ismétlődés nem érhető el.</b>
            A feladatok címe és határideje a Google Tasksból rendben megjön, de a prioritást, az
            időpontot és az ismétlődést az app a saját táblájában tárolja – azt most nem sikerült
            beolvasni: ${escM(taskMetaError)}
        </div></div>` : ""}
        <div class="fx${ot ? " fx-nyitott" : ""}${fdMobSzuro ? " fx-szuro" : ""}${fxFul === "mt" && fxVanMt() ? " fx-mt-mod" : ""}">
            <div class="pg-hero fx-fej">
                <div class="pg-hero-txt"><h2>${escM(fejCim)}</h2><p>${osszHatra} hátra${osszLej ? ` · <b class="fx-lejszo">${osszLej} lejárt</b>` : ""}<span class="fx-gtszo"> · a Google Tasks listáid egy helyen</span></p></div>
                <div class="fx-eszk">
                    <button type="button" class="fx-ujgomb" data-fdfab><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>Új feladat</button>
                    <input type="search" id="fdSearch" placeholder="Keresés…" value="${escM(fdSearch)}" aria-label="Keresés a feladatok között">
                    <button type="button" class="fx-szg${fdMobSzuro ? " on" : ""}${fdPrio || fdTag ? " jel" : ""}" data-fdmszuro aria-pressed="${fdMobSzuro}" title="Szűrés prioritás / címke szerint">${sfIkon('szuro')}Szűrő</button>
                    <select id="fdPrioSel" title="Prioritás szerint"><option value=""${fdPrio ? "" : " selected"}>Prioritás</option>
                        ${FD_PRIOS.map(o => `<option value="${escM(o)}"${o === fdPrio ? " selected" : ""}>${escM(FD_PRIO_MARK[o])} ${escM(o)}</option>`).join("")}</select>
                    ${(() => { const c = fdAllTags(); return c.length ? `<select id="fdTagSel" title="Címke szerint"><option value=""${fdTag ? "" : " selected"}>Címke</option>
                        ${c.map(x => `<option${x === fdTag ? " selected" : ""}>${escM(x)}</option>`).join("")}</select>` : ""; })()}
                </div>
            </div>
            ${fxFoFulek()}
            ${fxFul === "mt" && fxVanMt() ? `<div class="fx-mt-regi">${fxMtFulHtml()}</div>` : ""}
            <div class="pg-tabs fx-tabs" role="tablist">
                <button type="button" class="pg-tab${!fdListSel && fdFilter !== "kesz" ? " active" : ""}" data-fdfilter="aktiv">Összes${db("aktiv") ? ` <span class="pg-badge">${db("aktiv")}</span>` : ""}</button>
                ${sorrend.map(l => { const n = gtTasks.filter(t => t.listId === l.id && !taskIsDone(t)).length;
                    return `<button type="button" class="pg-tab${fdListSel === l.id ? " active" : ""}" data-fdlist="${escM(l.id)}" data-fdgroup="${escM(l.id)}" title="${escM(l.title)}" style="--lc:${fdListColor(l.id)}"><i class="fx-lp"></i>${escM(l.title)}${n ? ` <span class="pg-badge">${n}</span>` : ""}</button>`; }).join("")}
                <button type="button" class="pg-tab${!fdListSel && fdFilter === "kesz" ? " active" : ""}" data-fdfilter="kesz">✓ Kész</button>
            </div>
            <div class="fx-racs${ot ? " van-r" : ""}">
                <nav class="fx-bal" aria-label="Feladat-nézetek">
                    <div class="fx-bal-c">Nézetek</div>
                    ${[["aktiv", "Mind", "📥"], ["ma", "Ma", "☀"], ["lejart", "Lejárt", "⚠"], ["het", "Ezen a héten", "📅"], ["kesz", "Kész", "✓"]].map(([k, n, ik]) => { const c = k === "kesz" ? 0 : db(k);
                        return `<button type="button" class="${fxFul !== "mt" && !fdListSel && fdFilter === k ? "on" : ""}${k === "lejart" && c ? " lej" : ""}" data-fdfilter="${k}" data-fxful="sajat"><span class="ik">${ik}</span>${n}${c ? `<em>${c}</em>` : ""}</button>`; }).join("")}
                    <div class="fx-bal-c">Listák</div>
                    ${sorrend.map(l => { const n = gtTasks.filter(t => t.listId === l.id && !taskIsDone(t)).length;
                        return `<button type="button" class="${fxFul !== "mt" && fdListSel === l.id ? "on" : ""}" data-fdlist="${escM(l.id)}" data-fxful="sajat" data-fdgroup="${escM(l.id)}" style="--lc:${fdListColor(l.id)}"><i class="fx-lp"></i>${escM(l.title)}${n ? `<em>${n}</em>` : ""}</button>`; }).join("")}
                    ${fxVanMt() ? `<div class="fx-bal-c">Csapat</div><button type="button" data-fxful="mt" data-fxmtsz="" class="${fxFul === "mt" && !fxMtSz ? "on" : ""}"><span class="ik">👥</span>Akcióterv MT-knek${(() => { const n = pgAkciok.filter(a => a.leaderUid === pgOwnUid() && a.mtUid !== pgOwnUid() && !a.done).length; return n ? `<em class="b">${n}</em>` : ""; })()}</button>
                        ${fxFul === "mt" ? fxAkMunkatarsak().slice().sort((x, y) => String(x.name || x.email).localeCompare(String(y.name || y.email), "hu")).map(e => { const n = pgAkciok.filter(a => a.leaderUid === pgOwnUid() && a.mtUid === e.uid && !a.done).length;
                            return `<button type="button" class="fx-bal-mt${fxMtSz === e.uid ? " on" : ""}" data-fxful="mt" data-fxmtsz="${escM(e.uid)}"><i class="fx-mt-av">${escM(fxMono(e.name || e.email))}</i>${escM(e.name || e.email || "")}${n ? `<em>${n}</em>` : ""}</button>`; }).join("") : ""}` : ""}
                </nav>
                <div class="fx-kozep">
                    ${fxFul === "mt" && fxVanMt() ? `<div class="fx-mt2-w">${fxMtLapHtml()}</div>` : ""}
                    <button type="button" class="fx-malc" data-fxlistlap>${escM(selList ? selList.title : fdFilter === "kesz" ? "Kész" : "Összes lista")} · ${selList ? gtTasks.filter(t => t.listId === selList.id && !taskIsDone(t)).length : db("aktiv")} feladat${fdPrio || fdTag ? " · szűrve" : ""}</button>
                    ${fxListLap ? `<div class="fx-llap-h" data-fxlistlapzar></div><div class="fx-llap" role="dialog" aria-label="Lista"><div class="fx-llap-fog"></div><b>Lista</b><div class="fx-ml-k">
                        <button type="button" class="${!fdListSel && fdFilter !== "kesz" ? "on" : ""}" data-fdfilter="aktiv">${sfIkonLap('lista', 'acel')}<b>Összes</b><small>${db("aktiv") || ""}</small></button>
                        ${sorrend.map((l, j) => { const n = gtTasks.filter(t => t.listId === l.id && !taskIsDone(t)).length;
                            return `<button type="button" class="${fdListSel === l.id ? "on" : ""}" data-fdlist="${escM(l.id)}">${sfIkonLap('lista', ['kek', 'teal', 'narancs', 'cian', 'indigo', 'piros', 'borosty'][j % 7])}<b>${escM(l.title)}</b><small>${n || ""}</small></button>`; }).join("")}
                        <button type="button" class="${!fdListSel && fdFilter === "kesz" ? "on" : ""}" data-fdfilter="kesz">${sfIkonLap('pipa', 'zold')}<b>Kész</b><small></small></button>
                    </div></div>` : ""}
                    ${fdFilter === "kesz" ? "" : `<div class="fx-szaml">${szaml.map(([k, n, v]) => `<button type="button" class="card fx-ik fx-kpi${fxIdo === k ? " on" : ""}${k === "lej" && v ? " lej" : ""}" data-fxido="${k}" style="--c:${FX_IDO[k][0]}" aria-pressed="${fxIdo === k}"><span class="fx-kh">${n}</span><span class="fx-ik-ic">${FX_IDO[k][1]}</span><span class="fx-kb"><b>${v}</b><span>${n}</span><em>${escM(kpiAl[k] || "")}</em></span></button>`).join("")}</div>`}
                    ${(() => { const ak = (typeof pgMyAkciok === 'function' ? pgMyAkciok() : []).filter(a => !a.done);
                        return ak.length && fdFilter !== "kesz" ? `<section class="card pg-card fx-ak"><div class="card-head"><h2><span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h4l2 3h4l2-3h4"/><path d="M5 6h14l2 6v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6z"/></svg></span>Akcióterv és feladat</h2><span class="pg-count">${ak.length} nyitott · a vezetődtől / Bedolgozásból</span></div>
                            <div class="card-body"><div class="pg-ak-list">${ak.map(pgAkcioRowHtml).join("")}</div></div></section>` : ""; })()}
                    <section class="card pg-card fx-lap">
                        <div class="card-head"><h2><span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11"/><path d="m3 6 1.5 1.5L7.5 4.5"/><path d="m3 12 1.5 1.5L7.5 10.5"/><path d="m3 18 1.5 1.5L7.5 16.5"/></svg></span>${fdFilter === "kesz" ? "Kész feladatok" : "Teendők"}</h2><span class="pg-count">${lathato.filter(t => fdFilter === "kesz" || !taskIsDone(t)).length} feladat</span></div>
                        <div class="card-body fx-lista">${thead}${torzs}</div>
                    </section>

                </div>
                ${ot ? `<div class="fd-lap-h" data-fdcancel></div><div class="fd-lap fx-reszl card" role="dialog" aria-label="Részletek"><div class="fd-lap-fogo"></div><div class="fx-r-fejsor"><span class="fx-r-fc">Részletek</span><button type="button" class="fx-x" data-fdcancel aria-label="Bezárás" title="Bezárás (Esc)">×</button></div>${fxReszlHtml(ot)}</div>`
                    : `<div class="card fx-reszl-ures">Válassz ki egy feladatot – itt szerkesztheted a határidejét, időpontját, listáját és jegyzetét.</div>`}
            </div>
            ${fdMobUj ? `<div class="fx-uj-h" data-fxujzar></div><div class="fx-ujlap" role="dialog" aria-label="Új feladat">
                <div class="fx-ujlap-fej"><b>Új feladat</b><button type="button" class="fx-x" data-fxujzar aria-label="Bezárás">×</button></div>
                <div class="fd-uj" style="--lc:${fdListColor(addList)}">
                    <label class="fd-uj-sor"><span class="fd-uj-kor" aria-hidden="true"></span>
                        <input type="text" id="fdInput" placeholder="pl. „holnap 9-kor hívás Kovács”" maxlength="500" autocomplete="off" enterkeyhint="done"></label>
                    <div class="fd-uj-chipek" id="fdUjChipek">
                        <span class="fd-uj-talalt" id="fdUjTalalt" hidden></span>
                        ${[["ma","Ma"],["holnap","Holnap"],["hetvege","Hétvége"],["jovohet","Jövő hét"]].map(([k, l]) => `<button type="button" data-fdujnap="${k}"${fdUjNap === k ? ' class="on"' : ""}>${l}</button>`).join("")}
                        ${gtLists.length > 1 && !fdListSel ? `<select id="fdList" title="Melyik listába kerüljön">${sorrend.map(l => `<option value="${escM(l.id)}"${l.id === fdAddListId ? " selected" : ""}>${escM(l.title)}</option>`).join("")}</select>` : ""}
                    </div>
                </div>
                <div class="fx-ujlap-alj"><span>${selList ? "Lista: " + escM(selList.title) : "Enter: hozzáadás, és jöhet a következő"}</span><button type="button" class="btn primary" data-fxujment>Hozzáadás</button></div>
            </div>` : ""}
            <button type="button" class="fx-fab" data-fdfab title="Új feladat" aria-label="Új feladat">${ikon}</button>
        </div>`;
    }

    // görgetéskor a nagy cím helyett a felső sor közepén kicsiben (mint az iPhone-on)
    window.addEventListener("scroll", () => { const d = document.querySelector(".rm-reszlet .rm-dtb"), h = document.querySelector(".rm-reszlet .rm-fej h1");
        if (d && h) d.classList.toggle("kicsi", h.getBoundingClientRect().bottom < d.getBoundingClientRect().bottom); }, { passive:true });
    // a fejléc szűrő gombja (kereső mellett) a Prioritás / Címke választót nyitja; aktív szűrőnél pötty
    document.addEventListener("click", e => { if(!e.target.closest || !e.target.closest("#mbSzuro")) return; fdMobSzuro = !fdMobSzuro; renderFeladatok(); });
    const fxSzuroGomb = () => { const g = document.getElementById("mbSzuro"); if(!g) return;
        const h = !document.querySelector("#page-feladatok:not([hidden])"); if (g.hidden !== h) g.hidden = h;
        g.classList.toggle("jel", !!(fdPrio || fdTag || fdListSel || (fdFilter === "kesz") || (typeof tkSort !== "undefined" && tkSort && tkSort !== "datum"))); g.classList.toggle("on", fdMobSzuro); };
    setInterval(fxSzuroGomb, 400);
    function fdMobFel(){ if(window.matchMedia && matchMedia("(max-width:760px)").matches) window.scrollTo(0, 0); }
    // A Feladatok oldal a képernyő magasságát tölti ki: a lap nem görög, csak a feladatlista (és a részletek).
    function fxMeret(){
        const pg = document.getElementById('page-feladatok'), fx = pg && pg.querySelector('.fx'); if(!fx || pg.hidden) return;
        const top = fx.getBoundingClientRect().top + window.scrollY;
        // gépen alul ugyanott ér véget, ahol a menü (lebegő menünél a keret 10px-e, különben az egységes 14px)
        const alul = window.innerWidth <= 760 ? 24 : 10;   // egységes 10px a képernyő szélén
        fx.style.height = Math.max(320, window.innerHeight - top - alul) + 'px'; fx.classList.add('fx-fix'); fxZar();
    }
    // a lap görgetés-zára csak addig él, amíg a Feladatok látszik
    function fxZar(){ const pg = document.getElementById('page-feladatok');
        const kell = !!(pg && !pg.hidden && pg.querySelector('.fx-fix'));
        if(document.documentElement.classList.contains('sf-fx-zar') !== kell) document.documentElement.classList.toggle('sf-fx-zar', kell); }
    (() => { const pg = document.getElementById('page-feladatok'); if(pg) new MutationObserver(fxZar).observe(pg, { attributes: true, attributeFilter: ['hidden'] }); })();
    window.addEventListener('resize', () => fxMeret());
    function renderFeladatok(){
        const body = document.getElementById("feladatokBody"); if(!body) return;
        const focus = document.activeElement;
        const keepSearch = focus && (focus.id === "fdSearch" || focus.id === "fdSearchM");
        const keepId = keepSearch ? focus.id : "";
        const selStart = keepSearch ? focus.selectionStart : 0;
        const regiLista = body.querySelector('.fx-lista'), listaPoz = regiLista ? regiLista.scrollTop : 0;
        body.innerHTML = fdShellHtml();
        fxMeret(); const ujLista = body.querySelector('.fx-lista'); if(ujLista && listaPoz) ujLista.scrollTop = listaPoz;
        wireFeladatok();
        if(fdUjFokusz){ fdUjFokusz = false; const ni = document.getElementById("fdInput"); if(ni){ ni.focus(); ni.scrollIntoView({ block:"nearest" }); } }
        // telefonon a keresés / ··· kapszula az app fejlécébe kerül (a ☰ Feladatok sor jobb szélére)
        const slot = document.getElementById("mbFd"), pill = body.querySelector(".rm-mtb .rm-pill");
        if(slot){ slot.innerHTML = ""; if(pill) slot.appendChild(pill); }
        if(keepSearch){
            const inp = document.getElementById(keepId);
            if(inp){ inp.focus(); try { inp.setSelectionRange(selStart, selStart); } catch(_){} }
        }
    }

    function fdDetailValues(id){
        const box = document.querySelector(`[data-fddetail="${CSS.escape(id)}"]`); if(!box) return null;
        const v = k => { const el = box.querySelector(`[data-fdf="${k}"]`); return el ? el.value : undefined; };
        let rep = v("rep");
        if(rep === "egyedi"){
            const unit = v("repUnit") || "het";
            rep = fdRepStr({
                freq: unit,
                n: Math.max(1, Math.min(365, parseInt(v("repN"), 10) || 1)),
                // A napok csak heti ismétlődésnél értelmesek – havinál a
                // korábban bepipált napok félrevezetők lennének a címkében.
                days: unit === "het" ? Array.from(box.querySelectorAll("[data-fdday].on")).map(b => b.dataset.fdday) : [],
                until: v("repUntil") || "",
            });
        }
        return { title: String(v("title") || "").trim(), note: v("note"), prio: v("prio"), date: v("date"), hm: v("hm"), rep,
                 tags: fdCleanTags(v("tags")).join(", ") };
    }

    function wireFeladatok(){
        const body = document.getElementById("feladatokBody"); if(!body) return;

        // --- új elrendezés (tk): fülek, rendezés, csoport összecsukása, új lista, ··· menü ---
        body.querySelectorAll("[data-tktab]").forEach(b => b.addEventListener("click", () => {
            tkTab = b.dataset.tktab; store.save("sf_tk_tab", tkTab);
            if(!fdListSel && fdFilter === "kesz" && tkTab !== "kesz") fdFilter = "aktiv";
            renderFeladatok(); }));
        body.querySelectorAll("[data-tkkanban]").forEach(b => b.addEventListener("click", () => { tkKanban = b.dataset.tkkanban === "1"; store.save("sf_tk_kanban", tkKanban); renderFeladatok(); }));
        body.querySelectorAll("[data-tkkbtobb]").forEach(b => b.addEventListener("click", e => { e.stopPropagation(); const k = b.dataset.tkkbtobb; tkKbTobb.has(k) ? tkKbTobb.delete(k) : tkKbTobb.add(k); renderFeladatok(); }));
        body.querySelectorAll("[data-tkuf]").forEach(inp => { const ment = async () => {
            const id = inp.dataset.tkuf, m = taskMetaOf(id), v = inp.value.trim();
            if(v === String(m.ufn || "")) return;
            const r = v ? ufKeres(v) : null;
            if(v && !r){ if(typeof stRToast === "function") stRToast("Nincs ilyen nevű ügyfél", "Válassz a felkínált nevek közül."); inp.value = m.ufn || ""; return; }
            try { await ufKot(id, r); } catch(e){ if(typeof stRToast === "function") stRToast("Nem sikerült menteni", fsErrText(e)); }
            renderFeladatok(); };
            inp.addEventListener("change", ment); inp.addEventListener("keydown", e => { if(e.key === "Enter"){ e.preventDefault(); inp.blur(); } }); });
        body.querySelectorAll("[data-tkufnyit]").forEach(b => b.addEventListener("click", () => { if(typeof window.sfUgyfelAdatlap === "function") window.sfUgyfelAdatlap(b.dataset.tkufnyit, "feladatok"); }));
        body.querySelectorAll("[data-tkst]").forEach(sel => sel.addEventListener("change", () => tkAllapotAllit(sel.dataset.tkst, sel.value)));
        // Kanban: kártya áthúzása másik állapot-oszlopba
        body.querySelectorAll("[data-tkkbcol]").forEach(col => {
            col.addEventListener("dragover", e => { if(!document.body.classList.contains("fd-drag-on")) return; e.preventDefault(); if(e.dataTransfer) e.dataTransfer.dropEffect = "move"; col.classList.add("over"); });
            col.addEventListener("dragleave", e => { if(!col.contains(e.relatedTarget)) col.classList.remove("over"); });
            col.addEventListener("drop", e => { e.preventDefault(); col.classList.remove("over");
                const id = (e.dataTransfer && e.dataTransfer.getData("text/plain")) || ""; if(id) tkAllapotAllit(id, col.dataset.tkkbcol); });
        });
        body.querySelector("#tkSort")?.addEventListener("change", e => { tkSort = e.target.value; store.save("sf_tk_sort", tkSort); renderFeladatok(); });
        body.querySelectorAll("[data-tksort]").forEach(b => b.addEventListener("click", () => { tkSort = b.dataset.tksort; store.save("sf_tk_sort", tkSort); renderFeladatok(); }));
        body.querySelectorAll("[data-tkcsuk]").forEach(b => b.addEventListener("click", () => { const k = b.dataset.tkcsuk;
            if(tkCsuk.has(k)) tkCsuk.delete(k); else tkCsuk.add(k); store.save("sf_tk_csuk", [...tkCsuk]); renderFeladatok(); }));
        body.querySelector("[data-tktobb]")?.addEventListener("click", e => { e.stopPropagation(); tkTobb = !tkTobb; renderFeladatok(); });
        if(tkTobb) setTimeout(() => document.addEventListener("click", e => { if(tkTobb && !e.target.closest(".tk-menu")){ tkTobb = false; renderFeladatok(); } }, { once: true }), 0);
        body.querySelector("[data-tkszurox]")?.addEventListener("click", () => { fdPrio = ""; fdTag = ""; if(fdListSel){ fdListSel = ""; fdFilter = "aktiv"; } renderFeladatok(); });
        body.querySelectorAll("[data-tkprio]").forEach(b => b.addEventListener("click", () => { fdPrio = b.dataset.tkprio; renderFeladatok(); }));
        body.querySelectorAll("[data-tktag]").forEach(b => b.addEventListener("click", () => { fdTag = b.dataset.tktag; fdOpenId = null; renderFeladatok(); }));
        if(fdMobSzuro && body.querySelector(".tk-szuro-pop")) setTimeout(() => document.addEventListener("click", function kint(e){
            if(!document.querySelector(".tk-szuro-pop")){ document.removeEventListener("click", kint); return; }
            if(e.target.closest(".tk-szuro-w")) return;
            document.removeEventListener("click", kint); fdMobSzuro = false; renderFeladatok(); }), 0);
        body.querySelector("[data-tkfrissit]")?.addEventListener("click", async () => { tkTobb = false; try { await loadAllTasks(true); await loadTaskMeta(); } catch(_){} renderFeladatok(); });
        body.querySelectorAll("[data-tkujlista]").forEach(b => b.addEventListener("click", async () => {
            tkTobb = false; const nev = (prompt("Az új lista neve:") || "").trim(); if(!nev){ renderFeladatok(); return; }
            try { const l = await tasksFetch("/users/@me/lists", { method: "POST", body: JSON.stringify({ title: nev }) }, true);
                await loadAllTasks(true); if(l && l.id){ fdListSel = l.id; fdAddListId = l.id; fxFul = "sajat"; } renderFeladatok(); }
            catch(e){ alert("Nem sikerült létrehozni a listát: " + (e.message || e)); } }));

        body.querySelectorAll("[data-fdfilter]").forEach(b => b.addEventListener("click", () => {
            fdFilter = b.dataset.fdfilter; fdListSel = ""; fdOpenId = null; fdMobReszlet = true; fxListLap = false; renderFeladatok(); fdMobFel();
        }));
        // Saját lista kiválasztása (Emlékeztetők): csak az a lista, a nyitott tételeivel.
        body.querySelectorAll("[data-fdlist]").forEach(b => b.addEventListener("click", () => {
            fdListSel = b.dataset.fdlist; fdFilter = "aktiv"; fdOpenId = null; fdMobReszlet = true; fxListLap = false; renderFeladatok(); fdMobFel();
        }));
        body.querySelector("[data-fdvissza]")?.addEventListener("click", () => {
            fdMobReszlet = false; fdMobKeres = false; fdMobSzuro = false; fdMobUj = false; fdSearch = ""; fdOpenId = null; renderFeladatok(); fdMobFel(); });
        body.querySelectorAll("[data-fdmszuro]").forEach(b => b.addEventListener("click", () => { fdMobSzuro = !fdMobSzuro; renderFeladatok(); }));
        body.querySelector("[data-fdmker]")?.addEventListener("click", () => {
            if(fdMobKeres && !fdSearch){ fdMobKeres = false; renderFeladatok(); return; }
            fdMobKeres = true; renderFeladatok(); document.getElementById("fdSearchM")?.focus(); });
        body.querySelector("[data-fdmkeres]")?.addEventListener("click", () => {
            fdMobKeres = true; fdMobReszlet = true; fdListSel = ""; fdFilter = "aktiv"; renderFeladatok();
            document.getElementById("fdSearchM")?.focus(); });
        // „+” → az egységes esemény / feladat ablak, Feladat módban (ugyanaz, mint a naptárban)
        body.querySelectorAll("[data-fdfab]").forEach(b => b.addEventListener("click", () => {
            window.sfUjFeladatAblak({ listId: fdListSel || fdAddListId, datum: fxIdo === "holnap" ? fdYmdL(fdPlusz(1)) : fdYmdL(fdMaL()) }); }));
        body.querySelectorAll("[data-fxujzar]").forEach(x => x.addEventListener("click", () => { fdMobUj = false; fdUjNap = ""; renderFeladatok(); }));
        body.querySelector("[data-fxujment]")?.addEventListener("click", () => doAdd());
        // diktálás az alsó sorba: amit mondasz, beíródik, és a végén rögtön felveszi
        body.querySelector("[data-fxmic]")?.addEventListener("click", e => {
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition, gomb = e.currentTarget, be = document.getElementById("fdInput"); if(!SR || !be) return;
            if(gomb._r){ gomb._r.stop(); return; }
            const r = new SR(); r.lang = "hu-HU"; r.interimResults = true; r.continuous = false; gomb._r = r; gomb.classList.add("rec"); be.placeholder = "Hallgatlak…";
            const alap = be.value ? be.value.trim() + " " : "";
            r.onresult = ev => { let t = ""; for(const x of ev.results) t += x[0].transcript; be.value = alap + t; };
            r.onend = () => { gomb._r = null; gomb.classList.remove("rec"); be.placeholder = "Írd vagy mondd…"; if(be.value.trim()) doAdd(); };
            r.onerror = () => { gomb._r = null; gomb.classList.remove("rec"); be.placeholder = "Írd vagy mondd…"; };
            try { r.start(); } catch(_){ gomb._r = null; gomb.classList.remove("rec"); }
        });
        body.querySelectorAll("[data-fxlistlap]").forEach(b => b.addEventListener("click", () => { fxListLap = true; renderFeladatok(); }));
        body.querySelectorAll("[data-fxlistlapzar]").forEach(b => b.addEventListener("click", () => { fxListLap = false; renderFeladatok(); }));
        body.querySelectorAll("[data-fxido]").forEach(b => b.addEventListener("click", () => { fxIdo = fxIdo === b.dataset.fxido ? "" : b.dataset.fxido; renderFeladatok(); }));
        const srm = document.getElementById("fdSearchM");
        if(srm) srm.addEventListener("input", () => { fdSearch = srm.value; renderFeladatok(); });
        const ps = document.getElementById("fdPrioSel");
        if(ps) ps.addEventListener("change", () => { fdPrio = ps.value; renderFeladatok(); });
        const ts = document.getElementById("fdTagSel");
        if(ts) ts.addEventListener("change", () => { fdTag = ts.value; fdOpenId = null; renderFeladatok(); });
        const sr = document.getElementById("fdSearch");
        if(sr) sr.addEventListener("input", () => { fdSearch = sr.value; renderFeladatok(); });

        // --- új feladat: a lista alján, Enter után rögtön jöhet a következő ---
        const inp = document.getElementById("fdInput"), chipek = document.getElementById("fdUjChipek"), talalt = document.getElementById("fdUjTalalt");
        const ujFrissit = () => {
            if(!inp || !chipek) return;
            const p = fdUjNyers ? { talalt:false } : fdNyelv(inp.value);
            if(talalt){ talalt.hidden = !p.talalt || !!fdUjNap;
                if(p.talalt) talalt.innerHTML = `${sfIkon('naptar')} ${escM(fdNapSzo(p.datum) + (p.hm ? ", " + p.hm : ""))} <button type="button" data-fdujnyers title="Ne legyen határidő">×</button>`; }
        };
        const doAdd = async () => {
            if(!inp || fdBusy) return;
            const nyers = inp.value.trim(); if(!nyers) return;
            const p = fdUjNyers ? { cim: nyers, datum: "", hm: "" } : fdNyelv(nyers);
            const datum = fdGyorsNap(fdUjNap) || p.datum || (!fdListSel && fdFilter === "ma" ? fdYmdL(fdMaL()) : "");
            const sel = document.getElementById("fdList");
            const listId = fdListSel || (sel && sel.value) || fdAddListId || pgListId || (await ensurePGList(true));
            if(sel && sel.value) fdAddListId = sel.value;
            fdBusy = true; inp.disabled = true;
            try {
                await fdLetrehoz(listId, p.cim, datum, p.hm);
                fdUjNap = ""; fdUjNyers = false; fdUjFokusz = true;
                await loadAllTasks(true); await loadTaskMeta(); refreshPGViews(); refreshCalTaskChips();
            }
            catch(e){ alert("Nem sikerült hozzáadni: " + (e.message || e)); inp.disabled = false; }
            finally { fdBusy = false; }
        };
        if(inp){
            inp.addEventListener("keydown", e => { if(e.key === "Enter"){ e.preventDefault(); doAdd(); } if(e.key === "Escape"){ fdMobUj = false; renderFeladatok(); } });
            inp.addEventListener("input", ujFrissit);
            inp.addEventListener("focus", () => { if(chipek) chipek.hidden = false; ujFrissit(); });
            if(!inp.closest(".fx-ujlap")) inp.addEventListener("blur", () => setTimeout(() => { if(chipek && document.activeElement !== inp && !chipek.contains(document.activeElement) && !inp.value.trim()){ chipek.hidden = true; fdUjNap = ""; } }, 200));
        }
        if(chipek){
            chipek.addEventListener("mousedown", e => { if(e.target.closest("button")) e.preventDefault(); });   // a beviteli mező fókuszban marad
            chipek.addEventListener("click", e => {
                const b = e.target.closest("[data-fdujnap]");
                if(b){ fdUjNap = fdUjNap === b.dataset.fdujnap ? "" : b.dataset.fdujnap;
                    chipek.querySelectorAll("[data-fdujnap]").forEach(x => x.classList.toggle("on", x.dataset.fdujnap === fdUjNap)); ujFrissit(); inp && inp.focus(); return; }
                if(e.target.closest("[data-fdujnyers]")){ fdUjNyers = true; ujFrissit(); inp && inp.focus(); }
            });
        }

        // --- sorok ---
        body.querySelectorAll(".fx-ak [data-akdone]").forEach(cb => cb.addEventListener("change", async () => { await pgToggleAkcio(cb.dataset.akdone, cb.checked); renderFeladatok(); }));
        body.querySelectorAll("[data-fxmtsz]").forEach(b => b.addEventListener("click", () => { fxMtSz = b.dataset.fxmtsz; }, true));
        body.querySelectorAll("[data-fxful]").forEach(b => b.addEventListener("click", () => { fxFul = b.dataset.fxful; store.save("sf_fx_ful", fxFul); renderFeladatok(); }));
        // törölni csak a saját magad által kiadottat lehet
        body.querySelectorAll(".fx-ak [data-akdel]").forEach(b => { const a = pgAkciok.find(x => x.id === b.dataset.akdel);
            if(!a || a.leaderUid !== pgOwnUid() || a.mtUid === pgOwnUid()) { b.remove(); return; }
            b.addEventListener("click", async () => { await pgDelAkcio(a.id); renderFeladatok(); }); });
        fxAkKiadBekot(body, () => renderFeladatok());
        body.querySelectorAll("[data-fdtoggle]").forEach(cb => cb.addEventListener("change", e => {
            e.stopPropagation(); fdPipa(cb, cb.dataset.fdtoggle);
        }));
        body.querySelectorAll("[data-fddel]").forEach(bt => bt.addEventListener("click", e => {
            e.stopPropagation(); fdOpenId = null; pgDelete(bt.dataset.fddel);
        }));
        body.querySelectorAll("[data-fdinfo]").forEach(bt => bt.addEventListener("click", e => {
            e.stopPropagation(); fdOpenId = bt.dataset.fdinfo; renderFeladatok();
        }));
        body.querySelector("[data-fdlapzar]")?.addEventListener("click", () => body.querySelector("[data-fdsave]")?.click());
        body.querySelectorAll("[data-fdmove]").forEach(btn => btn.addEventListener("click", e => {
            e.stopPropagation();
            fdMoveList(btn.dataset.fdmove, +btn.dataset.fddir);
        }));
        body.querySelectorAll("[data-fdfold]").forEach(btn => btn.addEventListener("click", e => {
            e.stopPropagation();
            const id = btn.dataset.fdfold;
            if(fdFolded.has(id)) fdFolded.delete(id); else fdFolded.add(id);
            fdSaveFolded();
            renderFeladatok();
        }));
        // Sorra koppintva: a részletek (gépen jobbra, telefonon alulról felcsúszó lapon).
        body.querySelectorAll("[data-fdrow]").forEach(row => row.addEventListener("click", e => {
            if(e.target.closest(".fd-check, a, input")) return;
            fdOpenId = fdOpenId === row.dataset.fdrow ? null : row.dataset.fdrow; fdMobUj = false; renderFeladatok();
        }));

        // --- áthúzás másik listába ---
        // A húzás idejére a body kap egy jelölést: ettől bukkannak elő az üres
        // listák is, hogy legyen hova ejteni.
        // KÉT húzás-fajta van a lapon: feladat másik listába, és lista átrendezése.
        // Az őrfeltételek zárják ki egymást – a feladat-kezelők fdDragId-re, a
        // lista-kezelők fdDragList-re néznek, és a kettő sosem áll egyszerre.
        let fdDragId = null, fdDragSrc = "", fdDragList = null;
        body.querySelectorAll("[data-fdrow]").forEach(row => {
            row.addEventListener("dragstart", e => {
                fdDragId = row.dataset.fdrow; fdDragSrc = row.dataset.fdsrc || "";
                row.classList.add("fd-dragging");
                document.body.classList.add("fd-drag-on");
                if(e.dataTransfer){
                    e.dataTransfer.effectAllowed = "move";
                    // Firefox csak akkor indít húzást, ha van adat a vágólapon.
                    try { e.dataTransfer.setData("text/plain", fdDragId); } catch(err){}
                }
            });
            row.addEventListener("dragend", () => {
                row.classList.remove("fd-dragging");
                document.body.classList.remove("fd-drag-on");
                body.querySelectorAll(".fd-drop").forEach(g => g.classList.remove("fd-drop"));
                fdDragId = null; fdDragSrc = "";
            });
        });
        body.querySelectorAll("[data-fdgroup] > .card-head").forEach(fej => {
            const g = fej.closest("[data-fdgroup]");
            fej.addEventListener("dragstart", e => {
                fdDragList = g.dataset.fdgroup;
                g.classList.add("fd-listdrag");
                document.body.classList.add("fd-listdrag-on");
                if(e.dataTransfer){
                    e.dataTransfer.effectAllowed = "move";
                    // Saját adattípus: dragover közben a tartalom nem olvasható,
                    // a TÍPUSA viszont igen – ebből tudja a lap, mit húznak.
                    try { e.dataTransfer.setData("application/x-sf-list", fdDragList); } catch(err){}
                }
            });
            fej.addEventListener("dragend", () => {
                g.classList.remove("fd-listdrag");
                document.body.classList.remove("fd-listdrag-on");
                body.querySelectorAll(".fd-listdrop").forEach(x => x.classList.remove("fd-listdrop"));
                fdDragList = null;
            });
        });
        body.querySelectorAll("[data-fdgroup]").forEach(g => {
            const listaCel = () => fdDragList && g.dataset.fdgroup !== fdDragList;
            g.addEventListener("dragover", e => {
                if(!listaCel()) return;
                e.preventDefault();
                if(e.dataTransfer) e.dataTransfer.dropEffect = "move";
                g.classList.add("fd-listdrop");
            });
            g.addEventListener("dragleave", e => {
                if(!g.contains(e.relatedTarget)) g.classList.remove("fd-listdrop");
            });
            g.addEventListener("drop", e => {
                if(!listaCel()) return;
                e.preventDefault();
                g.classList.remove("fd-listdrop");
                const honnan = fdDragList;
                document.body.classList.remove("fd-listdrag-on");
                fdDragList = null;
                fdPlaceList(honnan, g.dataset.fdgroup);
            });
        });
        body.querySelectorAll("[data-fdgroup]").forEach(g => {
            // Lista-húzás közben a feladat-ejtés ne szóljon bele: fdDragId ilyenkor
            // üres, ezért a sameList() igazat ad, és a kezelők azonnal kilépnek.
            const sameList = () => !fdDragId || g.dataset.fdgroup === fdDragSrc;
            g.addEventListener("dragover", e => {
                if(sameList()) return;            // a saját listájára ejteni értelmetlen
                e.preventDefault();
                if(e.dataTransfer) e.dataTransfer.dropEffect = "move";
                g.classList.add("fd-drop");
            });
            g.addEventListener("dragleave", e => {
                // A gyerekelemek fölött is jön dragleave – csak akkor oltsuk ki a
                // kiemelést, ha tényleg elhagytuk a dobozt.
                if(!g.contains(e.relatedTarget)) g.classList.remove("fd-drop");
            });
            g.addEventListener("drop", e => {
                if(sameList()) return;
                e.preventDefault();
                g.classList.remove("fd-drop");
                const id = fdDragId || (e.dataTransfer && e.dataTransfer.getData("text/plain"));
                document.body.classList.remove("fd-drag-on");
                if(id) fdMoveToList(id, g.dataset.fdgroup);
            });
        });

        // --- adatlap ---
        body.querySelectorAll("[data-fdcancel]").forEach(c => c.addEventListener("click", () => { fdOpenId = null; renderFeladatok(); }));
        // --- részletek panel: azonnali mentés ---
        const fxr = body.querySelector(".fx-r");
        if(fxr){
            const id = fxr.dataset.fddetail, allapot = fxr.querySelector("[data-fxallapot]");
            // tk: időpont dátum nélkül → ma; dátum törlése az időpontot és az ismétlést is viszi
            const tkD = fxr.querySelector('[data-fdf="date"]'), tkH = fxr.querySelector('[data-fdf="hm"]'), tkR = fxr.querySelector('[data-fdf="rep"]');
            if(tkH && tkD) tkH.addEventListener("change", () => { if(tkH.value && !tkD.value) tkD.value = fdToday(); });
            fxr.querySelectorAll("[data-tktorol]").forEach(b => b.addEventListener("click", () => {
                if(b.dataset.tktorol === "date"){ tkD.value = ""; if(tkH) tkH.value = ""; if(tkR) tkR.value = ""; tkD.dispatchEvent(new Event("change")); }
                else if(tkH){ tkH.value = ""; tkH.dispatchEvent(new Event("change")); } }));
            const cimTa = fxr.querySelector(".fx-r-cim"); const nyujt = () => { cimTa.style.height = "auto"; cimTa.style.height = cimTa.scrollHeight + "px"; }; nyujt(); cimTa.addEventListener("input", nyujt);
            cimTa.addEventListener("keydown", e => { if(e.key === "Enter"){ e.preventDefault(); cimTa.blur(); } });
            const ment = async () => {
                const t = taskById(id), v = fdDetailValues(id); if(!t || !v) return;
                if(!v.title){ allapot.textContent = "A cím nem lehet üres."; return; }
                if((v.hm || v.rep) && !v.date){ allapot.textContent = v.hm ? "Az időponthoz határidő is kell." : "Az ismétlődéshez határidő is kell."; return; }
                allapot.textContent = "Mentés…";
                try { await taskSaveFields(t, v); allapot.textContent = "✓ Mentve"; refreshCalTaskChips(); setTimeout(() => { if(fdOpenId === id) renderFeladatok(); }, 600); }
                catch(e){ allapot.textContent = e && e.metaOnly ? "Részben mentve: " + e.message : "Nem sikerült menteni."; }
            };
            // az időpont közvetlenül átírható: gépelés közben nem ment (különben az újrarajzolás kiütné a mezőt),
            // csak kilépéskor / Enterre – törléskor azonnal
            fxr.querySelectorAll("[data-fdf]").forEach(el => {
                if (el.classList.contains("tk-ido-be")){
                    let kezdo = el.value;
                    el.addEventListener("focus", () => { kezdo = el.value; });
                    el.addEventListener("blur", () => { if (el.value !== kezdo){ kezdo = el.value; ment(); } });
                    el.addEventListener("change", () => { if (!el.value && kezdo){ kezdo = ""; ment(); } });
                    el.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); el.blur(); } });
                } else el.addEventListener("change", ment);
            });
            fxr.querySelectorAll(".fx-r-ert select").forEach(sl => sl.addEventListener("change", () => { const e2 = sl.parentNode.querySelector("[data-fxert]"); if(e2) e2.textContent = sl.options[sl.selectedIndex].text; }));
            const jz = fxr.querySelector(".fx-r-jegyz"); if(jz){ const ny2 = () => { jz.style.height = "auto"; jz.style.height = jz.scrollHeight + "px"; }; ny2(); jz.addEventListener("input", ny2); }
            fxr.querySelectorAll(".fx-r-datum").forEach(lb => lb.addEventListener("click", e => { const i = lb.querySelector("input"); if(i && i.showPicker){ e.preventDefault(); try { i.showPicker(); } catch(_){} } }));
            fxr.querySelectorAll("[data-fxkapcs]").forEach(k => k.addEventListener("click", async () => {
                const d = fxr.querySelector('[data-fdf="date"]'), h = fxr.querySelector('[data-fdf="hm"]'), r = fxr.querySelector('[data-fdf="rep"]');
                const on = !k.classList.contains("on");
                if(k.dataset.fxkapcs === "date"){ if(on) d.value = fdToday(); else { d.value = ""; h.value = ""; if(r) r.value = ""; } }
                else { if(on){ h.value = "09:00"; if(!d.value) d.value = fdToday(); } else h.value = ""; }
                await ment(); renderFeladatok();
            }));
            fxr.querySelector("[data-fxlista]")?.addEventListener("change", async e => { allapot.textContent = "Áthelyezés…"; await fdMoveToList(id, e.target.value); });
            fxr.querySelector("[data-fxkesz]")?.addEventListener("click", async () => { const t = taskById(id); if(!t) return; const kesz = !taskIsDone(t); fdOpenId = null; await pgToggle(id, kesz); });
        }
        const save = body.querySelector("[data-fdsave]");
        if(save) save.addEventListener("click", async () => {
            const id = save.dataset.fdsave, t = taskById(id);
            const vals = fdDetailValues(id);
            if(!t || !vals) return;
            if(!vals.title){ alert("A feladat címe nem lehet üres."); return; }
            // Időpont határidő nélkül nem értelmezhető – a Tasks a dátumhoz köti.
            if(vals.hm && !vals.date){ alert("Az időponthoz határidő is kell – add meg a dátumot."); return; }
            // Az ismétlődés a határidőből számolja a következő alkalmat, dátum
            // nélkül tehát nincs mihez képest ismételni.
            if(vals.rep && !vals.date){ alert("Az ismétlődéshez határidő is kell – abból számoljuk a következő alkalmat."); return; }
            save.disabled = true; save.textContent = "Mentés…";
            try {
                await taskSaveFields(t, vals);
                fdOpenId = null;
                refreshPGViews(); refreshCalTaskChips();
                if(typeof initCalendar === "function" && document.getElementById("wkCanvas")) initCalendar();
            }
            catch(e){
                if(e && e.metaOnly){
                    // A cím, a jegyzet és a határidő ekkor már kint van a Google
                    // Tasksban – a nézetet tehát frissíteni kell, különben a
                    // felhasználó a régi állapotot látná, és újra nekifutna.
                    fdOpenId = null;
                    refreshPGViews(); refreshCalTaskChips();
                    if(typeof initCalendar === "function" && document.getElementById("wkCanvas")) initCalendar();
                    alert("A feladat címe, jegyzete és határidejének dátuma elmentve.\n\n"
                        + "A prioritást és az időpontot NEM sikerült elmenteni: " + e.message);
                    return;
                }
                alert("Nem sikerült menteni: " + (e.message || e)); save.disabled = false; save.textContent = "Mentés";
            }
        });
        // Az egyéni ismétlődés mezői. A blokkot csak elrejtjük/megmutatjuk,
        // nem rajzolunk újra – különben elszállna a fókusz a mezőből.
        const repSel = body.querySelector('[data-fdf="rep"]');
        const repBox = body.querySelector("[data-fdrep]");
        const napok = () => body.querySelectorAll("[data-fdrepday]");
        if(repSel && repBox) repSel.addEventListener("change", () => {
            repBox.hidden = repSel.value !== "egyedi";
        });
        const unitSel = body.querySelector('[data-fdf="repUnit"]');
        if(unitSel) unitSel.addEventListener("change", () => {
            napok().forEach(x => { x.hidden = unitSel.value !== "het"; });
        });
        body.querySelectorAll("[data-fdday]").forEach(b => b.addEventListener("click", () => b.classList.toggle("on")));

        // Az adatlapon belüli kattintás ne csukja vissza a sort.
        const det = body.querySelector("[data-fddetail]");
        if(det) det.addEventListener("click", e => e.stopPropagation());
    }

    function renderFeladatokConnect(msg){
        const body = document.getElementById("feladatokBody"); if(!body) return;
        body.innerHTML = `<section class="card"><div class="card-body fd-empty">${escM(msg)}
            <div style="margin-top:12px;"><button class="btn primary" id="fdConnect" style="background:var(--blue);color:#fff;border-color:var(--blue);">Google Tasks csatlakoztatása</button></div>
        </div></section>`;
        const b = document.getElementById("fdConnect");
        if(b) b.addEventListener("click", async () => {
            b.disabled = true;
            try { await connectTasks(); window.sfShowFeladatok(); }
            catch(err){ alert("Nem sikerült csatlakozni: " + (err.message || err)); b.disabled = false; }
        });
    }

    // Egy feladat megnyitása máshonnan (globális kereső, Mai nap kártya).
    window.sfFeladatNyit = function(id){
        const t = gtTasks.find(x => x.id === id);
        fdListSel = ""; fdSearch = ""; fdPrio = ""; fdTag = "";
        fdFilter = t && taskIsDone(t) ? "kesz" : "aktiv";
        if(typeof fxIdo !== "undefined") fxIdo = "";
        fdOpenId = id; fdMobReszlet = true;
        const a = document.querySelector('.nav a[data-page="feladatok"]');
        if(a && !a.classList.contains("active")) a.click(); else renderFeladatok();
    };
    window.sfShowFeladatok = async function(){
        const body = document.getElementById("feladatokBody"); if(!body) return;
        // A Google Tasks fiókonként privát – "ránézéskor" (view-as) ugyanúgy nem
        // mutatható, mint a jobb sáv gyors listája vagy a PG Modul.
        const ownUid = window.sfCurrentUser && window.sfCurrentUser.uid;
        if(window.sfViewedUid && window.sfViewedUid !== ownUid){
            const emp = (window.sfViewAsMind || window.sfViewAsEmployees || []).find(e => e.uid === window.sfViewedUid);
            const nev = emp ? (emp.name || emp.email) : "a munkatárs";
            body.innerHTML = `<section class="card"><div class="card-body fd-empty">A Google Tasks fiókonként privát – ${escM(nev)} Google-feladatai innen nem érhetők el. Lent látod a neki kiadott feladatokat, és újat is adhatsz neki.</div></section><div id="fdNezAk"><div class="card"><div class="card-body fd-empty">Akciótervek betöltése…</div></div></div>`;
            // Az akciótervek a Sikerfüzet saját adatbázisában vannak: amit te adtál ki neki, azt mindig látod; adminként az összeset.
            try { await pgLoadAll(); } catch(_){}
            const vid = window.sfViewedUid, m = new Map(pgAkciok.filter(a => a.mtUid === vid).map(a => [a.id, a]));
            if(window.sfIsAdmin){ try { (await getAkciok(vid) || []).filter(a => a.mtUid === vid).forEach(a => m.set(a.id, a)); } catch(_){} }
            const l = [...m.values()].sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || String(a.due || '9999').localeCompare(String(b.due || '9999')));
            const hely = document.getElementById("fdNezAk"); if(!hely || window.sfViewedUid !== vid) return;
            hely.innerHTML = `<section class="card pg-card fx-ak" style="margin-top:14px"><div class="card-head"><h2><span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h4l2 3h4l2-3h4"/><path d="M5 6h14l2 6v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6z"/></svg></span>${escM(nev)} – akcióterv és feladat</h2><span class="pg-count">${l.filter(a => !a.done).length} nyitott · ${l.filter(a => a.done).length} kész</span></div>
                <div class="card-body">${l.length ? `<div class="pg-ak-list">${l.map(pgAkcioRowHtml).join("")}</div>` : `<div class="pg-empty">${window.sfIsAdmin ? "Nincs akcióterve." : "Nincs tőled kapott akcióterve."}</div>`}
                ${fxAkKiadHtml(vid)}
                <p class="pg-note-txt">Ezt látja a munkatárs a Feladatok oldalán, az „Akcióterv és feladat” részben. Kipipálni ő tudja.</p></div></section>`;
            hely.querySelectorAll("[data-akdel]").forEach(b => { const a = l.find(x => x.id === b.dataset.akdel);
                if(!a || a.leaderUid !== pgOwnUid()) { b.remove(); return; }
                b.addEventListener("click", async () => { await pgDelAkcio(a.id); window.sfShowFeladatok(); }); });
            fxAkKiadBekot(hely, () => window.sfShowFeladatok());
            return;
        }
        if(!isConfigured){ renderFeladatokConnect("A Google bejelentkezés még nincs beállítva."); return; }
        // amit már tudunk (korábban betöltött feladatok), az azonnal látszik; különben vázsorok
        if(gtTasks.length) renderFeladatok(); else if(!body.querySelector(".fx-lista")) body.innerHTML = sfVazSor(7);
        try {
            await loadAllTasks(false);
            await loadTaskMeta();
            // a vezetőtől kapott akciótervek (Bedolgozás házi, PG) – a munkatárs a Bedolgozás oldalt nem látja, ezért itt jelennek meg
            try { await pgLoadAll(); } catch(_){}
            sfJelvenyFrissit();
            renderFeladatok();
        } catch(e){
            renderFeladatokConnect((e.status === 401 || e.status === 403)
                ? "A feladatok eléréséhez engedélyezned kell a Google Tasks hozzáférést."
                : ("Nem sikerült betölteni a feladatokat: " + (e.message || e)));
        }
    };

    // ===================== FELADATOK (a jobb sáv kompakt Google Tasks widgetje) =====================
    // Ugyanazt a Google Tasks listát (pgListId/pgTasks) mutatja, mint a teljes
    // PG Modul, csak leegyszerűsítve – gyors áttekintés és gyors hozzáadás,
    // a típus/prioritás/jegyzet finomhangolásához a PG Modul a hivatkozott hely.
    let railFeladatokDoneOpen = false;

    // Melyik listába kerül az új feladat (a PG lista az alapértelmezett).
    let rfAddListId = "";

    function railTaskRow(t){
        const done = taskIsDone(t);
        const due = taskDue(t);
        const today = new Date().toISOString().substring(0,10);
        const overdue = due && due.ymd < today && !done;
        const tm = due ? taskTimeLabel(due) : "";
        // Emlékeztetők-sor: kör alakú pipa a lista színében, alatta szürkén a határidő ("Ma, 14:00").
        return `<div class="rf-row${done ? " done" : ""}" draggable="true" data-rfid="${escM(t.id)}" data-name="${escM(t.title || "(névtelen feladat)")}" title="Húzd a naptárba időpontot adni neki" style="--lc:${fdListColor(t.listId)}">
            <label class="rf-check"><input type="checkbox" data-rftoggle="${t.id}"${done ? " checked" : ""}></label>
            <span class="rf-main"><span class="rf-title">${escM(t.title || "(névtelen feladat)")}</span>
            ${due ? `<span class="rf-due${overdue ? " overdue" : ""}${due.timed ? " timed" : ""}">${escM(fdNapSzo(due.ymd) + (tm ? ", " + tm : ""))}</span>` : ""}</span>
            <button class="rf-del" data-rfdel="${t.id}" title="Törlés">×</button>
        </div>`;
    }

    // Kezdőlap jobb panel: Feladatok doboz (Ma / Lejárt / Később), sorra kattintva a Feladatok oldal nyílik a feladattal
    let sbFdFul = (() => { try { return localStorage.getItem("sf_sbfd") || "ma"; } catch(_){ return "ma"; } })();
    // Ránézésben (más munkatárs nézete) a Google Tasks nem mutatható: az a te fiókodé, nem az övé.
    const fdMasNezet = () => !!(window.sfViewedUid && window.sfCurrentUser && window.sfViewedUid !== window.sfCurrentUser.uid);
    const fdMasNev = () => { const e = (window.sfViewAsMind || window.sfViewAsEmployees || []).find(x => x.uid === window.sfViewedUid); return e ? (e.name || e.email) : "a munkatárs"; };
    const fdNincsHozzaferes = () => `<div class="hl-kesz fd-nincs-hozz">🔒 Nincs hozzáférésed ${escM(fdMasNev())} feladataihoz – a Google Tasks fiókonként privát.</div>`;
    function renderSbFd(){
        const box = document.getElementById("sbFdLista"); if(!box) return;
        if(fdMasNezet()){ ["sbFdMa", "sbFdLej", "sbFdKes"].forEach(id => { const e = document.getElementById(id); if(e) e.textContent = ""; }); box.innerHTML = fdNincsHozzaferes(); return; }
        const ma = fdToday(), nyit = gtTasks.filter(t => !taskIsDone(t));
        const lej = nyit.filter(t => { const d = taskDue(t); return d && d.ymd < ma; }), mai = nyit.filter(t => { const d = taskDue(t); return d && d.ymd === ma; });
        const kes = nyit.filter(t => { const d = taskDue(t); return !d || d.ymd > ma; });
        const sz = (id, n) => { const e = document.getElementById(id); if(e) e.textContent = n || ""; };
        sz("sbFdMa", mai.length); sz("sbFdLej", lej.length); sz("sbFdKes", kes.length);
        document.querySelectorAll("[data-sbfd]").forEach(b => b.classList.toggle("on", b.dataset.sbfd === sbFdFul));
        const l = (sbFdFul === "lej" ? lej : sbFdFul === "kes" ? kes : lej.concat(mai)).slice().sort(taskSortKey);
        box.innerHTML = l.length ? `<table class="ps-tbl ps-fdt"><tbody>${l.slice(0, 12).map(t => { const d = taskDue(t), li = gtLists.find(x => x.id === t.listId);
            const lj = d && d.ymd < ma, tm = d ? taskTimeLabel(d) : "";
            return `<tr data-sbfdid="${escM(t.id)}" draggable="true" title="Húzd a naptárba – időpontot kap" style="--lc:${fdListColor(t.listId)}"><td class="ps-fdn ${lj ? "p" : d && d.ymd === ma ? "y" : ""}"><i class="ps-fog" aria-hidden="true">⋮⋮</i>${d ? escM(fdNapSzo(d.ymd)) + (tm ? " " + escM(tm) : "") : "—"}</td>
                <td class="ps-fdc">${escM(t.title || "(névtelen)")}</td><td class="ps-fdl">${li ? escM(li.title) : ""}</td></tr>`; }).join("")}</tbody></table>${l.length > 12 ? `<div class="ps-tobb">+ ${l.length - 12} további</div>` : ""}`
            + `<div class="ps-tipp">⋮⋮ Húzd a feladatot a naptárba – időpontot kap</div>`
            : `<div class="ps-ures">${sbFdFul === "lej" ? "Nincs lejárt feladat." : sbFdFul === "kes" ? "Nincs későbbi feladat." : "Mára nincs feladat. 🎉"}</div>`;
    }
    window.sfSbFd = renderSbFd;
    // Mai teendők: lejárt + mai + holnapi nyitott feladatok, és a ma kipipáltak (áthúzva)
    const mtKeszMa = new Set();
    let mtFul = (() => { try { return localStorage.getItem("sf_mtful") || "ma"; } catch(_){ return "ma"; } })();
    function renderMai(){
        const box = document.getElementById("mtBody"); if(!box) return;
        if(fdMasNezet()){ const o = document.getElementById("mtOssz"); if(o) o.textContent = ""; const mi = document.getElementById("psMiniT"); if(mi) mi.textContent = "";
            box.innerHTML = fdNincsHozzaferes(); return; }
        const ma = fdToday(), holnap = fdYmdL(fdPlusz(1));
        const mind = mtFul === "mind";
        document.querySelectorAll("[data-mtful]").forEach(b => b.classList.toggle("on", b.dataset.mtful === mtFul));
        const nyit = gtTasks.filter(t => { const d = taskDue(t); return !taskIsDone(t) && (mind || (d && d.ymd <= holnap)); })
            .sort((a, b) => { const da = taskDue(a), db = taskDue(b); if(!!da !== !!db) return da ? -1 : 1; return taskSortKey(a, b); });
        const kesz = gtTasks.filter(t => taskIsDone(t) && (mtKeszMa.has(t.id) || String(t.completed || "").slice(0, 10) === ma));
        const o = document.getElementById("mtOssz"); if(o) o.textContent = `${kesz.length} / ${kesz.length + nyit.length} kész`;
        // a Feladatok oldallal azonos, napokra bontott letisztult lista: napfejléc, sorban pipa · idő · cím · lista-pötty
        const sor = (t, done, datum) => { const d = taskDue(t), li = gtLists.find(x => x.id === t.listId);
            let tm = d ? taskTimeLabel(d) : "";
            if(datum && d){ const r = d.ymd === holnap ? "holnap" : d.ymd === fdYmdL(fdPlusz(-1)) ? "tegnap" : new Date(d.ymd + "T12:00:00").toLocaleDateString("hu-HU", { month: "short", day: "numeric" }); tm = r + (tm ? " " + tm : ""); }
            return `<div class="mt-sor${done ? " kesz" : ""}" data-sbfdid="${escM(t.id)}" draggable="true" title="Húzd a naptárba – időpontot kap" style="--lc:${fdListColor(t.listId)}"><button type="button" class="mt-kor" data-mtpipa="${escM(t.id)}" aria-label="${done ? "Visszaállítás" : "Kész"}">${done ? "✓" : ""}</button>${tm || datum ? `<span class="mt-ido${datum ? " d" : ""}${d && d.ymd < ma && !done ? " lej" : ""}">${escM(tm)}</span>` : ""}<span class="mt-c" data-mtnyit="${escM(t.id)}">${escM(t.title || "(névtelen)")}</span><i class="mt-dot" title="${escM(li ? li.title : "")}"></i></div>`; };
        const HN = ["vasárnap", "hétfő", "kedd", "szerda", "csütörtök", "péntek", "szombat"];
        const fej = (n, al, lej) => `<div class="mt-nap${lej ? " lej" : ""}"><b>${escM(n)}</b><span>${escM(al)}</span></div>`;
        const ro = ymd => new Date(ymd + "T12:00:00").toLocaleDateString("hu-HU", { month: "short", day: "numeric" });
        const lejL = nyit.filter(t => { const d = taskDue(t); return d && d.ymd < ma; }), maL = nyit.filter(t => { const d = taskDue(t); return d && d.ymd === ma; });
        const kesL = nyit.filter(t => { const d = taskDue(t); return !d || d.ymd > ma; });
        let html = "";
        if(lejL.length) html += fej("Lejárt", `${lejL.length} feladat`, true) + lejL.map(t => sor(t, false, true)).join("");
        if(kesz.length || maL.length) html += fej("Ma", `${HN[new Date(ma + "T12:00:00").getDay()]}, ${ro(ma)}`) + kesz.map(t => sor(t, true)).join("") + maL.map(t => sor(t, false)).join("");
        if(kesL.length) html += fej("Később", `${kesL.length} feladat`) + kesL.map(t => sor(t, false, true)).join("");
        box.innerHTML = html || `<div class="hl-kesz">${mind ? "Nincs nyitott teendő. 🎉" : "Mára nincs teendő. 🎉"}</div>`;
        const mi = document.getElementById("psMiniT"); if(mi) mi.textContent = nyit.filter(t => { const d = taskDue(t); return d && d.ymd <= ma; }).length || "";
    }
    window.sfMai = renderMai;
    document.addEventListener("click", async e => {
        const fl = e.target.closest && e.target.closest("[data-mtful]");
        if(fl){ mtFul = fl.dataset.mtful; try { localStorage.setItem("sf_mtful", mtFul); } catch(_){} renderMai(); return; }
        const b = e.target.closest && e.target.closest("[data-mtpipa]");
        if(b){ const id = b.dataset.mtpipa, t = gtTasks.find(x => x.id === id); if(!t) return; const kesz = !taskIsDone(t);
            if(kesz) mtKeszMa.add(id); else mtKeszMa.delete(id);
            b.closest(".mt-sor")?.classList.toggle("kesz", kesz); b.textContent = kesz ? "✓" : "";
            try { await pgToggle(id, kesz); } catch(_){}
            renderMai(); return; }
        const n = e.target.closest && e.target.closest("[data-mtnyit]");
        if(n){ fdOpenId = n.dataset.mtnyit; fdFilter = "aktiv"; fdListSel = ""; document.querySelector('.nav a[data-page="feladatok"]')?.click(); }
    });
    document.addEventListener("dragstart", e => {
        const r = e.target.closest && e.target.closest("[data-sbfdid]"); if(!r) return;
        const t = gtTasks.find(x => x.id === r.dataset.sbfdid);
        draggingEvent = null; draggingTaskId = r.dataset.sbfdid;
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", JSON.stringify({ name: (t && t.title) || "", list: "task", taskId: draggingTaskId }));
        r.classList.add("huz");
    });
    document.addEventListener("dragend", e => { const r = e.target.closest && e.target.closest("[data-sbfdid]"); if(r){ r.classList.remove("huz"); draggingTaskId = null; } });
    document.addEventListener("click", e => {
        const f = e.target.closest && e.target.closest("[data-sbfd]");
        if(f){ sbFdFul = f.dataset.sbfd; try { localStorage.setItem("sf_sbfd", sbFdFul); } catch(_){} renderSbFd(); return; }
        // a pipára kattintás csak kipipál (a Mai teendők kezelője intézi) – ne nyissa meg a Feladatok oldalt
        if(e.target.closest && e.target.closest("[data-mtpipa], .rf-check, input, button:not([data-sbfdid])")) return;
        const r = e.target.closest && e.target.closest("[data-sbfdid]"); if(!r) return;
        fdOpenId = r.dataset.sbfdid; fdFilter = "aktiv"; fdListSel = "";
        document.querySelector('.nav a[data-page="feladatok"]')?.click();
    });
    function renderRailFeladatok(){
        const m = document.getElementById("railFeladatokMount"); if(!m) return;
        // Listánként csoportosítva, a Google Tasks listasorrendjében. Egy
        // listán belül a határidősek elöl, időrendben.
        if(!gtLists.length && pgTasks.length && pgListId) gtLists = [{ id: pgListId, title: PG_LIST_TITLE }];
        const groups = gtLists.map(l => ({
            list: l,
            open: gtTasks.filter(t => t.listId === l.id && !taskIsDone(t)).sort(taskSortKey),
            done: gtTasks.filter(t => t.listId === l.id && taskIsDone(t)).sort(taskSortKey),
        })).filter(g => g.open.length || g.done.length);
        const doneN = groups.reduce((n, g) => n + g.done.length, 0);
        if(!rfAddListId || !gtLists.some(l => l.id === rfAddListId))
            rfAddListId = pgListId || (gtLists[0] && gtLists[0].id) || "";
        const listOpts = gtLists.map(l => `<option value="${escM(l.id)}"${l.id === rfAddListId ? " selected" : ""}>${escM(l.title)}</option>`).join("");
        const groupsHtml = groups.map(g => `
            <div class="rf-group" style="--lc:${fdListColor(g.list.id)}">
                <div class="rf-group-head"><span class="rf-group-nm">${escM(g.list.title)}</span><span class="rf-group-n">${g.open.length}</span></div>
                <div class="rf-list">${g.open.length ? g.open.map(railTaskRow).join("") : `<div class="rf-empty rf-empty-sm">Nincs aktív feladat.</div>`}</div>
                ${railFeladatokDoneOpen && g.done.length ? `<div class="rf-list rf-done-list">${g.done.map(railTaskRow).join("")}</div>` : ""}
            </div>`).join("");
        m.innerHTML = `
            ${groupsHtml || `<div class="rf-empty">Nincs feladat egyik listán sem.</div>`}
            ${doneN ? `<button class="rf-donetoggle" id="rfDoneToggle">${railFeladatokDoneOpen ? "▾" : "▸"} ${doneN} kész feladat</button>` : ""}
            <a class="link rf-more" href="#" id="rfOpenFull">Összes megnyitása a Feladatok oldalon →</a>`;
        wireRailFeladatok();
        requestAnimationFrame(railIgazit);
    }

    // A Feladatok panel alja a naptár aljával egy vonalban (a lista belül görög).
    function railIgazit(){
        const k = document.querySelector("#sideViewFeladatok > .card");
        if (!k || !k.offsetParent) return;
        const cal = document.getElementById("calGrid"), calK = cal && cal.offsetParent ? cal.closest(".card") : null;
        const content = document.querySelector(".content");
        const padB = content ? (parseFloat(getComputedStyle(content).paddingBottom) || 0) : 16;
        const also = calK ? calK.getBoundingClientRect().bottom : window.innerHeight - padB;
        k.style.height = Math.max(300, Math.round(also - k.getBoundingClientRect().top)) + "px";
    }
    window.sfRailIgazit = railIgazit;
    window.addEventListener("resize", () => railIgazit());

    function renderRailFeladatokConnect(msg){
        const m = document.getElementById("railFeladatokMount"); if(!m) return;
        m.innerHTML = `<div class="rf-empty">${escM(msg)}</div>
            <button class="btn primary" id="rfConnect" style="width:100%;margin-top:8px;background:var(--blue);color:#fff;border-color:var(--blue);">Google Tasks csatlakoztatása</button>`;
        const b = document.getElementById("rfConnect");
        if (b) b.addEventListener("click", async () => {
            b.disabled = true;
            try { await connectTasks(); window.sfShowRailFeladatok(); }
            catch (err){ alert("Nem sikerült csatlakozni: " + (err.message || err)); b.disabled = false; }
        });
    }

    function wireRailFeladatok(){
        const inp = document.getElementById("rfInput"), add = document.getElementById("rfAdd");
        const doAdd = async () => {
            if (!inp || pgBusy) return;
            const nyers = inp.value.trim(); if (!nyers) return;
            const p = fdNyelv(nyers);
            const sel = document.getElementById("rfList");
            const listId = (sel && sel.value) || rfAddListId || pgListId || (await ensurePGList(true));
            if (sel && sel.value) rfAddListId = sel.value;
            pgBusy = true; inp.disabled = true;
            try {
                await fdLetrehoz(listId, p.cim, p.datum, p.hm);
                await loadAllTasks(true); await loadTaskMeta(); refreshPGViews(); refreshCalTaskChips();
                const ni = document.getElementById("rfInput"); if (ni){ ni.value = ""; ni.focus(); }
            }
            catch(e){ alert("Nem sikerült hozzáadni: " + (e.message || e)); inp.disabled = false; }
            finally { pgBusy = false; }
        };
        if (add) add.addEventListener("click", doAdd);
        if (inp) inp.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); doAdd(); } });
        document.querySelectorAll("#railFeladatokMount [data-rftoggle]").forEach(cb => cb.addEventListener("change", () => fdPipa(cb, cb.dataset.rftoggle)));
        document.querySelectorAll("#railFeladatokMount [data-rfdel]").forEach(bt => bt.addEventListener("click", () => pgDelete(bt.dataset.rfdel)));
        // Feladat húzása a naptárba – ugyanaz a mechanizmus, mint a PÉNZEM/KARRIEREM
        // soroknál, csak "task" forrás-jelöléssel (a feladat a listán marad, nem
        // törlődik/nem lesz kész automatikusan a naptárba húzástól).
        document.querySelectorAll("#railFeladatokMount .rf-row[draggable]").forEach(row => {
            row.addEventListener("dragstart", e => {
                const name = row.dataset.name || "";
                draggingEvent = null;
                draggingTaskId = row.dataset.rfid || null;
                e.dataTransfer.setData("text/plain", JSON.stringify({ name, list: "task", taskId: draggingTaskId }));
                e.dataTransfer.effectAllowed = "move";
                const ghost = document.createElement("div");
                ghost.textContent = name;
                ghost.style.cssText = "position:absolute;top:-1000px;left:-1000px;padding:6px 12px;background:#1f5fd0;color:#fff;border-radius:8px;font-size:12px;font-weight:600;box-shadow:0 4px 12px rgba(15,47,95,.3);";
                document.body.appendChild(ghost);
                e.dataTransfer.setDragImage(ghost, 12, 12);
                setTimeout(() => ghost.remove(), 0);
            });
            row.addEventListener("dragend", () => { draggingTaskId = null; });
        });
        const doneToggle = document.getElementById("rfDoneToggle");
        if (doneToggle) doneToggle.addEventListener("click", () => { railFeladatokDoneOpen = !railFeladatokDoneOpen; renderRailFeladatok(); });
        const openFull = document.getElementById("rfOpenFull");
        if (openFull) openFull.addEventListener("click", e => { e.preventDefault(); const l = document.querySelector('.nav a[data-page="feladatok"]'); if (l) l.click(); });
    }

    window.sfShowRailFeladatok = async function(){
        const m = document.getElementById("railFeladatokMount"); if (!m) return;
        // A Google Tasks fiókonként privát – "ránézéskor" (view-as) ezt nem
        // lehet megmutatni, ugyanúgy, mint a teljes PG Modulnál.
        const ownUid = window.sfCurrentUser && window.sfCurrentUser.uid;
        if (window.sfViewedUid && window.sfViewedUid !== ownUid){
            const emp = (window.sfViewAsMind || window.sfViewAsEmployees || []).find(e => e.uid === window.sfViewedUid);
            m.innerHTML = `<div class="rf-empty">A Google Tasks fiókonként privát – ${escM(emp ? (emp.name || emp.email) : "a munkatárs")} feladatai innen nem érhetők el.</div>`;
            return;
        }
        if (!isConfigured){ renderRailFeladatokConnect("A Google bejelentkezés még nincs beállítva."); return; }
        m.innerHTML = window.sfVaz(2);
        try { await loadAllTasks(false); renderRailFeladatok(); }
        catch(e){
            renderRailFeladatokConnect((e.status === 401 || e.status === 403)
                ? "A feladatok eléréséhez engedélyezned kell a Google Tasks hozzáférést."
                : ("Nem sikerült betölteni a feladatokat: " + (e.message || e)));
        }
    };

    // A feladat a SAJÁT listájában módosul – a Feladatok panel több listát mutat.
    function taskById(id){
        return gtTasks.find(x => x.id === id) || pgTasks.find(x => x.id === id) || null;
    }
    async function pgToggle(id, checked){
        const t = taskById(id); if(!t) return;
        if(!t.listId) t.listId = pgListId;
        try {
            await taskSetDone(t, checked);
            if(checked) await fdSpawnNext(t);
            refreshPGViews(); refreshCalTaskChips();
        }
        catch(e){ alert("Nem sikerült frissíteni: " + (e.message || e)); }
    }

    // Ismétlődő feladat kipipálásakor megszületik a következő alkalom, ugyanazon
    // a listán, a szabály szerint eltolt határidővel.
    //
    // A kipipált példány ELVESZTI az ismétlődését: ő innentől előzmény, a szabályt
    // az új példány viszi tovább. Ez egyben azt is megakadályozza, hogy egy
    // ki-be pipálgatásból több másolat szülessen.
    async function fdSpawnNext(t){
        const repKey = taskRepeat(t);
        if(!repKey) return;
        const cur = t.due ? String(t.due).substring(0, 10) : "";
        const next = fdNextDue(cur, repKey);
        if(!next) return;
        const note = taskNote(t), prio = taskPrio(t), hm = taskTimeHM(t);
        const toPg = t.listId === pgListId;
        const body = { title: t.title || "", due: next + "T00:00:00.000Z" };
        if(toPg){
            body.notes = JSON.stringify({ p: prio || "", type:"szemelyes", done:false, note: note || "", created: fdToday() });
        } else if(note){
            body.notes = note;
        }
        try {
            const created = await tasksFetch(`/lists/${t.listId}/tasks`, { method:"POST", body: JSON.stringify(body) }, true);
            const mp = { hm: hm || "", rep: repKey, tg: taskTags(t).join(", ") };
            if(!toPg) mp.p = prio || "";
            if(created && created.id) await taskMetaSet(created.id, mp);
            await taskMetaSet(t.id, { rep: "" });     // a kipipált példány már nem ismétlődik
            await loadAllTasks(true);
        } catch(e){
            // A pipálás már sikerült – ezt külön mondjuk meg, hogy ne higgye
            // valaki, hogy az sem ment át.
            alert("A feladat kipipálva, de a következő alkalmat nem sikerült létrehozni: " + (e.message || e));
        }
    }

    // Feladat áthúzása másik listába. A Google Tasks API nem tud listák között
    // áthelyezni, ezért: új feladat a célistán → a régi törlése. A feladat így új
    // azonosítót kap, tehát a saját mellék-táblánkat (óra, prioritás) át kell
    // kötni rá, a régi bejegyzést pedig kiürítjük.
    //
    // A jegyzet két helyen lakhat, és a két listafajta között át kell fordítani:
    // a PG listán a notes a modul JSON-metaadata (a jegyzet abban utazik), idegen
    // listán viszont a notes maga a jegyzet – oda JSON soha nem kerülhet.
    let fdMoveBusy = false;
    async function fdMoveToList(taskId, targetListId){
        if(fdMoveBusy) return;
        const t = taskById(taskId);
        if(!t || !targetListId || t.listId === targetListId) return;
        const target = gtLists.find(l => l.id === targetListId);
        // Az akciótervhez kötött feladat a PG listán kell maradjon: a PG Modul
        // a pgListId-n keresi (lásd az akcio-szinkront), egy másik listán már
        // nem találná meg, és a kipipálás némán elszakadna.
        if(typeof pgAkciok !== "undefined" && (pgAkciok || []).some(a => a.taskId === taskId)){
            alert("Ez a feladat egy akciótervhez tartozik, ezért a Bedolgozás listáján kell maradnia.\n\nHa mégis máshová kell, előbb az akciótervnél bontsd a kapcsolatot.");
            return;
        }
        const note = taskNote(t);                 // a jegyzet, bármelyik formából
        const prio = taskPrio(t);                 // a prioritás, bármelyik formából
        const hm = taskTimeHM(t);
        const toPg = targetListId === pgListId;
        const body = { title: t.title || "" };
        if(t.due) body.due = t.due;
        if(t.status === "completed") body.status = "completed";
        if(toPg){
            const meta = { p: prio || "", type:"szemelyes", done: taskIsDone(t), note: note || "", created: fdToday() };
            body.notes = JSON.stringify(meta);
        } else if(note){
            body.notes = note;
        }
        fdMoveBusy = true;
        try {
            const created = await tasksFetch(`/lists/${targetListId}/tasks`, { method:"POST", body: JSON.stringify(body) }, true);
            // Csak a sikeres másolás UTÁN törlünk – így egy megszakadt hálózat
            // legrosszabb esetben duplikál, de nem tüntet el feladatot.
            await tasksFetch(`/lists/${t.listId}/tasks/${t.id}`, { method:"DELETE" }, true);
            // A saját mezők átkötése az új azonosítóra. A PG listán a prioritás a
            // notes-ban utazik, ezért oda nem írjuk be még egyszer.
            const mp = { hm: hm || "" };
            if(!toPg) mp.p = prio || "";
            if(created && created.id && (mp.hm || mp.p)) await taskMetaSet(created.id, mp);
            // A régi bejegyzés kiürítése (a merge miatt törölni nem tudjuk, üresre
            // írjuk – ez az app máshol is használt módja).
            if(taskMetaOf(t).hm || taskMetaOf(t).p) await taskMetaSet(t.id, { hm:"", p:"" });
            if(fdOpenId === t.id) fdOpenId = created && created.id ? created.id : null;
            await loadAllTasks(true);
            refreshPGViews(); refreshCalTaskChips();
            if(typeof initCalendar === "function" && document.getElementById("wkCanvas")) initCalendar();
        } catch(e){
            alert(`Nem sikerült áthelyezni a(z) „${(target && target.title) || "másik"}” listába: ` + (e.message || e));
            await loadAllTasks(true).catch(()=>{});
            refreshPGViews();
        } finally { fdMoveBusy = false; }
    }

    async function pgDelete(id){
        const t = taskById(id);
        const listId = (t && t.listId) || pgListId;
        // Idegen (nem a PG Modul által kezelt) listán rákérdezünk: az a lista
        // nem az appban készült, ott a törlés váratlan lenne.
        if(t && listId !== pgListId && !confirm(`Törlöd ezt a feladatot a(z) „${t.listTitle}” listáról?\n\n${t.title || ""}`)) return;
        try {
            await tasksFetch(`/lists/${listId}/tasks/${id}`, { method:"DELETE" }, true);
            await loadAllTasks(true); refreshPGViews();
            document.querySelectorAll(`[data-gtask="${id}"]`).forEach(el => el.remove());
        }
        catch(e){ alert("Nem sikerült törölni: " + (e.message || e)); }
    }
    // a csúsztatós sorműveletekhez (telefonon balra húzott feladatsor)
    window.sfFdMuvelet = { kesz: id => { const t = taskById(id); if(t) pgToggle(id, !taskIsDone(t)); }, torol: id => pgDelete(id), kesz_e: id => { const t = taskById(id); return !!(t && taskIsDone(t)); } };

    // ===================== BEDOLGOZÁS (Starter PG → PG 1–4 → Lezárás) =====================
    // Az új munkatárs 1:1 bedolgozása a közvetlen vezetővel, a GST „4 hetes
    // bedolgozás” ütemében. Egy lépés = egy alkalom: napirend pipálással, (később)
    // prezentáció, házi feladat. A házi a munkatárs akciótervébe kerül (pg_akcio),
    // és a vezető csak akkor lép tovább, ha a lépés házija kész – ezt ő bírálhatja felül.
    // Adat: bedolgozas/{mtUid} = { mtUid, mtName, leaderUid, leaderName, start, lepes ('kesz' a végén),
    //   pipa:{pontId:nap}, datum:{lepesId:nap}, hazi:{lepesId:[{id,t,a:akcioId}]}, lezarva:{lepesId:nap}, created, updated }.
    // A vezetői jegyzet külön: bedolgozas_v/{mtUid} = { jegyzet:{lepesId:szöveg} } – a munkatárs nem látja.
    // A munkatárs csak a lényeget látja (hol tart, következő alkalom, házi) – a napirend a vezetőé.
    // Sablon: config/bedolgozas (csak az admin szerkeszti).
    const BED_ALAP_SZOVEG = [
        ['starter', 'Starter PG', 0, `Starter beszélgetés
Start App ellenőrzése
- Adatok ellenőrzése
- Belépési adatok elkérése
Személyes adatok ellenőrzése
Oktatás / training időpontok átbeszélése
Kulcstartó beszélgetés
Kulcstartó elemzés leegyeztetése
Akadémia jelentkezés kiválasztása
Akadémia jelentkezés leadása`, ''],
        ['pg1', 'PG 1', 2, `PG 1 beszélgetés
Körülmények letisztázása
Munkatárs beszélgetés (Pótember)
Saját elemzés
Notion átadása
Alap tananyag átadása (Notion)
Alap training`, ''],
        ['pg2', 'PG 2', 4, `PG 2 beszélgetés – Karrierbeszélgetés
2 órás füzet
Kifizetés / hónap zárása
Jutalékos rendszer
Alap training`, 'Írj 5 nevet a 2 órás füzetbe'],
        ['pg3', 'PG 3', 11, `PG 3 beszélgetés
10 perces füzet
Heti terv – Teamup
Telefonparty meghívás
Alap training`, ''],
        ['pg4', 'PG 4', 18, `Sikerfüzet
Költségvetés
Havi terv + heti terv
Célok (célfal, éves)
Eximusz
Alap training`, ''],
        ['lezaras', 'Lezárás', 25, `Csendes PG (opcionális)
Vállalkozás nyitásának átbeszélése`, '']
    ];
    // A lépések alapértelmezett diái a „Bedolgozás 2026” anyagból (lásd BED_DIAK); a sablonban átírhatók.
    const BED_ALAP_DIAK = { starter: '15-25', pg1: '26-27', pg2: '28-36', pg3: '37-42', pg4: '43-46', lezaras: '' };
    const bedDiakSzoveg = l => l.diak != null ? String(l.diak) : (BED_ALAP_DIAK[l.id] || '');
    // A lépés fő témája: ezt látja a munkatárs a következő alkalomról (a napirendet nem).
    const BED_ALAP_TEMA = { starter: 'Indulás – ismerkedés és az első lépések', pg1: 'A körülményeid és a saját elemzésed', pg2: 'Karrierbeszélgetés',
        pg3: 'Ügyfélmunka és heti tervezés', pg4: 'Tervezés és célok', lezaras: 'A bedolgozás lezárása' };
    const bedTema = l => l.tema != null ? String(l.tema) : (BED_ALAP_TEMA[l.id] || '');
    // „1-3, 5” ↔ [1,2,3,5]
    const bedSzamok = (s, max) => { const ki = [];
        String(s || '').split(/[,;]/).forEach(r => { const m = r.trim().match(/^(\d+)\s*(?:[-–]\s*(\d+))?$/); if(!m) return;
            const a = +m[1], b = m[2] ? +m[2] : a; for(let i = Math.min(a, b); i <= Math.max(a, b); i++) if(i >= 1 && i <= max && !ki.includes(i)) ki.push(i); });
        return ki.sort((x, y) => x - y); };
    const bedSzamSzoveg = l => { const r = []; l.forEach(i => { const u = r[r.length - 1]; if(u && i === u[1] + 1) u[1] = i; else r.push([i, i]); });
        return r.map(([a, b]) => a === b ? String(a) : `${a}-${b}`).join(', '); };
    // A lépés prezentációja: a Prezentációk oldal egyik (a közösen szerkesztett változatában) prezentációja, és benne a választott diák.
    // A régi beállítás a teljes „Bedolgozás 2026” anyagra számozta a diákat – ezt a szétszedett fejezet-prezentációra fordítjuk.
    const bedPrezik = () => { try {
        if(typeof pziSablonokMind !== 'function') return [];
        const k = (typeof pziKozos !== 'undefined' && pziKozos) || store.load('sf_kozos_prezi_sablonok', null) || {};
        return pziSablonokMind({ sablonok: k.sablonok || {}, rejtettSablonok: k.rejtettSablonok || [] }).filter(p => (p.diak || []).length);
    } catch(_){ return []; } };
    function bedPreziOf(l){
        if(l.prezi) return { id: l.prezi, diak: String(l.diak || '') };
        const glob = typeof BED_DIAK !== 'undefined' ? bedSzamok(bedDiakSzoveg(l), BED_DIAK.length) : [];
        const f = glob.length && typeof BED_FEJEZET !== 'undefined' ? BED_FEJEZET.find(([, , a, b]) => glob[0] >= a && glob[0] <= b) : null;
        if(!f) return { id: '', diak: '' };
        const lok = glob.filter(i => i >= f[2] && i <= f[3]).map(i => i - f[2] + 1);
        return { id: 'tpl-bed-' + f[0], diak: lok.length === f[3] - f[2] + 1 ? '' : bedSzamSzoveg(lok) };
    }
    // { p: prezentáció, idx: [1-től számozott diák] } – üres diák-lista = a prezentáció összes diája
    function bedPreziDiak(l){
        const { id, diak } = bedPreziOf(l), p = id ? bedPrezik().find(x => x.id === id) : null; if(!p) return null;
        const n = p.diak.length, idx = bedSzamok(diak, n);
        return { p, idx: idx.length ? idx : Array.from({ length: n }, (_, i) => i + 1) };
    }
    const bedPreziNev = p => String(p.n || 'Névtelen').replace(/^Bedolgozás 2026 · /, '');
    // A dia címe a listában: a szerkezetes diáknál a cím, a HTML-diáknál a szövegének eleje.
    const bedDiaCim = d => { if(!d) return '';
        if(d.c) return String(d.c);
        const t = String(d.h || '').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
        return t ? (t.length > 70 ? t.slice(0, 68) + '…' : t) : String(d.j || '').split('\n')[0].slice(0, 70); };
    function bedPrezi(l){
        const x = bedPreziDiak(l); if(!x) return;
        pziVetit({ ...x.p, id: 'bed-lepes', n: `Bedolgozás – ${l.n} · ${bedPreziNev(x.p)}`, diak: x.idx.map(i => x.p.diak[i - 1]) }, {}, {});
    }
    const bedUjId = () => 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    // Soronként egy pont, „- ” kezdetű sor = alpont. A már meglévő pontok id-ja
    // szöveg szerint megmarad, hogy a sablon szerkesztése ne vigye el a pipákat.
    function bedSorokParse(szoveg, regi, alapId, alpontos){
        const regiek = []; (regi || []).forEach(p => { regiek.push(p); (p.al || []).forEach(a => regiek.push(a)); });
        const hasznalt = new Set();
        // a pont által megnyitott menüpontok (nyit) a szöveggel együtt öröklődnek
        let utolso = null;
        const idFor = (t, alap) => { const r = regiek.find(x => x.t === t && !hasznalt.has(x.id)); utolso = r; const id = r ? r.id : (regi ? bedUjId() : alap); hasznalt.add(id); return id; };
        const pont = (id, t) => { const p = { id, t }; const ny = utolso ? utolso.nyit : (regi ? null : BED_ALAP_NYIT[t]); if(ny && ny.length) p.nyit = [...ny]; return p; };
        const ki = [];
        String(szoveg || '').split('\n').forEach(sor => {
            const al = alpontos && /^\s*[-–•]\s*/.test(sor), t = sor.replace(/^\s*[-–•]\s*/, '').trim(); if(!t) return;
            if(al && ki.length){ const p = ki[ki.length - 1]; (p.al = p.al || []).push(pont(idFor(t, `${p.id}-${p.al.length}`), t)); }
            else ki.push(pont(idFor(t, `${alapId}-${ki.length}`), t));
        });
        return ki;
    }
    // Menüpontok a bedolgozás alatt: ami mindig látszik (nyitAlap), és amit egy napirendi pont kipipálása megnyit (pont.nyit).
    // A megnyitás ADOTT hozzáférés: az Admin → Hozzáférés tiltásán felül nyitja meg az oldalt, amíg a pont ki van pipálva.
    const BED_ALAP_NYIT = {
        'PG 2 beszélgetés – Karrierbeszélgetés': ['struktura'], '2 órás füzet': ['ketoras'],
        'PG 3 beszélgetés': ['home'], '10 perces füzet': ['ugyfelek'], 'Heti terv – Teamup': ['havi'], 'Telefonparty meghívás': ['telefonparty'],
        'Havi terv + heti terv': ['havi', 'eves'],
    };
    const BED_ALAP_LAPOK = ['feladatok', 'pg', 'tudastar', 'prezik'];
    const bedNyitAlap = () => Array.isArray(bedSablon && bedSablon.nyitAlap) ? bedSablon.nyitAlap : BED_ALAP_LAPOK;
    // a bedolgozásban kiosztható oldalak: a Sikerfüzet és a közös menüpontok (a Stoa és a linkek nem)
    const bedLapok = () => [['home', 'Sikerfüzet', 'ovb'], ...(typeof window.sfLapLista === 'function' ? window.sfLapLista() : []).filter(([k, , t]) => t !== 'priv' && !String(k).startsWith('lk_') && k !== 'admin' && k !== 'home')];
    const bedLapNev = k => ((bedLapok().find(x => x[0] === k) || [])[1]) || k;
    const bedPontMind = l => (l.pontok || []).flatMap(p => [p, ...(p.al || [])]);
    // a még az új beállítás előtt mentett programban az alapértelmezés (szöveg szerint) érvényes
    const bedPontNyit = p => p.nyit || (bedSablon && bedSablon.nyitAlap == null ? BED_ALAP_NYIT[p.t] || [] : []);
    // Egy bedolgozás által megnyitott oldalak (null, ha nincs folyamatban lévő / lezárt bedolgozás).
    function bedNyitottLapok(d){
        if(!d || !bedSablon) return null;
        const ki = new Set(bedNyitAlap()), pipa = d.pipa || {};
        (bedSablon.lepesek || []).forEach(l => bedPontMind(l).forEach(p => { if(pipa[p.id]) bedPontNyit(p).forEach(k => ki.add(k)); }));
        return ki;
    }
    window.sfBedNyitott = uid => {
        const own = pgOwnUid();
        const d = uid === own ? bedSajat : bedDocs[uid];
        return bedNyitottLapok(d);
    };
    // A Sikerfüzet (kezdőlap) a bedolgozás alatt zárva, ha a program valahol megnyitandó oldalként szerepelteti, és még nem nyílt meg.
    window.sfBedHomeZart = () => {
        const d = bedSajat; if(!d || d.lepes === 'kesz' || !bedSablon) return false;
        const hasznalt = bedNyitAlap().includes('home') || (bedSablon.lepesek || []).some(l => bedPontMind(l).some(p => bedPontNyit(p).includes('home')));
        if(!hasznalt) return false;
        const ny = bedNyitottLapok(d); return !(ny && ny.has('home'));
    };
    // Az üdvözlő képernyő adatai: hol tart a bedolgozás, ki a vezető, mikor a következő alkalom.
    window.sfBedUdv = () => {
        const d = bedSajat; if(!d || !bedSablon || d.lepes === 'kesz') return null;
        const L = bedLepesek(), ai = Math.min(bedIdx(d), L.length - 1), l = L[ai]; if(!l) return null;
        return {
            vezeto: d.leaderName || '', lepes: l.n, datum: pgDateLabel(bedDatum(d, l)), ymd: bedDatum(d, l), lepcso: bedLepcso(d, false),
            // a napirendet szándékosan nem mutatjuk (legyen meglepetés) – csak a lépés fő témáját
            tema: bedTema(l),
            // a már kiadott házik (a lépés sorrendjében); done: null = más adta ki, az állapota nem látszik
            hazi: L.slice(0, ai + 1).flatMap(x => bedHazik(d, x).filter(h => h.a).map(h => ({ id: h.a, t: h.t, done: h.done, lepes: x.n })))
        };
    };
    window.sfBedHaziPipa = async (akcioId, done) => { await pgToggleAkcio(akcioId, done); };
    // Belépéskor: a saját bedolgozás betöltése, hogy a menü a megnyitott oldalakat mutassa.
    window.sfBedMenuBetolt = async function(){
        if(!isConfigured) return;
        try { if(!bedSablon) bedSablon = (await getBedSablon().catch(() => null)) || null; } catch(e){}
        if(!bedSablon || !Array.isArray(bedSablon.lepesek) || !bedSablon.lepesek.length) bedSablon = bedAlapSablon();
        try { bedSajat = await getBedolgozas(pgOwnUid()); } catch(e){ bedSajat = null; }
        // a házi feladatok állapota (az üdvözlő képernyőn kipipálhatók)
        if(bedSajat && bedSajat.lepes !== 'kesz'){ try { pgAkciok = (await getAkciok(pgOwnUid())) || pgAkciok; } catch(e){} }
        if(typeof window.sfApplyPageAccess === 'function') window.sfApplyPageAccess();
    };
    const bedAlapSablon = () => ({ nyitAlap: [...BED_ALAP_LAPOK], lepesek: BED_ALAP_SZOVEG.map(([id, n, nap, pont, hazi]) =>
        ({ id, n, nap, diak: BED_ALAP_DIAK[id] || '', pontok: bedSorokParse(pont, null, id, true), hazi: bedSorokParse(hazi, null, id + '-h', false) })) });
    const bedSorokSzoveg = l => l.map(p => [p.t, ...(p.al || []).map(a => '- ' + a.t)].join('\n')).join('\n');

    let bedSablon = null, bedDocs = {}, bedVez = {}, bedSajat = null, bedOpen = null, bedNezett = null;
    async function bedLoad(){
        try { bedSablon = await getBedSablon(); } catch(e){ bedSablon = null; }
        if(!bedSablon || !Array.isArray(bedSablon.lepesek) || !bedSablon.lepesek.length) bedSablon = bedAlapSablon();
        const emps = pgEmployees();
        const l = await Promise.all(emps.map(e => getBedolgozas(e.uid).catch(() => null)));
        bedDocs = {}; emps.forEach((e, i) => { if(l[i]) bedDocs[e.uid] = l[i]; });
        const v = await Promise.all(emps.map(e => bedDocs[e.uid] ? getBedVezetoi(e.uid).catch(() => null) : null));
        bedVez = {}; emps.forEach((e, i) => { if(bedDocs[e.uid]) bedVez[e.uid] = Object.assign({ jegyzet: {} }, v[i] || {}); });
        // az első változatban a jegyzet a munkatárs által is olvasható dokumentumban volt – átköltöztetjük
        for(const uid of Object.keys(bedDocs)){
            const d = bedDocs[uid]; if(!d.jegyzet || !Object.keys(d.jegyzet).length) continue;
            bedVez[uid].jegyzet = Object.assign({}, d.jegyzet, bedVez[uid].jegyzet);
            try { await saveBedVezetoi(uid, bedVez[uid]); delete d.jegyzet; await bedMent(d); } catch(e){ console.warn('A bedolgozás jegyzetének átköltöztetése nem sikerült:', e); }
        }
        try { bedSajat = await getBedolgozas(pgOwnUid()); } catch(e){ bedSajat = null; }
        if(typeof window.sfApplyPageAccess === 'function') window.sfApplyPageAccess();
    }
    const bedLepesek = () => bedSablon.lepesek;
    const bedPlusz = (ds, n) => { const x = new Date((ds || pgToday()) + 'T12:00:00'); x.setDate(x.getDate() + (+n || 0)); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
    const bedIdx = d => d.lepes === 'kesz' ? bedLepesek().length : Math.max(0, bedLepesek().findIndex(l => l.id === d.lepes));
    const bedDatum = (d, l) => (d.datum || {})[l.id] || bedPlusz(d.start, l.nap);
    const bedPontIdk = l => (l.pontok || []).flatMap(p => [p.id, ...(p.al || []).map(a => a.id)]);
    const bedPontDb = (d, l) => bedPontIdk(l).filter(id => (d.pipa || {})[id]).length;
    // A lépés házijai: a sablonból jövők (kiadva vagy még nem) + a vezető saját, külön kiadott házijai.
    // done: true/false, vagy null, ha az akciótervet más vezető adta ki (nem látjuk az állapotát).
    function bedHazik(d, l){
        const kiadott = (d.hazi || {})[l.id] || [];
        const sab = (l.hazi || []).map(h => { const k = kiadott.find(x => x.id === h.id); return { id: h.id, t: h.t, a: k ? k.a : '' }; });
        const extra = kiadott.filter(k => !(l.hazi || []).some(h => h.id === k.id)).map(k => ({ id: k.id, t: k.t, a: k.a, extra: true }));
        return [...sab, ...extra].map(h => { const ak = h.a ? pgAkciok.find(x => x.id === h.a) : null; return { ...h, done: ak ? !!ak.done : h.a ? null : false }; });
    }
    const bedHaziNyitott = (d, l) => bedHazik(d, l).filter(h => h.done === false).length;
    const bedElakadt = d => d.lepes !== 'kesz' && d.updated && (Date.now() - new Date(d.updated).getTime()) > 7 * 864e5;
    async function bedMent(d){
        d.updated = new Date().toISOString();
        const { id, ...adat } = d;
        try { await saveBedolgozas(d.mtUid, adat); return true; }
        catch(e){
            alert(/permission/i.test(e.code || e.message || '')
                ? 'A bedolgozás nem menthető: a Firestore-szabályt még ki kell telepíteni (firebase deploy --only firestore:rules), vagy nem vagy a munkatárs vezetője.'
                : 'Nem sikerült menteni: ' + (e.message || e));
            return false;
        }
    }
    const bedIc = d => pgIc(d);
    function bedToast(html, jo){
        document.querySelectorAll('.bed-toast').forEach(x => x.remove());
        const t = document.createElement('div'); t.className = 'bed-toast' + (jo ? '' : ' zar'); t.setAttribute('role', 'status'); t.innerHTML = html;
        document.body.appendChild(t); setTimeout(() => t.classList.add('el'), 3200); setTimeout(() => t.remove(), 3700);
    }
    function bedLepcso(d, kattinthato){
        const L = bedLepesek(), ai = bedIdx(d), nez = bedNezett || (L[Math.min(ai, L.length - 1)] || {}).id;
        return `<div class="bed-lepcso">${L.map((l, i) => {
            const all = i < ai ? 'kesz' : i === ai ? 'akt' : 'jovo', dt = i < ai ? (d.lezarva || {})[l.id] : bedDatum(d, l);
            const tag = kattinthato ? 'button type="button"' : 'div';
            return `<${tag} class="bed-l ${all}${kattinthato && l.id === nez ? ' nez' : ''}"${kattinthato ? ` data-bedlep="${escM(l.id)}"` : ''}>
                <i>${i < ai ? '✓' : i + 1}</i><b>${escM(l.n)}</b><small>${dt ? escM(pgDateLabel(dt)) : ''}</small></${kattinthato ? 'button' : 'div'}>`; }).join('')}</div>`;
    }
    function bedMini(d){
        const L = bedLepesek(), ai = bedIdx(d);
        return `<span class="bed-mini">${L.map((l, i) => `<i class="${i < ai ? 'kesz' : i === ai ? 'akt' : ''}" title="${escM(l.n)}"></i>`).join('')}</span>`;
    }
    function bedListaHtml(){
        const vezeto = !!(window.sfIsLeader || window.sfIsAdmin);
        const sajat = bedSajat ? bedSajatHtml() : '';
        if(!vezeto) return sajat || `<div class="card"><div class="card-body pg-empty">Nincs folyamatban bedolgozásod.</div></div>`;
        const emps = pgEmployees(), aktiv = emps.filter(e => bedDocs[e.uid]), uj = emps.filter(e => !bedDocs[e.uid]);
        const sor = e => { const d = bedDocs[e.uid], L = bedLepesek(), ai = bedIdx(d), l = L[ai];
            const ny = l ? bedHaziNyitott(d, l) : 0;
            return `<button class="pg-rec bed-rec" data-bedopen="${escM(e.uid)}">
                <span class="pg-rec-name">${escM(d.mtName || e.name || e.email)}</span>${bedMini(d)}
                <span class="pg-chip">${d.lepes === 'kesz' ? 'Lezárva' : escM(l ? l.n : '')}</span>
                <span class="pg-rec-meta">${l ? `${bedPontDb(d, l)}/${bedPontIdk(l).length} pont · ${escM(pgDateLabel(bedDatum(d, l)))}` : escM(pgDateLabel(d.lezarvaNap || ''))}</span>
                ${ny ? `<span class="pg-rec-ak">${ny} házi nyitott</span>` : ''}${bedElakadt(d) ? '<span class="pg-chip bed-elakadt">7+ napja nem mozdult</span>' : ''}
            </button>`; };
        const ujSor = uj.length ? `<div class="bed-uj">
                <b class="bed-uj-cim">Új bedolgozás</b>
                <label class="bed-cimke">Munkatárs<select id="bedUjMt">${uj.map(e => `<option value="${escM(e.uid)}">${escM(e.name || e.email)}</option>`).join('')}</select></label>
                <label class="bed-cimke">Starter PG napja<input type="date" id="bedUjNap" value="${pgToday()}"></label>
                <button class="btn primary" id="bedUjBtn">+ Bedolgozás indítása</button>
            </div>` : emps.length ? '' : `<div class="pg-empty">Nincs hozzád rendelt munkatárs. Az Admin → Hozzáférés fülön állítható be, ki tartozik hozzád.</div>`;
        const savok = `<div class="bed-ut">${bedLepesek().map((l, i) => `<span class="bed-ut-l"><i>${i + 1}</i>${escM(l.n)}</span>`).join('<span class="bed-ut-ny">›</span>')}</div>`;
        return `${sajat}<section class="card pg-card">
            <div class="card-head"><h2><span class="icon">${bedIc('<path d="M4 20h4l10-10-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>')}</span>Bedolgozás</h2>
                ${window.sfIsAdmin ? '<button class="bed-link" id="bedSablonBtn" type="button">Program szerkesztése</button>' : `<span class="pg-count">${aktiv.length} folyamatban</span>`}</div>
            <div class="card-body">${savok}
                <p class="pg-note-txt" style="margin:0 0 14px">1:1-ben, lépésről lépésre. A következő lépésre akkor lépj, ha az előző házi feladata kész. A kiadott házi feladat a munkatárs <b>Feladatok</b> oldalára kerül, az „Akcióterveim” közé (a következő alkalom napjára), ő pipálja ki – te a sorában látod, hány nyitott.</p>
                ${ujSor}
                ${aktiv.length ? `<div class="pg-group">Folyamatban · ${aktiv.length}</div>${aktiv.map(sor).join('')}` : (emps.length ? `<div class="bed-ures">${bedIc('<path d="M4 20h4l10-10-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>')}<b>Még nincs folyamatban bedolgozás</b><span>Válassz munkatársat és a Starter PG napját, majd indítsd el.</span></div>` : '')}</div>
        </section>`;
    }
    function bedPontokHtml(d, l, szerk){
        const pipa = d.pipa || {};
        const nyit = p => { const ny = szerk ? bedPontNyit(p) : []; if(!ny.length) return '';
            const n = ny.map(bedLapNev).join(', ');
            return pipa[p.id] ? `<span class="bed-ny-jel nyit" title="A munkatárs menüjében megnyílt">🔓 ${escM(n)} megnyílt</span>` : `<span class="bed-ny-jel" title="Kipipálva megnyílik a munkatárs menüjében">🔒 ${escM(n)} – pipálásra nyílik</span>`; };
        const cb = (p, al) => `<label class="pg-ag-item${al ? ' bed-al' : ''}"><input type="checkbox"${szerk ? ` data-bedpipa="${escM(p.id)}"` : ' disabled'}${pipa[p.id] ? ' checked' : ''}><span>${escM(p.t)}</span>${nyit(p)}${pipa[p.id] ? `<small class="bed-mikor">${escM(pgDateLabel(pipa[p.id]))}</small>` : ''}</label>`;
        return `<div class="bed-pontok">${(l.pontok || []).map(p => cb(p) + (p.al || []).map(a => cb(a, true)).join('')).join('')}</div>`;
    }
    function bedHaziHtml(d, l, szerk){
        const h = bedHazik(d, l);
        const sor = x => `<div class="pg-ak${x.done ? ' done' : ''}"><span class="pg-ak-txt">${escM(x.t)}</span>
            ${!x.a ? (szerk ? `<button class="pg-ak-task" data-bedki="${escM(x.id)}">Kiadom</button>` : '<span class="pg-ak-from">még nincs kiadva</span>')
              : x.done ? '<span class="pg-ak-task on">✓ Kész</span>' : x.done === null ? '<span class="pg-ak-from">kiadva</span>' : '<span class="pg-ak-from">' + sfIkon('ora') + ' Folyamatban</span>'}</div>`;
        return `<div class="pg-ak-list">${h.length ? h.map(sor).join('') : '<div class="pg-empty" style="padding:8px 0;text-align:left">Ehhez a lépéshez nincs házi feladat.</div>'}</div>
            ${szerk ? `<div class="bed-hazi-add"><input type="text" class="pg-ak-inp" id="bedHaziUj" placeholder="Saját házi feladat kiadása…" maxlength="300"><button class="btn" id="bedHaziUjBtn">Kiadom</button></div>
            <p class="pg-note-txt">A kiadott házi a munkatárs Feladatok oldalán, az „Akcióterveim” között jelenik meg (a következő alkalom napjára), ő pipálja ki.</p>` : ''}`;
    }
    function bedReszletHtml(uid){
        const d = bedDocs[uid]; if(!d) return bedListaHtml();
        const L = bedLepesek(), ai = bedIdx(d), kesz = d.lepes === 'kesz';
        const l = L.find(x => x.id === bedNezett) || L[Math.min(ai, L.length - 1)], li = L.indexOf(l), akt = li === ai;
        const kov = L[li + 1], ny = bedHaziNyitott(d, l);
        const allapot = li < ai ? `<span class="pg-chip alt">Kész · ${escM(pgDateLabel((d.lezarva || {})[l.id] || ''))}</span>` : akt ? '<span class="pg-chip">Aktuális lépés</span>' : '<span class="pg-chip alt">Később</span>';
        const tovabb = akt && !kesz ? `<div class="pg-edit-foot bed-lab">
                ${ny ? `<span class="bed-var">Még ${ny} házi feladat nincs kész – a következő lépés előtt fejezze be. <button type="button" class="bed-link" data-bedtovabb="1">Mégis továbblépek</button></span>` : ''}
                <button class="btn primary" data-bedtovabb="0"${ny ? ' disabled' : ''} style="background:var(--blue);color:#fff;border-color:var(--blue);">${kov ? `Kész – tovább: ${escM(kov.n)} →` : 'Bedolgozás lezárása ✓'}</button></div>` : '';
        return `<section class="card pg-card bed-r">
            <div class="card-head"><button class="pg-back" id="bedVissza">← Vissza</button><h2 style="margin-left:6px">${escM(d.mtName || pgEmpName(uid))}</h2>
                <span class="pg-count">Vezető: ${escM(d.leaderName || '')}</span></div>
            <div class="card-body">
                ${bedLepcso(d, true)}
                ${kesz ? `<div class="bed-kesz">✓ A bedolgozás lezárva${d.lezarvaNap ? ' · ' + escM(pgDateLabel(d.lezarvaNap)) : ''} – innentől Fix PG.</div>` : ''}
                <div class="bed-fej"><h3>${escM(l.n)}</h3>${allapot}
                    <label class="bed-cimke">Alkalom napja <input type="date" class="pg-inp" data-beddat="${escM(l.id)}" value="${escM(bedDatum(d, l))}"></label></div>
                <div class="bed-racs">
                    <div><h4 class="bed-h">Napirend <small>${bedPontDb(d, l)}/${bedPontIdk(l).length}</small></h4>${bedPontokHtml(d, l, true)}</div>
                    <div>
                        <h4 class="bed-h">Prezentáció</h4>${(() => { const x = bedPreziDiak(l);
                            return x ? `<button type="button" class="bed-prezi-g" data-bedprezi><span>▶</span><b>Prezentáció indítása</b><small>${escM(x.p.n)} · ${x.idx.length === x.p.diak.length ? `mind a ${x.idx.length} dia` : `${x.idx.length} dia (${escM(bedSzamSzoveg(x.idx))})`}</small></button>`
                                : '<div class="bed-prezi">Ehhez a lépéshez nincs prezentáció.</div>'; })()}
                        <h4 class="bed-h">Házi feladat</h4>${bedHaziHtml(d, l, true)}
                        <h4 class="bed-h">Jegyzet <small>csak a vezetők látják</small></h4>
                        <textarea class="pg-ta" rows="3" data-bedjegyz="${escM(l.id)}" placeholder="Mit beszéltetek meg, mire figyelj a következő alkalommal…">${escM(((bedVez[uid] || {}).jegyzet || {})[l.id] || '')}</textarea>
                    </div>
                </div>
                ${tovabb}
                <div class="bed-also"><button type="button" class="pg-del-rec" id="bedTorol">Bedolgozás törlése</button></div>
            </div></section>`;
    }
    // A munkatárs saját nézete: csak a lényeg – hol tart, mikor a következő alkalom, mi a házija.
    function bedSajatTorzs(d){
        const L = bedLepesek(), ai = bedIdx(d), l = L[Math.min(ai, L.length - 1)];
        if(d.lepes === 'kesz') return '<div class="bed-kesz">✓ A bedolgozásod lezárult – gratulálunk! Innentől Fix PG.</div>';
        return `<div class="bed-fej"><h3>Most: ${escM(l.n)}</h3><span class="pg-chip">${escM(pgDateLabel(bedDatum(d, l)))}</span></div>
            <h4 class="bed-h">Házi feladat <small>ha kész, pipáld ki az Akciótervek között</small></h4>${bedHaziHtml(d, l, false)}`;
    }
    function bedSajatHtml(){
        const d = bedSajat;
        return `<section class="card pg-card bed-r">
            <div class="card-head"><h2><span class="icon">${bedIc('<path d="M4 20h4l10-10-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>')}</span>Bedolgozásom</h2><span class="pg-count">Vezető: ${escM(d.leaderName || '')}</span></div>
            <div class="card-body">${bedLepcso(d, false)}${bedSajatTorzs(d)}</div></section>`;
    }
    // A Mai nap panel kártyája (csak amíg tart a bedolgozás).
    window.sfBedSajatKartya = async function(){
        if(!isConfigured) return '';
        try { if(!bedSablon) bedSablon = (await getBedSablon().catch(() => null)) || null; } catch(e){}
        if(!bedSablon || !Array.isArray(bedSablon.lepesek) || !bedSablon.lepesek.length) bedSablon = bedAlapSablon();
        try { bedSajat = await getBedolgozas(pgOwnUid()); } catch(e){ bedSajat = null; }
        if(!bedSajat || bedSajat.lepes === 'kesz') return '';
        try { pgAkciok = (await getAkciok(pgOwnUid())) || pgAkciok; } catch(e){}
        const L = bedLepesek(), ai = bedIdx(bedSajat), l = L[Math.min(ai, L.length - 1)], h = bedHazik(bedSajat, l).filter(x => x.a);
        return `<div class="mn-bed">${bedMini(bedSajat)}<b>${escM(l.n)}</b><small>${escM(pgDateLabel(bedDatum(bedSajat, l)))}</small></div>
            ${h.length ? h.map(x => `<div class="mn-bed-h${x.done ? ' kesz' : ''}"><i>${x.done ? '✓' : ''}</i>${escM(x.t)}</div>`).join('') : '<p class="mn-u">Ehhez a lépéshez most nincs házi feladat.</p>'}
            <button type="button" class="mn-tobb" data-mnbed>Bedolgozásom ›</button>`;
    };
    window.sfBedMutat = () => { pgTab = 'bed'; bedOpen = null; const a = document.querySelector('.nav a[data-page="pg"]'); if(a){ if(a.classList.contains('active')) renderPG(); else a.click(); } };
    async function bedInditas(){
        const sel = document.getElementById('bedUjMt'), nap = document.getElementById('bedUjNap'); if(!sel) return;
        const uid = sel.value, L = bedLepesek(), most = new Date().toISOString();
        const d = { mtUid: uid, mtName: pgEmpName(uid), leaderUid: pgOwnUid(), leaderName: pgOwnName(), start: (nap && nap.value) || pgToday(),
                    lepes: L[0].id, pipa: {}, datum: {}, hazi: {}, lezarva: {}, created: most, updated: most };
        if(!(await bedMent(d))) return;
        bedDocs[uid] = d; bedVez[uid] = { jegyzet: {} }; bedOpen = uid; bedNezett = null; renderPG();
    }
    async function bedHaziKiad(d, l, h){
        const kov = bedLepesek()[bedLepesek().indexOf(l) + 1];
        const a = { mtUid: d.mtUid, mtName: d.mtName, text: h.t, prio: 'Magas', due: kov ? bedDatum(d, kov) : '', source: 'bedolgozas',
                    fromPgId: `bed:${d.mtUid}:${l.id}`, fromName: `Bedolgozás · ${l.n}`, leaderUid: pgOwnUid(), leaderName: pgOwnName(),
                    done: false, taskId: '', created: new Date().toISOString(), updated: new Date().toISOString() };
        try { a.id = await addAkcio(a); } catch(e){ alert('Nem sikerült kiadni a házi feladatot: ' + (e.message || e)); return; }
        pgAkciok.push(a);
        d.hazi = d.hazi || {}; (d.hazi[l.id] = d.hazi[l.id] || []).push({ id: h.id, t: h.t, a: a.id });
        await bedMent(d); renderPG();
    }
    // host megadásával a Beállítások oldalba ágyazva, ablak nélkül.
    function bedSablonModal(host){
        const ov = document.createElement('div'); ov.className = host ? 'bed-sab-beagy' : 'modal-overlay';
        const L = bedLepesek();
        // Munkapéldány: a szerkesztő egyszerre egy lépést mutat, ezért az összes lépés állapota itt él (nem a DOM-ban).
        // A menüpontok pontonként a szöveg szerint vannak kulcsolva, mert a napirend szövege szerkesztés közben változik.
        const nyAlap = [...bedNyitAlap()];
        const nyAll = L.map(l => { const m = {}; bedPontMind(l).forEach(p => { m[p.t] = [...bedPontNyit(p)]; }); return m; });
        const W = L.map(l => { const pr = bedPreziOf(l); return { n: l.n, nap: +l.nap || 0, tema: bedTema(l), prezi: pr.id, diak: pr.diak, p: bedSorokSzoveg(l.pontok || []), h: bedSorokSzoveg(l.hazi || []) }; });
        let akt = Math.max(0, Math.min(L.length - 1, +(bedSablonModal.akt || 0))), szoveg = false, pop = null, preziNyit = false;
        const PREZIK = bedPrezik();
        const wPrezi = w => PREZIK.find(x => x.id === w.prezi) || null;
        const wIdx = w => { const p = wPrezi(w); if(!p) return []; const i = bedSzamok(w.diak, p.diak.length); return i.length ? i : p.diak.map((_, j) => j + 1); };
        const preziGomb = () => { const w = W[akt], p = wPrezi(w), i = wIdx(w);
            return `<button type="button" class="bsb-mp bsb-pzg${preziNyit ? ' on' : ''}" data-bsbprezi title="A lépés Prezentáció gombja ezt indítja">▶ ${p ? `${escM(bedPreziNev(p))} · ${i.length === p.diak.length ? 'mind a ' : ''}${i.length} dia` : (w.prezi ? 'A prezentáció már nem létezik' : 'Prezentáció kiválasztása')} <span class="nyil">${preziNyit ? '▴' : '▾'}</span></button>`; };
        const preziPanel = () => { if(!preziNyit) return ''; const w = W[akt], p = wPrezi(w), i = wIdx(w);
            const bed = PREZIK.filter(x => /^tpl-bed-/.test(x.id)), tobbi = PREZIK.filter(x => !/^tpl-bed-/.test(x.id));
            const opc = l => l.map(x => `<option value="${escM(x.id)}"${x.id === w.prezi ? ' selected' : ''}>${escM(x.n)} (${x.diak.length} dia)</option>`).join('');
            return `<div class="bsb-pz">
                <div class="bsb-pz-fej"><select class="pg-inp" data-bsbprezisel aria-label="Prezentáció"><option value="">— nincs prezentáció —</option>
                    ${bed.length ? `<optgroup label="Bedolgozás 2026">${opc(bed)}</optgroup>` : ''}${tobbi.length ? `<optgroup label="Többi prezentáció">${opc(tobbi)}</optgroup>` : ''}</select>
                    ${p ? `<span class="bsb-pz-db">${i.length}/${p.diak.length} dia</span><button type="button" class="bsb-szg" data-bsbdiamind="1">Mind</button><button type="button" class="bsb-szg" data-bsbdiamind="0">Egyik sem</button>` : ''}</div>
                ${p ? `<div class="bsb-pz-l">${p.diak.map((d, j) => `<label class="bsb-dia${i.includes(j + 1) ? ' on' : ''}"><input type="checkbox" data-bsbdia="${j + 1}"${i.includes(j + 1) ? ' checked' : ''}><span class="sz">${j + 1}.</span><span class="c">${escM(bedDiaCim(d) || 'dia')}</span></label>`).join('')}</div>`
                    : '<div class="bsb-ures">Válassz prezentációt a Prezentációk oldalról – a lépésnél a vezető ezt vetíti.</div>'}</div>`; };
        const sorok = s => String(s || '').split('\n').map(x => ({ al: /^\s*[-–•]\s*/.test(x), t: x.replace(/^\s*[-–•]\s*/, '').trim() })).filter(x => x.t);
        const lepesLapok = i => [...new Set(sorok(W[i].p).flatMap(x => nyAll[i][x.t] || []))];
        const torol = (k, attr) => `<button type="button" class="x" ${attr} data-bnyk="${escM(k)}" title="Levétel" aria-label="Levétel">×</button>`;
        const plusz = (attr, cim) => `<button type="button" class="bsb-plusz" ${attr} title="${cim}" aria-label="${cim}">+</button>`;
        const tlHtml = () => W.map((w, i) => { const lk = lepesLapok(i);
            return `<button type="button" class="bsb-s${i === akt ? ' on' : ''}" data-bsblep="${i}"><span class="n">${i + 1}</span><span class="tx"><b>${escM(w.n || 'Névtelen lépés')}</b><small>${w.nap}. nap${lk.length ? ` · ${lk.length} oldal` : ''}</small></span>
                <span class="db">${lk.slice(0, 5).map(k => `<i class="p-${(BED_LAP_IK[k] || [])[1] || 's'}"></i>`).join('')}</span></button>`; }).join('');
        const alapHtml = () => `${nyAlap.map(k => bedLapChip(k, torol(k, 'data-bnyalap'))).join('')}${plusz('data-bnyplus="alap"', 'Oldal hozzáadása')}`;
        const sorokHtml = () => { const s = sorok(W[akt].p);
            return s.length ? s.map(x => { const a = nyAll[akt][x.t] || [], at = `data-bnyt="${escM(x.t)}"`;
                return `<div class="bsb-sor${x.al ? ' al' : ''}"><span class="t">${escM(x.t)}</span><span class="ch">${a.map(k => bedLapChip(k, torol(k, at))).join('')}${plusz(`data-bnyplus="pont" ${at}`, 'Megnyitott oldal hozzáadása')}</span></div>`; }).join('')
                : '<div class="bsb-ures">Még nincs napirendi pont – a „Szöveg szerkesztése” gombbal írhatod be.</div>'; };
        const osszHtml = () => { const lk = lepesLapok(akt); return lk.length ? lk.map(k => bedLapChip(k)).join('') : '<span class="bsb-semmi">Ebben a lépésben nem nyílik meg új oldal.</span>'; };
        const beHtml = () => { const w = W[akt];
            return `<div class="bsb-fej"><span class="bsb-num">${akt + 1}</span><input class="bsb-nev" data-bsn value="${escM(w.n)}" maxlength="40" aria-label="A lépés neve">
                    <label class="bsb-mp" title="A Starter PG-től számított javasolt nap">📅 <input type="number" min="0" max="120" data-bsnap value="${w.nap}"> . nap</label>
                    ${preziGomb()}</div>
                <label class="bsb-tema"><span>Fő téma <small>– ezt látja a munkatárs a következő alkalomról (a napirendet nem)</small></span><input data-bstema value="${escM(w.tema)}" maxlength="80" placeholder="pl. Karrierbeszélgetés"></label>
                ${preziPanel()}
                <div class="bsb-cols">
                    <div class="bsb-box"><div class="bsb-h"><h4>Napirend → mit nyit meg</h4><button type="button" class="bsb-szg${szoveg ? ' on' : ''}" data-bsbszoveg>${szoveg ? '✓ Kész' : '✎ Szöveg szerkesztése'}</button></div>
                        ${szoveg ? `<textarea class="pg-ta bsb-ta" rows="${Math.min(14, sorok(w.p).length + 2)}" data-bsp placeholder="Soronként egy pont; a „- ” kezdetű sor alpont">${escM(w.p)}</textarea>` : ''}
                        <div data-bsbsorok>${sorokHtml()}</div></div>
                    <div class="bsb-box"><h4>Házi feladat</h4><textarea class="pg-ta bsb-ta" rows="3" data-bsh placeholder="Soronként egy házi feladat (pl. Írj 5 nevet a 2 órás füzetbe)">${escM(w.h)}</textarea>
                        <h4 class="bsb-h2">Ebben a lépésben megnyílik</h4><div class="bsb-ossz" data-bsbossz>${osszHtml()}</div></div>
                </div>`; };
        const torzs = () => `<div class="bsb">
                <aside class="bsb-tl"><div data-bsbtl>${tlHtml()}</div>
                    <div class="bsb-alap"><b>🔓 Mindig látható</b><div class="bsb-chips" data-bsbalap>${alapHtml()}</div><small>A bedolgozás alatt végig elérhető. A többi oldalt a napirendi pontok kipipálása nyitja meg – az Admin → Hozzáférésben megadottakon felül.</small></div></aside>
                <section class="bsb-be" data-bsbbe>${beHtml()}</section></div>`;
        const gombok = `<button class="btn" data-bsalap style="margin-right:auto">Alapértelmezett visszaállítása</button>${host ? '' : '<button class="btn" data-bsx>Mégse</button>'}<button class="btn primary" data-bsment>Mentés</button>`;
        if(host){ ov.innerHTML = `<div data-bsbtorzs>${torzs()}</div><div class="bed-sab-lab">${gombok}<span class="bed-sab-uzi" role="status"></span></div>`; host.innerHTML = ''; host.appendChild(ov); }
        else {
            ov.innerHTML = `<div class="modal bed-sab-m bsb-m"><div class="modal-head"><h3>Bedolgozási program</h3><button class="modal-x" data-bsx aria-label="Bezárás">&times;</button></div>
                <div class="modal-body" data-bsbtorzs>${torzs()}</div><div class="modal-foot">${gombok}</div></div>`;
            document.body.appendChild(ov);
        }
        const $ = s => ov.querySelector(s);
        const uzi = t => { const u = $('.bed-sab-uzi'); if(u) u.textContent = t; };
        const frissit = (mit) => {
            if(mit !== 'sorok-nelkul'){ const s = $('[data-bsbsorok]'); if(s) s.innerHTML = sorokHtml(); }
            const tl = $('[data-bsbtl]'); if(tl) tl.innerHTML = tlHtml();
            const o = $('[data-bsbossz]'); if(o) o.innerHTML = osszHtml();
            const a = $('[data-bsbalap]'); if(a) a.innerHTML = alapHtml();
            uzi('');
        };
        const beUjra = () => { const b = $('[data-bsbbe]'); if(b) b.innerHTML = beHtml(); frissit('sorok-nelkul'); };
        // Oldalválasztó: kis lebegő menü a + gomb mellett, csoportosítva, pipával
        const popZar = () => { if(pop){ pop.el.remove(); pop = null; } };
        const popLista = () => pop.hol === 'alap' ? nyAlap : (nyAll[akt][pop.t] = nyAll[akt][pop.t] || []);
        const popRajz = () => { const a = popLista(), l = bedLapok();
            pop.el.innerHTML = [['ovb', 'Sikerfüzet'], ['mind', 'Közös']].map(([t, cim]) => { const x = l.filter(y => y[2] === t); return x.length ? `<div class="s">${cim}</div>${x.map(([k]) => `<button type="button" class="o${a.includes(k) ? ' on' : ''}" data-bnypop="${escM(k)}">${bedLapChip(k)}<span class="k">${a.includes(k) ? '✓' : ''}</span></button>`).join('')}` : ''; }).join(''); };
        const popNyit = (gomb, hol, t) => { popZar();
            const el = document.createElement('div'); el.className = 'bsb-pop'; document.body.appendChild(el); pop = { el, hol, t }; popRajz();
            const r = gomb.getBoundingClientRect(), w = 250, h = Math.min(el.offsetHeight, innerHeight - 24);
            el.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.right - w)) + 'px';
            el.style.top = (r.bottom + 6 + h > innerHeight - 12 ? Math.max(12, r.top - 6 - h) : r.bottom + 6) + 'px';
            el.addEventListener('click', e => { const o = e.target.closest('[data-bnypop]'); if(!o) return; e.stopPropagation();
                const a = popLista(), k = o.dataset.bnypop, j = a.indexOf(k); if(j >= 0) a.splice(j, 1); else a.push(k); popRajz(); frissit(); });
        };
        const kulso = e => { if(!ov.isConnected){ document.removeEventListener('mousedown', kulso, true); popZar(); return; } if(pop && !pop.el.contains(e.target) && !e.target.closest('[data-bnyplus]')) popZar(); };
        document.addEventListener('mousedown', kulso, true);
        const gorget = e => { if(!ov.isConnected){ document.removeEventListener('scroll', gorget, true); return; } if(pop && !pop.el.contains(e.target)) popZar(); };
        document.addEventListener('scroll', gorget, true);
        ov.addEventListener('keydown', e => { if(e.key === 'Escape' && pop){ e.stopPropagation(); popZar(); } });
        const kesz = () => { if(host) uzi('✓ Elmentve'); else { popZar(); ov.remove(); renderPG(); } };
        ov.addEventListener('input', e => { const w = W[akt], t = e.target;
            if(t.matches('[data-bsp]')){ w.p = t.value; frissit(); }
            else if(t.matches('[data-bsh]')) w.h = t.value;
            else if(t.matches('[data-bstema]')) w.tema = t.value;
            else if(t.matches('[data-bsn]')){ w.n = t.value; frissit('sorok-nelkul'); }
            else if(t.matches('[data-bsnap]')){ w.nap = Math.max(0, +t.value || 0); frissit('sorok-nelkul'); }
        });
        ov.addEventListener('change', e => { const w = W[akt], t = e.target;
            if(t.matches('[data-bsbprezisel]')){ w.prezi = t.value; w.diak = ''; beUjra(); return; }
            if(t.matches('[data-bsbdia]')){ const p = wPrezi(w); if(!p) return;
                const i = new Set(wIdx(w)), j = +t.dataset.bsbdia; if(t.checked) i.add(j); else i.delete(j);
                const l = [...i].sort((a, b) => a - b);
                if(!l.length){ w.prezi = ''; w.diak = ''; } else w.diak = l.length === p.diak.length ? '' : bedSzamSzoveg(l);
                beUjra(); }
        });
        ov.addEventListener('click', async e => {
            if(!host && (e.target === ov || e.target.closest('[data-bsx]'))){ popZar(); return ov.remove(); }
            const lep = e.target.closest('[data-bsblep]'); if(lep){ popZar(); akt = bedSablonModal.akt = +lep.dataset.bsblep; szoveg = false; beUjra(); return; }
            if(e.target.closest('[data-bsbprezi]')){ preziNyit = !preziNyit; beUjra(); return; }
            const dm = e.target.closest('[data-bsbdiamind]'); if(dm){ const w = W[akt]; if(dm.dataset.bsbdiamind === '1') w.diak = ''; else { w.prezi = ''; w.diak = ''; } beUjra(); return; }
            if(e.target.closest('[data-bsbszoveg]')){ szoveg = !szoveg; beUjra(); if(szoveg){ const t = $('[data-bsp]'); if(t){ t.focus(); t.setSelectionRange(t.value.length, t.value.length); } } return; }
            const pl = e.target.closest('[data-bnyplus]'); if(pl){ if(pop && pop.gomb === pl){ popZar(); return; } popNyit(pl, pl.dataset.bnyplus, pl.dataset.bnyt); pop.gomb = pl; return; }
            const tb = e.target.closest('[data-bnyk]'); if(tb){ const k = tb.dataset.bnyk;
                const a = tb.hasAttribute('data-bnyalap') ? nyAlap : (nyAll[akt][tb.dataset.bnyt] || []); const j = a.indexOf(k); if(j >= 0) a.splice(j, 1);
                frissit(); if(pop) popRajz(); return; }
            if(e.target.closest('[data-bsalap]')){ if(!confirm('Visszaállítod az alapértelmezett programot? A saját módosításaid elvesznek.')) return;
                try { await saveBedSablon(bedAlapSablon()); bedSablon = bedAlapSablon(); popZar(); if(host) bedSablonModal(host); else kesz(); } catch(err){ alert('Nem sikerült menteni: ' + (err.message || err)); } return; }
            if(!e.target.closest('[data-bsment]')) return;
            const uj = { nyitAlap: [...nyAlap], lepesek: L.map((l, i) => { const w = W[i];
                const pontok = bedSorokParse(w.p, l.pontok || [], l.id, true);
                pontok.flatMap(p => [p, ...(p.al || [])]).forEach(p => { const a = nyAll[i][p.t] || []; if(a.length) p.nyit = [...a]; else delete p.nyit; });
                return { ...l, n: String(w.n || '').trim() || l.n, nap: Math.max(0, +w.nap || 0), tema: String(w.tema || '').trim(), prezi: w.prezi || '', diak: w.prezi ? String(w.diak || '').trim() : '',
                         pontok, hazi: bedSorokParse(w.h, l.hazi || [], l.id + '-h', false) }; }) };
            try { await saveBedSablon(uj); bedSablon = uj; kesz(); } catch(err){ alert('Nem sikerült menteni: ' + (err.message || err)); }
        });
    }
    // Az oldalak ikonja és színe a bedolgozás szerkesztőjében (s: szürke, z: zöld, k: kék, l: lila, n: narancs, r: piros)
    const BED_LAP_IK = { home: ['⌂', 'k'], feladatok: ['✓', 's'], pg: ['🎓', 's'], tudastar: ['📚', 's'], prezik: ['▶', 's'], sablonok: ['❐', 's'], jegyzetek: ['✎', 's'],
        ketoras: ['⏱', 'z'], ugyfelek: ['✆', 'z'], telefonparty: ['☎', 'n'], idd: ['✎', 'n'], gst: ['✎', 'n'],
        havi: ['▦', 'k'], eves: ['▤', 'k'], kovetkezo: ['★', 'k'], tervezet: ['✐', 'k'],
        struktura: ['◆', 'l'], csapatterv: ['▥', 'l'], csendes: ['◎', 'l'], statisztika: ['▲', 'r'], kiertekelo: ['☏', 'r'] };
    const bedLapChip = (k, x) => { const [ik, c] = BED_LAP_IK[k] || ['•', 's']; return `<span class="bed-pg p-${c}"><span class="ic">${ik}</span>${escM(bedLapNev(k))}${x || ''}</span>`; };
    function wireBed(m){
        const on = (sel, ev, fn) => m.querySelectorAll(sel).forEach(el => el.addEventListener(ev, fn));
        on('[data-bedopen]', 'click', e => { bedOpen = e.currentTarget.dataset.bedopen; bedNezett = null; renderPG(); window.scrollTo(0, 0); });
        on('#bedVissza', 'click', () => { bedOpen = null; renderPG(); });
        on('#bedUjBtn', 'click', bedInditas);
        on('#bedSablonBtn', 'click', () => { if(window.sfBeallNyit) window.sfBeallNyit('bed'); document.getElementById('adminInfoBtn')?.click(); });
        const d = bedOpen && bedDocs[bedOpen]; if(!d) return;
        const L = bedLepesek(), l = () => L.find(x => x.id === bedNezett) || L[Math.min(bedIdx(d), L.length - 1)];
        on('[data-bedlep]', 'click', e => { bedNezett = e.currentTarget.dataset.bedlep; renderPG(); });
        on('[data-bedprezi]', 'click', () => bedPrezi(l()));
        on('[data-bedpipa]', 'change', async e => { const id = e.target.dataset.bedpipa; d.pipa = d.pipa || {};
            const elotte = bedNyitottLapok(d) || new Set(), be = e.target.checked;
            if(be) d.pipa[id] = pgToday(); else delete d.pipa[id];
            const ok = await bedMent(d); renderPG();
            const utana = bedNyitottLapok(d) || new Set();
            const valt = be ? [...utana].filter(k => !elotte.has(k)) : [...elotte].filter(k => !utana.has(k));
            if(ok && valt.length) bedToast(`${be ? '✓' : '🔒'} ${escM((d.mtName || 'A munkatárs').trim().split(/\s+/).slice(-1)[0])} menüjében ${be ? 'megnyílt' : 'újra zárva'}: ${escM(valt.map(bedLapNev).join(', '))}`, be); });
        on('[data-beddat]', 'change', async e => { d.datum = d.datum || {}; d.datum[e.target.dataset.beddat] = e.target.value; await bedMent(d); renderPG(); });
        on('[data-bedjegyz]', 'change', async e => { const vz = bedVez[d.mtUid] = bedVez[d.mtUid] || { jegyzet: {} }; vz.jegyzet = vz.jegyzet || {};
            const v = e.target.value.trim(), k = e.target.dataset.bedjegyz;
            if(v) vz.jegyzet[k] = v; else delete vz.jegyzet[k];
            try { await saveBedVezetoi(d.mtUid, vz); } catch(err){ alert('A jegyzet nem menthető: ' + (err.message || err)); } });
        on('[data-bedki]', 'click', e => { const h = (l().hazi || []).find(x => x.id === e.currentTarget.dataset.bedki); if(h){ e.currentTarget.disabled = true; bedHaziKiad(d, l(), h); } });
        const haziUj = () => { const i = document.getElementById('bedHaziUj'), t = i && i.value.trim(); if(t) bedHaziKiad(d, l(), { id: bedUjId(), t }); };
        on('#bedHaziUjBtn', 'click', haziUj);
        on('#bedHaziUj', 'keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); haziUj(); } });
        on('[data-bedtovabb]', 'click', async e => {
            const l0 = l(), i = L.indexOf(l0), kov = L[i + 1];
            if(e.currentTarget.dataset.bedtovabb === '1' && !confirm('A házi feladat még nincs kész. Biztosan továbblépsz?')) return;
            d.lezarva = d.lezarva || {}; d.lezarva[l0.id] = pgToday();
            if(kov) d.lepes = kov.id; else { d.lepes = 'kesz'; d.lezarvaNap = pgToday(); }
            bedNezett = null; await bedMent(d); renderPG();
        });
        on('#bedTorol', 'click', async () => {
            if(!confirm(`Törlöd ${d.mtName || ''} bedolgozását? A pipák és a jegyzetek elvesznek (a kiadott akciótervek megmaradnak).`)) return;
            try { await deleteBedolgozas(d.mtUid); } catch(err){ alert('Nem sikerült törölni: ' + (err.message || err)); return; }
            delete bedDocs[d.mtUid]; bedOpen = null; renderPG();
        });
    }
    // A Control „Bedolgozás” füle: a vezető (és fölötte a lánc) egy táblában látja, ki hol tart.
    window.sfBedAttekintes = async function(host, fej){
        host.innerHTML = fej + sfVaz();
        try { await bedLoad(); } catch(e){}
        try { if(!pgAkciok.length) pgAkciok = (await getAkciok(pgOwnUid())) || []; } catch(e){}
        if(!host.isConnected) return;
        const L = bedLepesek(), emps = pgEmployees().filter(e => bedDocs[e.uid]);
        if(!emps.length){ host.innerHTML = fej + `<div class="card tt-ures">Nincs folyamatban bedolgozás. A Bedolgozás oldal Bedolgozás fülén indíthatsz egyet.</div>`; return; }
        host.innerHTML = fej + `<div class="card bed-tabla-k"><table class="bed-tabla"><thead><tr><th>Munkatárs</th><th>Vezető</th>${L.map(l => `<th>${escM(l.n)}</th>`).join('')}<th>Házi</th><th></th></tr></thead><tbody>
            ${emps.map(e => { const d = bedDocs[e.uid], ai = bedIdx(d), ny = L[ai] ? bedHaziNyitott(d, L[ai]) : 0;
                return `<tr data-bedcontrol="${escM(e.uid)}"><th>${escM(d.mtName || e.name || e.email)}</th><td>${escM(d.leaderName || '')}</td>
                ${L.map((l, i) => i < ai ? `<td class="kesz">✓<small>${escM(pgDateLabel((d.lezarva || {})[l.id] || ''))}</small></td>`
                    : i === ai ? `<td class="akt">${bedPontDb(d, l)}/${bedPontIdk(l).length}<small>${escM(pgDateLabel(bedDatum(d, l)))}</small></td>` : `<td class="jovo"><small>${escM(pgDateLabel(bedDatum(d, l)))}</small></td>`).join('')}
                <td>${d.lepes === 'kesz' ? '–' : ny ? `<span class="bed-nyit">${ny} nyitott</span>` : '✓'}</td>
                <td>${bedElakadt(d) ? '<span class="pg-chip bed-elakadt">elakadt</span>' : d.lepes === 'kesz' ? '<span class="pg-chip alt">lezárva</span>' : ''}</td></tr>`; }).join('')}
            </tbody></table></div><p class="ctrl-megj">Sorra kattintva a Bedolgozás oldalon nyílik meg. „Elakadt”: 7 napja nem változott semmi.</p>`;
        host.querySelectorAll('[data-bedcontrol]').forEach(tr => tr.addEventListener('click', () => {
            bedOpen = tr.dataset.bedcontrol; bedNezett = null; pgTab = 'bed';
            const a = document.querySelector('.nav a[data-page="pg"]'); if(a) a.click();
        }));
    };

    // A Bedolgozás és a Csendes PG oldal ugyanazt a PG modult használja; egyszerre csak
    // az egyikben él a #pgMount (a másik oldal tartalmát kiürítjük).
    window.sfShowPG = async function(){
        const body = document.getElementById("pgBody"); if(!body) return;
        const cs = document.getElementById("csendesBody"); if(cs) cs.innerHTML = '';
        pgTab = 'bed';   // az Akciótervek fül megszűnt – a házi feladatok a Feladatok között jelennek meg
        body.innerHTML = pgShell();
        document.querySelectorAll('.pg-tabs [data-pgtab]').forEach(b =>
            b.addEventListener('click', () => pgSetTab(b.dataset.pgtab)));
        if(!isConfigured){
            document.getElementById('pgMount').innerHTML = `<div class="card"><div class="card-body pg-empty">A Google bejelentkezés még nincs beállítva, ezért a PG-k nem menthetők.</div></div>`;
            return;
        }
        await pgLoadAll();
        // A Google Tasks csak az akciótervek kitételéhez kell – ha nincs rá jog,
        // a PG oldal attól még működik, a "→ Tasks" gomb kéri majd be.
        try { await loadPGTasks(false); } catch(e){ /* nincs (még) Tasks jog */ }
        try { await bedLoad(); } catch(e){ console.warn('A bedolgozások betöltése nem sikerült:', e); }
        renderPG();
    };
    window.sfShowCsendes = async function(){
        const body = document.getElementById("csendesBody"); if(!body) return;
        const pg = document.getElementById("pgBody"); if(pg) pg.innerHTML = '';
        pgTab = 'csendes'; pgOpenId = null; bedOpen = null;
        body.innerHTML = `<div id="pgMount">${sfVaz()}</div>`;
        if(!isConfigured){ document.getElementById('pgMount').innerHTML = `<div class="card"><div class="card-body pg-empty">A Google bejelentkezés még nincs beállítva, ezért a Csendes PG nem menthető.</div></div>`; return; }
        await pgLoadAll();
        try { await loadPGTasks(false); } catch(e){ /* nincs (még) Tasks jog */ }
        await pgLoadLive();
        if(pgTab === 'csendes') renderPG();
    };

    // ===================== CÉLOK =====================
    // Ez az oldal szándékosan NEM egy ötödik hely, ahová célokat gépelsz. A
    // tölcsér teteje: vízió → cél → heti akcióterv (PG Modul) → Google Task.
    // Amit az app már mér (éves terv, pénzügyek, struktúra, karrier-létra,
    // füzetek), azt a cél magától tölti – csak a célszámot és a határidőt adod meg.
    // Életterületek – a Notion Goal Planner "Terület" mezője és a korábbi
    // negyedéves életterület-önértékelés összevonva. A Szakmai (OVB) terület
    // céljai a celok/{uid} dokumentumban vannak, ahová a vezető a ránézéssel
    // belát; minden más cél a privát tárolóban (privat/{uid}_celok), amit csak
    // a gazdája lát. Egy cél több területhez is tartozhat – ha a Szakmai köztük
    // van, a vezető is látja.
    // A területek a közös PRV_TER-ből jönnek (a Szokások kategóriái is ezek).
    const CL_TER = PRV_TER.map(t => ({ k: t.k, n: t.nt, ...(t.nt !== t.n ? { rov: t.n } : {}), szin: t.c, tx: t.tx, hat: t.hat, ikon: t.ik }));
    const clTer = k => CL_TER.find(t => t.k === k) || CL_TER.find(t => t.k === 'sz');
    const CL_TIP = { cel:'Cél', bakancs:'Bakancslista', challenge:'Challenge', szokas:'Szokás', havi:'Havi cél' };
    const CL_STAT = { nincs:['Nincs elkezdve','#eef1f5','#475569'], fut:['Folyamatban','#dbeafe','#1d4ed8'], kesz:['Sikerült','#dcf5e6','#166534'], arch:['Archív','#f3f4f6','#6b7280'] };
    const CL_NEH = ['', 'Könnyű', 'Közepes', 'Nehéz', 'Kurva nehéz'];
    // Pénztárca-kártyák lapozása a nyilakkal (telefonon), körbe érve.
    document.addEventListener('click', e => {
        const b = e.target.closest('[data-sornyil]'); if(!b) return;
        const sor = b.parentElement.querySelector('.pz-t-kartyak'); if(!sor || !sor.children.length) return;
        const w = sor.children[0].offsetWidth + 12, n = sor.children.length;
        const i = Math.round(sor.scrollLeft / w), j = (i + Number(b.dataset.sornyil) + n) % n;
        sor.scrollTo({ left: j * w, behavior: 'smooth' });
    });
    // Vízió lapozása a nyilakkal (telefonon): körbe is ér, az utolsó után az első jön.
    document.addEventListener('click', e => {
        const b = e.target.closest('[data-clvisnyil]'); if(!b) return;
        const sor = b.parentElement.querySelector('.cl-vision'); if(!sor) return;
        const w = sor.clientWidth + 10, n = sor.children.length;
        const i = Math.round(sor.scrollLeft / w), j = (i + Number(b.dataset.clvisnyil) + n) % n;
        sor.scrollTo({ left: j * w, behavior: 'smooth' });
    });
    // A léptető nyilak csak akkor látszanak (a sáv két oldalán), ha a víziók nem férnek ki egymás mellé.
    const clVisTul = () => document.querySelectorAll('.cl-vis-keret').forEach(k => {
        const sor = k.querySelector('.cl-vision'); k.classList.toggle('tul', !!sor && sor.scrollWidth > sor.clientWidth + 2); });
    window.addEventListener('resize', clVisTul);
    (function figyel(){ const b = document.getElementById('celokBody'); if(!b) return setTimeout(figyel, 800);
        new MutationObserver(() => requestAnimationFrame(clVisTul)).observe(b, { childList: true, subtree: true }); clVisTul(); })();
    const CL_VISION =[['y1','1 év múlva'], ['y3','3 év múlva'], ['y5','5 év múlva']];

    const clIc = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
    const CL_ICONS = {
        csapat:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/>',
        sajat:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
        mt:'<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3 3-5 6-5"/><path d="M18 8v6M15 11h6"/>',
        str:'<path d="M12 3v5M6 21v-4M18 21v-4M6 17h12v-4H6z"/><rect x="9" y="3" width="6" height="5" rx="1"/>',
        karrier:'<path d="M12 20V10M12 10 6 14M12 10l6 4"/><path d="M4 20h16"/>',
        penz:'<circle cx="12" cy="12" r="9"/><path d="M14.5 9.5a2.5 2.5 0 0 0-5 .5c0 2.5 5 1.5 5 4a2.5 2.5 0 0 1-5 .5M12 7v10"/>',
        cel:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
        ugyfel:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>',
    };

    // A cél "tény" oldala. Minden forrás egy már meglévő modulból számol, hogy a
    // cél ne tudjon elcsúszni attól, amit az app amúgy is tud.
    const CL_SRC = {
        manual:        { label:'Kézzel vezetett',                 unit:'',     icon:'cel',     calc:(l,g)=> clNum(g.manual) },
        eves_csapat:   { label:'Éves terv – Csapat összesen',      unit:'ES',   icon:'csapat',  calc:l=> clEves(l,'csapat') },
        eves_dircsapat:{ label:'Éves terv – dir. Csapat',          unit:'ES',   icon:'csapat',  calc:l=> clEves(l,'dircsapat') },
        eves_sajat:    { label:'Éves terv – Saját',                unit:'ES',   icon:'sajat',   calc:l=> clEves(l,'sajat') },
        eves_mt:       { label:'Éves terv – dir. MT',              unit:'ES',   icon:'mt',      calc:l=> clEves(l,'mt') },
        penz_vagyon:   { label:'Pénzügyek – felépített vagyon',    unit:'Ft',   icon:'penz',    calc:l=> clVagyon(l) },
        penz_ev:       { label:'Pénzügyek – idén félretéve',       unit:'Ft',   icon:'penz',    calc:l=> clFelretett(l) },
        str_pont:      { label:'Struktúra – struktúra pont',       unit:'pont', icon:'str',     calc:l=> clStrPont(l) },
        str_fo:        { label:'Struktúra – első szint',           unit:'fő',   icon:'str',     calc:l=> clStrFo(l) },
        ugyfel:        { label:'10 perces füzet – ügyfelek',       unit:'db',   icon:'ugyfel',  calc:l=> l.ugyfel },
        ajanlas:       { label:'10 perces füzet – kapott ajánlás', unit:'db',   icon:'ugyfel',  calc:l=> l.ajanlas },
        mtjelolt:      { label:'2 órás füzet – MT-jelöltek',       unit:'fő',   icon:'mt',      calc:l=> l.mtjelolt },
        karrier:       { label:'Karrier-létra',                    unit:'',     icon:'karrier', milestone:true },
    };

    // ---- állapot ----
    let clData = { vizio:{}, goals:[], life:{}, celfal:[] };   // celok/{uid}: Szakmai célok, vízió, célfal – a vezető is látja
    let clPriv = { goals:[], elet:{} };                         // privat/{uid}_celok: minden más cél és az önértékelés – csak a gazdája
    let clPrivOk = false, clPrivHiba = '';
    let clLive = null;
    let clNezet = 'gal', clTerAkt = '', clTerSzuro = '', clStatSzuro = 'mind';
    let clMobStat = 'mind';   // telefonos Galéria: a lista állapotszűrője (a folyamatban lévők mindig fent, a fókuszsorban)
    let clImportUtana = false;
    // A Galéria összecsukott szakaszai (státusz szerint) – ebben a böngészőben megjegyezve.
    const clCsukva = new Set((() => { try { return store.load('sf_cl_csukva', []); } catch(e){ return []; } })());   // az Admin → Import fülről indított cél-import: a lap betöltése után nyílik
    let clAkciok = [];
    let clLoadedUid = null;

    function clUid(){ return window.sfViewedUid || (window.sfCurrentUser && window.sfCurrentUser.uid) || 'local'; }
    function clNum(v){
        const t = String(v == null ? '' : v).replace(/\s/g,'').replace(/,/g,'.').replace(/[^\d.\-]/g,'');
        if(t === '') return 0;
        const n = parseFloat(t);
        return isNaN(n) ? 0 : n;
    }
    const clFmt = n => new Intl.NumberFormat('hu-HU').format(Math.round(n));
    const clDec = n => n.toFixed(1).replace('.', ',');
    function clDateLabel(d){
        if(!d) return '—';
        const p = String(d).split('-');
        if(p.length < 3) return d;
        // A hónap neve a dátumban kisbetűs (a PG_MONTHS_HU címsorokhoz nagybetűs).
        const mon = (PG_MONTHS_HU[+p[1]-1] || p[1]).toLowerCase();
        return `${p[0]}. ${mon} ${+p[2]}.`;
    }
    const clToday = () => new Date(new Date().toISOString().substring(0,10) + 'T00:00:00');

    // ---- élő források ----
    function clEves(l, group){
        const arr = (l.eves && l.eves.months) || [];
        return arr.reduce((s,m) => s + clNum(((m||{})[group]||{}).e), 0);
    }
    // A felépített vagyon: a legkorábbi év nyitó vagyona + minden félretett hónap.
    function clVagyon(l){
        const p = l.penz; if(!p || !p.months) return 0;
        const years = Object.keys(p.months).sort();
        if(!years.length) return 0;
        const start = (p.kezdo && p.kezdo[years[0]] != null) ? clNum(p.kezdo[years[0]]) : 0;
        return years.reduce((s,y) => s + (p.months[y]||[]).reduce((a,m) => a + clNum((m||{}).fel), 0), start);
    }
    function clFelretett(l){
        const p = l.penz; if(!p || !p.months) return 0;
        const y = String(new Date().getFullYear());
        return (p.months[y] || []).reduce((s,m) => s + clNum((m||{}).fel), 0);
    }
    function clStrPont(l){
        const t = l.tree;
        return (t && t.children) ? t.children.reduce((s,c) => s + (PG_STR_POINTS[c.role]||0), 0) : 0;
    }
    function clStrFo(l){ return (l.tree && l.tree.children) ? l.tree.children.length : 0; }

    async function clLoadLive(){
        const uid = clUid();
        const year = new Date().getFullYear();
        if(!isConfigured){ clLive = { eves:null, penz:null, tree:null, karrier:{}, ugyfel:0, mtjelolt:0, ajanlas:0 }; return; }
        const [eves, penz, tree, karrier] = await Promise.all([
            getEvesTerv(`${uid}_${year}`).catch(()=>null),
            getPenzugyek(uid).catch(()=>null),
            getStructure(uid).catch(()=>null),
            getKarrierLetra(uid).catch(()=>null),
        ]);
        const mine = (window.sfAllClients || []).filter(c => c.ownerUid === uid);
        clLive = {
            eves, penz, tree, karrier: karrier || {},
            ugyfel:   mine.filter(c => !c.mt).length,
            mtjelolt: mine.filter(c =>  c.mt).length,
            ajanlas:  mine.reduce((s,c) => s + clNum(c.ajanlasok), 0),
        };
    }

    // ---- tempó: hol tartasz vs. hol kellene tartanod ----
    // Ez az oldal lényege. Egy sima haladás-sáv 52%-ot mond, ami semmit nem
    // jelent; az időarányos elvárt értékhez képest mért eltérés viszont döntés.
    function clPace(g, now){
        const start = new Date((g.start || '2000-01-01') + 'T00:00:00');
        const due   = new Date((g.due   || '2100-01-01') + 'T00:00:00');
        const from  = clNum(g.from), to = clNum(g.to);
        const span  = due - start;
        const el    = span > 0 ? Math.max(0, Math.min(1, (clToday() - start) / span)) : 1;
        const expected = from + (to - from) * el;
        const range = to - from;
        const donePct = range !== 0 ? Math.max(0, Math.min(100, (now - from) / range * 100)) : 0;
        const gap = now - expected;
        const ratio = range !== 0 ? Math.abs(gap) / Math.abs(range) : 0;
        const months = Math.max(0, (due - clToday()) / (30.44 * 86400000));
        const perMonth = months > 0 ? (to - now) / months : 0;
        const done = range !== 0 && (range > 0 ? now >= to : now <= to);
        const state = done ? 'done' : (gap >= 0 ? 'ok' : (ratio < 0.05 ? 'warn' : 'late'));
        return { elPct: el*100, donePct, expected, gap, months, perMonth, state };
    }
    const CL_BADGE = {
        done: ['cl-ok',  '<path d="m5 13 4 4L19 7"/>', 'Teljesítve'],
        ok:   ['cl-ok',  '<path d="m5 13 4 4L19 7"/>', 'Jó úton'],
        warn: ['cl-warn','<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/>', 'Kis csúszás'],
        late: ['cl-late','<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>', 'Lemaradás'],
    };

    // ---- megjelenítés ----
    function clGoalNow(g){
        const src = CL_SRC[g.src] || CL_SRC.manual;
        return src.calc ? clNum(src.calc(clLive || {}, g)) : 0;
    }
    function clGoalUnit(g){
        const src = CL_SRC[g.src] || CL_SRC.manual;
        return g.src === 'manual' ? (g.unit || '') : src.unit;
    }
    function clAkOf(id){ return clAkciok.filter(a => a.celId === id); }

    function clMeterHtml(g, now, p){
        const u = clGoalUnit(g);
        const us = u ? ' ' + u : '';
        const msg = p.state === 'done'
            ? `A célt elérted – <b>${clFmt(now)}${us}</b>`
            : p.gap >= 0
                ? `<b>${clFmt(p.gap)}${us}</b> a terv előtt · tartsd az ütemet`
                : `<b>${clFmt(-p.gap)}${us}</b> lemaradás · havi <b>${clFmt(p.perMonth)}${us}</b> kell a hátralévő ${clDec(p.months)} hónapban`;
        const [, path, label] = CL_BADGE[p.state];
        return `<div class="cl-nums">
                <span class="cl-now">${clFmt(now)}<span class="u">${escM(u)}</span></span>
                <span class="cl-target">cél ${clFmt(clNum(g.to))}${escM(us)}</span>
            </div>
            <div class="cl-meter">
                <span class="cl-fill" style="width:${p.donePct.toFixed(1)}%"></span>
                <span class="cl-tick" style="left:${p.elPct.toFixed(1)}%" title="Itt kellene tartanod"></span>
            </div>
            <div class="cl-scale">
                <span>${Math.round(p.donePct)}% teljesítve</span>
                <span>● itt kellene tartanod: ${clFmt(p.expected)}${escM(us)} (${Math.round(p.elPct)}%)</span>
            </div>
            <div class="cl-state"><span class="cl-badge">${clIc(path)}${label}</span><span>${msg}</span></div>`;
    }

    // A karrierpozícióhoz nem szám tartozik, hanem szint – ezért a mérő helyett
    // a Karrier-létra szintjei látszanak, a célszintig kiemelve.
    function clMileInfo(g){
        const tiers = pgKarrierTiers();
        const k = (clLive && clLive.karrier) || {};
        const targetIdx = tiers.findIndex(t => t.tier === g.karrierTier);
        const steps = tiers.map((t,i) => {
            const done = !!k['done_' + t.tier];
            const next = !done && i <= targetIdx;
            return `<span class="cl-step${done ? ' done' : next ? ' next' : ''}" title="${escM(t.title)}"></span>`;
        }).join('');
        const labels = tiers.map(t => `<span>${escM(t.title.replace('Területi vezető (BL)','BL').replace('Tevékenység megkezdéséhez szükséges','Start').replace('Reprezentáns ','Rep '))}</span>`).join('');
        const target = targetIdx >= 0 ? tiers[targetIdx] : null;
        const reached = target ? !!k['done_' + target.tier] : false;
        const months = g.due ? Math.max(0, (new Date(g.due + 'T00:00:00') - clToday()) / (30.44*86400000)) : 0;
        const st = reached ? 'done' : (months > 3 ? 'ok' : months > 0 ? 'warn' : 'late');
        const [, path, label] = CL_BADGE[st];
        const lastDone = [...tiers].reverse().find(t => k['done_' + t.tier]);
        const msg = reached
            ? `A <b>${escM(target.title)}</b> szint megvan`
            : `${lastDone ? `<b>${escM(lastDone.title)}</b> megvan · ` : ''}<b>${Math.round(months)} hónap</b> van hátra a ${escM(target ? target.title : 'cél')} szintig`;
        return { state: st, cls: CL_BADGE[st][0], html: `<div class="cl-mile">${steps}</div>
            <div class="cl-mile-lab">${labels}</div>
            <div class="cl-state"><span class="cl-badge">${clIc(path)}${label}</span><span>${msg}</span></div>` };
    }

    // ---- egységes célmodell ----
    // Egy cél: name, ter[] (területek), tip, neh (1–4), ev, stat, start, due,
    // hor (rövid/hosszú táv), kapcs[] (kapcsolódó célok), kep (privát borítókép),
    // leiras, notion (a Notion-oldal azonosítója az újraimporthoz) – és ha mérjük,
    // a korábbi mérőmezők (src, from, to, unit, manual, karrierTier).
    // A régi célok (cat: csapat/személyes/magán) területét a forrásukból találjuk ki.
    function clTerMigr(g){
        if(/^(eves_|str_|ugyfel|ajanlas|mtjelolt|karrier)/.test(g.src || '')) return 'ov';
        if(/^penz_/.test(g.src || '')) return 'pe';
        return g.cat === 'csapat' ? 'ov' : g.cat === 'magan' ? 'cs' : 'sz';
    }
    function clTerek(g){
        const l = (Array.isArray(g.ter) ? g.ter : []).filter(k => CL_TER.some(t => t.k === k));
        return l.length ? l : [clTerMigr(g)];
    }
    const clSzakmai = g => clTerek(g).includes('ov');
    const clMert = g => !!(g.src && CL_SRC[g.src]);
    const clStat = g => CL_STAT[g.stat] ? g.stat : 'fut';
    const clEv = g => /^\d{4}$/.test(g.ev || '') ? g.ev : (g.due ? String(g.due).slice(0, 4) : '');
    const clOsszes = () => [...(clData.goals || []), ...(clPriv.goals || [])];
    const clById = id => clOsszes().find(g => g.id === id) || null;
    const clSajat = () => clUid() === ((window.sfCurrentUser && window.sfCurrentUser.uid) || '');
    const clUjId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const clMost = () => new Date().toISOString();
    function clNormal(g){
        if(!Array.isArray(g.ter) || !g.ter.length) g.ter = [clTerMigr(g)];
        if(!CL_TIP[g.tip]) g.tip = 'cel';
        if(!CL_STAT[g.stat]) g.stat = 'fut';
        if(!Array.isArray(g.kapcs)) g.kapcs = [];
        return g;
    }
    const clRend = l => l.slice().sort((a, b) => String(a.due || '9999').localeCompare(String(b.due || '9999')) || String(a.name || '').localeCompare(String(b.name || ''), 'hu'));
    const clNehHtml = n => n ? `<span class="cl-neh" title="${escM(CL_NEH[n])}" aria-label="Nehézség: ${escM(CL_NEH[n])}">${'●'.repeat(n)}${'○'.repeat(4 - n)}</span>` : '';
    const clTerChip = k => { const t = clTer(k); return `<span class="cl-tchip" style="background:${t.hat};color:${t.tx}">${escM(t.rov || t.n)}</span>`; };
    const clStatPill = g => { const [n, b, c] = CL_STAT[clStat(g)]; return `<span class="cl-stat" style="background:${b};color:${c}">${n}</span>`; };
    const clMiniSav = (pct, sz, cls) => `<span class="cl-mini ${cls || 'cl-ok'}"><span class="cl-mini-s"><i style="width:${Math.max(0, Math.min(100, pct)).toFixed(0)}%"></i></span><em>${escM(sz)}</em></span>`;
    function clMiniMeter(g){
        if(!clMert(g)) return '';
        if(CL_SRC[g.src].milestone){
            const tiers = pgKarrierTiers(), k = (clLive && clLive.karrier) || {};
            const cel = Math.max(1, tiers.findIndex(t => t.tier === g.karrierTier) + 1);
            const kesz = Math.min(cel, tiers.filter(t => k['done_' + t.tier]).length);
            return clMiniSav(kesz / cel * 100, `Karrier-létra · ${kesz} / ${cel} szint`);
        }
        const now = clGoalNow(g), p = clPace(g, now), u = clGoalUnit(g);
        return clMiniSav(p.donePct, `${clFmt(now)} / ${clFmt(clNum(g.to))}${u ? ' ' + u : ''}`, CL_BADGE[p.state][0]);
    }
    // Borító: a feltöltött kép (privát tárolóban – ránézésben nem látszik), vagy a terület színe és ikonja.
    function clFedo(g, cls){
        const t = clTer(clTerek(g)[0]);
        return `<span class="cl-k-fedo${cls ? ' ' + cls : ''}" style="background:${t.hat};color:${t.szin}">
            ${g.kep && clSajat() ? `<img data-clkep="${escM(g.kep)}" alt="">` : clIc(t.ikon)}
            <em>${escM(CL_TIP[g.tip] || 'Cél')}</em></span>`;
    }
    function clKartya(g){
        return `<button type="button" class="cl-k" data-clnyit="${escM(g.id)}">
            ${clFedo(g)}
            <span class="cl-k-t"><b>${escM(g.name || '(névtelen cél)')}</b>
                <span class="cl-k-ch">${clTerek(g).map(clTerChip).join('')}${clEv(g) ? `<span class="cl-tchip cl-evc">${escM(clEv(g))}</span>` : ''}</span>
                ${clMiniMeter(g)}
                <span class="cl-k-l">${clNehHtml(g.neh)}<span>${g.due ? escM(clDateLabel(g.due)) : ''}</span></span></span>
        </button>`;
    }

    function clCardHtml(g){
        const src = CL_SRC[g.src] || CL_SRC.manual;
        const mile = !!src.milestone;
        const now = mile ? 0 : clGoalNow(g);
        const p = mile ? null : clPace(g, now);
        const mi = mile ? clMileInfo(g) : null;
        const cls = mile ? mi.cls : CL_BADGE[p.state][0];
        const ak = clAkOf(g.id);
        const akDone = ak.filter(a => a.done).length;
        return `<div class="cl-card ${cls}" data-clid="${escM(g.id)}">
            <div class="cl-top">
                <span class="cl-ic">${clIc(CL_ICONS[src.icon] || CL_ICONS.cel)}</span>
                <div class="cl-name">
                    <h4>${escM(g.name || '(névtelen cél)')}</h4>
                    <div class="cl-sub">Határidő: ${escM(clDateLabel(g.due))}</div>
                </div>
                <span class="cl-cats">${clTerek(g).map(clTerChip).join('')}</span>
                <button type="button" class="cl-edit" data-clnyit="${escM(g.id)}" title="Megnyitás, szerkesztés" aria-label="${escM(g.name || 'Cél')} megnyitása">${clIc('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>')}</button>
            </div>
            ${mile ? mi.html : clMeterHtml(g, now, p)}
            <div class="cl-foot">
                <span class="cl-src">${clIc('<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>')}<b>${escM(g.src === 'manual' ? 'Kézzel vezetett' : src.label)}</b></span>
                <span class="cl-foot-right">
                    <span class="cl-ak${ak.length ? '' : ' none'}"><span class="dot"></span>${ak.length ? `${akDone}/${ak.length} kész` : 'nincs akcióterv'}</span>
                    <button class="cl-akadd" data-clak="${escM(g.id)}">+ akcióterv</button>
                </span>
            </div>
        </div>`;
    }

    function clQuarterKey(d){ return `${d.getFullYear()}-Q${Math.floor(d.getMonth()/3)+1}`; }
    function clPrevQuarter(key){
        const [y,q] = key.split('-Q').map(Number);
        return q === 1 ? `${y-1}-Q4` : `${y}-Q${q-1}`;
    }

    // ---- nézetek ----
    const CL_NEZ = [['gal','Galéria'], ['ter','Területek'], ['tabla','Tábla'], ['ido','Idővonal'], ['mer','Mérhetők'], ['fal','Célfal']];
    function clSzurt(){
        return clOsszes().filter(g => (!clTerSzuro || clTerek(g).includes(clTerSzuro))
            && (clStatSzuro === 'mind' || (clStatSzuro === 'aktiv' ? ['nincs', 'fut'].includes(clStat(g)) : clStat(g) === clStatSzuro)));
    }
    const clUres = () => `<div class="card"><div class="card-body cl-empty">${clOsszes().length ? 'Ebben a szűrésben nincs cél.' : 'Még nincs célod. Nyomd meg a „+ Új cél” gombot, vagy hozd be a céljaidat a Notionből.'}</div></div>`;

    // A) Galéria – státusz szerint csoportosítva, mint a Notionben.
    function clGaleriaHtml(){
        const l = clSzurt(); if(!l.length) return clUres();
        return ['fut', 'nincs', 'kesz', 'arch'].map(s => {
            const g = clRend(l.filter(x => clStat(x) === s)); if(!g.length) return '';
            const [n, , c] = CL_STAT[s], csukva = clCsukva.has(s);
            return `<section class="cl-csop${csukva ? ' csukva' : ''}">
                <button type="button" class="cl-csop-f" data-clcsop="${s}" aria-expanded="${!csukva}">
                    <svg class="nyil" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
                    <i style="background:${c}"></i><b>${n}</b><span class="db">${g.length}</span><span class="vonal"></span>
                    <em>${csukva ? 'megjelenítés' : 'összecsukás'}</em></button>
                ${csukva ? '' : `<div class="cl-kgrid">${g.map(clKartya).join('')}</div>`}</section>`;
        }).join('');
    }
    // Telefonos Galéria (B): felül a folyamatban lévő célok nagy, lapozható képes kártyákon,
    // alattuk a többi kompakt listában (kis borítóképpel), egyszerű állapotszűrővel.
    function clGalMobHtml(){
        const alap = clOsszes().filter(g => !clTerSzuro || clTerek(g).includes(clTerSzuro));
        if(!alap.length) return clUres();
        const fut = clRend(alap.filter(g => clStat(g) === 'fut'));
        const lista = clRend(alap.filter(g => clStat(g) !== 'fut' && (clMobStat === 'mind' ? clStat(g) !== 'arch' : clStat(g) === clMobStat)));
        const kep = (g, t) => g.kep && clSajat() ? `<img data-clkep="${escM(g.kep)}" alt="">` : clIc(t.ikon);
        const fk = g => { const t = clTer(clTerek(g)[0]);
            return `<button type="button" class="cl-fk${g.kep && clSajat() ? ' kepes' : ''}" data-clnyit="${escM(g.id)}" style="--h:${t.hat};--c:${t.szin}">
                <span class="cl-fk-k">${kep(g, t)}</span>
                <span class="cl-fk-t"><em>${escM(t.rov || t.n)}${clEv(g) ? ' · ' + escM(clEv(g)) : ''}</em><b>${escM(g.name || '(névtelen cél)')}</b>${clMiniMeter(g)}
                    ${g.due ? `<small>Határidő: ${escM(clDateLabel(g.due))}</small>` : ''}</span></button>`; };
        const sor = g => { const t = clTer(clTerek(g)[0]), st = clStat(g);
            return `<button type="button" class="cl-msor" data-clnyit="${escM(g.id)}">
                <span class="cl-msor-k" style="background:${t.hat};color:${t.szin}">${kep(g, t)}</span>
                <span class="cl-msor-t"><b>${escM(g.name || '(névtelen cél)')}</b><small>${escM(t.rov || t.n)}${clEv(g) ? ' · ' + escM(clEv(g)) : ''}${st === 'kesz' ? ' · <span class="poz">✓ sikerült</span>' : st === 'nincs' ? ' · nincs elkezdve' : ''}</small>${clMiniMeter(g)}</span>
                <span class="cl-msor-ny" aria-hidden="true">›</span></button>`; };
        const terChip = clTerSzuro ? `<button type="button" class="cl-mchip ter" data-clterszuro="">${escM(clTer(clTerSzuro).rov || clTer(clTerSzuro).n)} ✕</button>` : '';
        return `${fut.length ? `<div class="cl-mfej"><b>Fókuszban</b><span>${fut.length} folyamatban</span></div>
            <div class="cl-fk-sor">${fut.map(fk).join('')}</div>` : ''}
            <div class="cl-mchipek">${terChip}${[['mind', 'Összes'], ['nincs', 'Nincs elkezdve'], ['kesz', 'Sikerült'], ['arch', 'Archív']].map(([k, n]) =>
                `<button type="button" class="cl-mchip${clMobStat === k ? ' on' : ''}" data-clmobstat="${k}">${n}</button>`).join('')}</div>
            ${lista.length ? `<div class="card cl-mlista">${lista.map(sor).join('')}</div>` : '<p class="cl-mures">Itt most nincs cél.</p>'}`;
    }
    function clTablaHtml(){
        const l = clRend(clSzurt()); if(!l.length) return clUres();
        return `<div class="card cl-tabla-w"><table class="cl-tabla">
            <thead><tr><th>Cél</th><th>Terület</th><th>Típus</th><th>Nehézség</th><th>Év</th><th>Határidő</th><th>Státusz</th></tr></thead>
            <tbody>${l.map(g => `<tr data-clnyit="${escM(g.id)}" tabindex="0">
                <td><b>${escM(g.name || '(névtelen cél)')}</b></td><td>${clTerek(g).map(clTerChip).join(' ')}</td>
                <td>${escM(CL_TIP[g.tip] || '')}</td><td>${clNehHtml(g.neh) || '—'}</td><td>${escM(clEv(g) || '—')}</td>
                <td>${escM(g.due ? clDateLabel(g.due) : '—')}</td><td>${clStatPill(g)}</td></tr>`).join('')}</tbody></table></div>`;
    }
    function clIdoHtml(){
        const l = clSzurt(); if(!l.length) return clUres();
        const csop = new Map();
        for(const g of l){ const e = clEv(g) || 'Valamikor'; if(!csop.has(e)) csop.set(e, []); csop.get(e).push(g); }
        const kulcs = [...csop.keys()].sort((a, b) => a === 'Valamikor' ? -1 : b === 'Valamikor' ? 1 : b.localeCompare(a));
        // Függőleges idővonal: minden év egy csomópont a vonalon; az évszámra kattintva
        // az év összecsukható (a kulcs "ev:2026", ugyanabban a halmazban, mint a Galéria szakaszai).
        const iden = String(new Date().getFullYear());
        const nyil = '<svg class="nyil" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
        return `<div class="cl-tl">${kulcs.map(e => {
            const l = csop.get(e), k = 'ev:' + e, csukva = clCsukva.has(k);
            const hol = e === 'Valamikor' ? 'valamikor' : e === iden ? 'ma' : e > iden ? 'jovo' : 'mult';
            const osszeg = ['fut', 'nincs', 'kesz', 'arch'].map(s => [s, l.filter(g => clStat(g) === s).length]).filter(([, n]) => n)
                .map(([s, n]) => `${n} ${CL_STAT[s][0].toLowerCase()}`).join(' · ');
            return `<section class="cl-tl-ev ${hol}${csukva ? ' csukva' : ''}">
                <button type="button" class="cl-tl-f" data-clcsop="${escM(k)}" aria-expanded="${!csukva}" title="${csukva ? 'Megjelenítés' : 'Összecsukás'}">
                    <span class="pont" aria-hidden="true"></span>
                    <span class="k"><b>${escM(e)}</b><span>${l.length} cél${hol === 'ma' ? ' · <i>idén</i>' : ''}</span></span>${nyil}
                </button>
                <div class="cl-tl-t">${csukva
                    ? `<button type="button" class="cl-tl-csuk" data-clcsop="${escM(k)}">${escM(osszeg)}<em>megjelenítés ›</em></button>`
                    : `<div class="cl-ido-l">${clRend(l).map(g => `<button type="button" class="cl-ido-s" data-clnyit="${escM(g.id)}">
                        <i style="background:${clTer(clTerek(g)[0]).szin}"></i><b>${escM(g.name || '(névtelen cél)')}</b>
                        <em>${escM(CL_TIP[g.tip] || '')}${g.due ? ' · ' + escM(clDateLabel(g.due)) : ''}</em>${clStatPill(g)}</button>`).join('')}</div>`}</div>
            </section>`;
        }).join('')}</div>`;
    }
    function clMeroHtml(){
        const l = clRend(clSzurt().filter(clMert));
        return l.length ? `<div class="cl-grid">${l.map(clCardHtml).join('')}</div>`
            : `<div class="card"><div class="card-body cl-empty">Ebben a szűrésben nincs mérhető cél. Egy célnál a „Mit mérünk?” mezőben kötheted az Éves tervhez, a Pénzügyekhez, a Struktúrához vagy a Karrier-létrához – onnan magától számolódik.</div></div>`;
    }
    function clFalHtml(){
        return `<p class="cl-megj">Amit magad előtt akarsz látni · ${clWall().length} kép. A célok borítóképei a Galériában látszanak.</p>
        <div class="cl-wall">
            ${clWall().map(k => `<figure class="cl-wall-item">
                ${k.imgId
                    ? `<img data-celimg="${escM(k.imgId)}" data-alt="${escM(k.caption||'Célfal kép')}" alt="">`
                    : `<img src="${escM(k.url||'')}" alt="${escM(k.caption||'Célfal kép')}" loading="lazy">`}
                <figcaption><input data-clwallcap="${escM(k.id)}" value="${escM(k.caption||'')}" placeholder="Mi ez? (pl. Porsche 2028)"></figcaption>
                <button class="cl-wall-del" data-clwalldel="${escM(k.id)}" title="Kép törlése">×</button>
            </figure>`).join('')}
            <label class="cl-wall-add" id="clWallAdd">
                <input type="file" accept="image/*" hidden id="clWallFile">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m4 18 5-5 4 4 3-3 4 4"/></svg>
                <span id="clWallAddLbl">Kép hozzáadása</span>
            </label>
        </div>`;
    }

    // B) Területek – balra a területek a negyedéves önértékeléssel, jobbra a kiválasztott terület céljai.
    function clTerHtml(){
        const osszes = clOsszes(), onert = clSajat() && clPrivOk;
        const q = clQuarterKey(new Date()), pq = clPrevQuarter(q);
        const elet = clPriv.elet || {}, most = elet[q] || {}, elozo = elet[pq] || {};
        if(!clTerAkt) clTerAkt = (CL_TER.find(t => osszes.some(g => clTerek(g).includes(t.k) && clStat(g) === 'fut')) || CL_TER[0]).k;
        const aktK = clTerAkt;
        const csempek = CL_TER.map(t => {
            const l = osszes.filter(g => clTerek(g).includes(t.k));
            const fut = l.filter(g => clStat(g) === 'fut').length, kesz = l.filter(g => clStat(g) === 'kesz').length;
            const p = most[t.k], d = p != null && elozo[t.k] != null ? p - elozo[t.k] : null;
            return `<button type="button" class="cl-tc${t.k === aktK ? ' on' : ''}" data-clter="${t.k}" aria-pressed="${t.k === aktK}">
                <span class="cl-tc-ik" style="background:${t.hat};color:${t.szin}">${clIc(t.ikon)}</span>
                <b class="n">${escM(t.n)}</b>
                <b class="p">${onert ? `${p != null ? p : '–'}<small>/10</small>` : ''}</b>
                <span class="db">${l.length} cél${fut ? ` · ${fut} folyamatban` : ''}${kesz ? ` · ${kesz} elérve` : ''}</span>
                <span class="d ${d == null ? '' : d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d == null ? '' : d > 0 ? '▲ +' + d : d < 0 ? '▼ ' + d : '– 0'}</span>
                ${onert ? `<span class="sav"><i style="width:${(p || 0) * 10}%;background:${t.szin}"></i></span>` : ''}
            </button>`;
        }).join('');
        const t = clTer(aktK), l = osszes.filter(g => clTerek(g).includes(aktK));
        const fut = clRend(l.filter(g => clStat(g) === 'fut')), var_ = clRend(l.filter(g => clStat(g) === 'nincs'));
        const kesz = l.filter(g => clStat(g) === 'kesz').sort((a, b) => String(b.due || clEv(b)).localeCompare(String(a.due || clEv(a))));
        const arch = l.filter(g => clStat(g) === 'arch').length, p = most[aktK];
        const sec = (cim, belso) => `<div class="cl-ter-sec"><span class="cl-ter-sc">${cim}</span>${belso}</div>`;
        const ures = sz => `<p class="cl-megj">${sz}</p>`;
        return `<div class="cl-ter-lay">
            <div class="cl-ter-bal"><span class="cl-ter-cim">Életterületek · ${escM(q.replace('-', ' '))}</span>${csempek}
                <p class="cl-megj">${onert ? 'A pontszám a negyedéves önértékelésed (1–10) – arra jó, hogy lásd, mi csúszik el, miközben a számok nőnek. Csak te látod.'
                    : clSajat() ? '' : 'Ránézésben csak a Szakmai (OVB) célok látszanak.'}</p></div>
            <div class="card cl-ter-p">
                <div class="cl-ter-pf">
                    <span class="cl-tc-ik nagy" style="background:${t.hat};color:${t.szin}">${clIc(t.ikon)}</span>
                    <div class="k"><b>${escM(t.n)}</b><span>${l.length} cél · ${fut.length} folyamatban · ${kesz.length} elérve</span></div>
                    ${onert ? `<div class="cl-skala" role="group" aria-label="Hogy állsz most ezen a területen, 1-től 10-ig?"><span>Hogy állsz most?</span>
                        ${[1,2,3,4,5,6,7,8,9,10].map(n => `<button type="button" data-clpont="${n}" class="${p === n ? 'on' : ''}" aria-pressed="${p === n}">${n}</button>`).join('')}</div>` : ''}
                    ${(st => st ? `<span class="cl-szstat" title="A területhez kötött szokások teljesülése az elmúlt 30 napban">Szokások (30 nap): <b>${st.pct}%</b> · ${st.db} szokás</span>` : '')(window.sfSzokasTerStat ? window.sfSzokasTerStat(aktK) : null)}
                    <button type="button" class="cl-uj-ide" data-clujter="${aktK}">+ Új cél ide</button>
                </div>
                ${(v => v ? sec(`Havi vállalás · ${escM(v.ho)}`, `<div class="cl-vall">${v.l.map(x => `<button type="button" class="cl-vall-s" data-oivugr style="--c:${t.szin}">
                    <span class="k"><b>${escM(x.t)}</b><em>${escM(x.n)} · ${x.db} / ${x.ossz} nap${x.sor >= 2 ? ` · 🔥 ${x.sor} nap egymás után` : ''}</em></span>
                    <span class="sav"><i style="width:${Math.round(x.db / x.ossz * 100)}%"></i></span></button>`).join('')}</div>`) : '')(window.sfVallTerStat ? window.sfVallTerStat(aktK) : null)}
                ${sec('Most dolgozom rajta', fut.length ? `<div class="cl-kgrid">${fut.map(clKartya).join('')}</div>` : ures('Nincs folyamatban lévő cél ezen a területen – egy „Még vár rád” célt a státuszával indíthatsz el.'))}
                ${sec('Még vár rád', var_.length ? `<div class="cl-kgrid kicsi">${var_.map(clKartya).join('')}</div>` : ures('Minden célodon dolgozol vagy elérted – vegyél fel újat.'))}
                ${sec('Elért · trófeák', kesz.length ? `<div class="cl-trof">${kesz.map(g => `<button type="button" class="cl-trof-e" data-clnyit="${escM(g.id)}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>
                    <span><b>${escM(g.name || '')}</b><em>${escM(g.due ? clDateLabel(g.due) : clEv(g) || '')}</em></span></button>`).join('')}</div>` : ures('Még nincs elért cél ezen a területen.'))}
                ${arch ? `<button type="button" class="ez-link cl-arch" data-clarch="${aktK}">Archív célok: ${arch} ›</button>` : ''}
            </div></div>`;
    }

    function clShell(){
        const osszes = clOsszes(), sajat = clSajat();
        const terDb = CL_TER.filter(t => osszes.some(g => clTerek(g).includes(t.k))).length;
        const elert = osszes.filter(g => clStat(g) === 'kesz').length;
        const banner = !sajat ? `<div class="cl-banner">Ránézés: a Szakmai (OVB) célok és a vízió látszik – a privát célok nem.</div>`
            : !clPrivOk ? `<div class="cl-banner hiba"><b>A privát céltároló most nem érhető el</b>${/permission/i.test(clPrivHiba) ? ' – a Firestore-szabályt még ki kell telepíteni' : ''}. Addig minden célod oda kerül, ahová a vezetőd is belát; a Notion-import is csak utána indítható.${clPrivHiba ? ` <span>(${escM(clPrivHiba)})</span>` : ''}</div>` : '';
        const szuro = ['ter', 'fal'].includes(clNezet) ? '' : `<div class="cl-szuro">
            ${[['', 'Mind'], ...CL_TER.map(t => [t.k, t.rov || t.n])].map(([k, n]) => `<button type="button" data-clterszuro="${k}" class="${clTerSzuro === k ? 'on' : ''}" aria-pressed="${clTerSzuro === k}">${k ? `<i style="background:${clTer(k).szin}"></i>` : ''}${escM(n)}</button>`).join('')}
            <select data-clstatszuro aria-label="Melyik célok látszanak">${[['aktiv','Aktív célok'], ['kesz','Elért'], ['arch','Archív'], ['mind','Minden cél']].map(([k, n]) => `<option value="${k}"${clStatSzuro === k ? ' selected' : ''}>${n}</option>`).join('')}</select></div>`;
        const mob = matchMedia('(max-width:760px)').matches;
        const nezet = clNezet === 'gal' ? (mob ? clGalMobHtml() : clGaleriaHtml()) : clNezet === 'tabla' ? clTablaHtml() : clNezet === 'ido' ? clIdoHtml()
            : clNezet === 'mer' ? clMeroHtml() : clNezet === 'fal' ? clFalHtml() : clTerHtml();
        return `
        <div class="cl-mossz"><b>${osszes.length} cél</b> · ${osszes.filter(g => clStat(g) === 'fut').length} folyamatban · <b class="poz">${elert} elérve</b></div>
        <div class="sf-hos cl-mhos"><span class="c">Céljaim</span><b>${osszes.length} cél</b>
            <span class="s">${terDb} területen · <b class="poz">${elert} elérve</b> · ${osszes.filter(g => clStat(g) === 'fut').length} folyamatban</span></div>
        <div class="cl-hero">
            <div><h2>Céljaim</h2><p>${osszes.length} cél · ${terDb} területen · ${elert} elérve</p></div>
            <span class="cl-saved" id="clSaved"></span>
            <div class="cl-hero-g">${sajat ? '<button type="button" class="btn" id="clNotion">Notion-import</button>' : ''}
                <button type="button" class="btn primary cl-uj" id="clNew">+ Új cél</button></div>
        </div>
        ${banner}
        <div class="cl-vis-keret"><button type="button" class="cl-vis-nyil" data-clvisnyil="-1" aria-label="Előző vízió">‹</button>
        <div class="cl-vision">${CL_VISION.map(([k, label]) => `<div class="cl-vis">
            <h4>Vízió · ${label}</h4>
            <textarea data-clvis="${k}" rows="2" placeholder="Hol tartok, mit csinálok, hogy élek?">${escM((clData.vizio || {})[k] || '')}</textarea>
        </div>`).join('')}</div>
        <button type="button" class="cl-vis-nyil" data-clvisnyil="1" aria-label="Következő vízió">›</button></div>
        <div class="cl-nav"><div class="cl-tabs" role="tablist">${CL_NEZ.map(([k, n]) => `<button type="button" role="tab" data-clnez="${k}" aria-selected="${clNezet === k}" class="${clNezet === k ? 'on' : ''}">${n}</button>`).join('')}</div>${szuro}</div>
        ${nezet}
        ${sfAlsoHtml({ id: 'clTobb', cim: 'Célok nézetei', tobbOn: ['tabla', 'mer', 'fal'].includes(clNezet),
            bal: [['data-clnez="gal"', 'Galéria', 'galeria', clNezet === 'gal'], ['data-clnez="ter"', 'Területek', 'ter', clNezet === 'ter']],
            jobb: ['data-clnez="ido"', 'Idővonal', 'ido', clNezet === 'ido'], plusz: { attr: 'data-cluj', cim: 'Új cél' },
            tobb: [['Nézetek', [['data-clnez="tabla"', 'Tábla', 'tabla', '', clNezet === 'tabla'], ['data-clnez="mer"', 'Mérhetők', 'mero', '', clNezet === 'mer'], ['data-clnez="fal"', 'Célfal', 'fal', '', clNezet === 'fal']]],
                   ...(sajat ? [['Behozatal', [['data-clnotion', 'Notion-import', 'import', 'célok Notionből']]]] : [])] })}`;
    }

    // ---- célfal ----
    function clWall(){ return Array.isArray(clData.celfal) ? clData.celfal : []; }
    // A böngészőben méretezzük át, mielőtt feltöltenénk: egy telefonos fotó
    // 4-6 MB, így ~200 kB lesz belőle. Gyorsabb betölteni, és a tárhelyet sem
    // eszi meg 20 kép.
    function clShrinkImage(file, maxPx){
        return new Promise((resolve, reject) => {
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => {
                URL.revokeObjectURL(url);
                const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
                // Ha már eleve kicsi és nem is HEIC/PNG-óriás, hagyjuk békén.
                if(scale === 1 && file.size < 400*1024){ resolve(file); return; }
                const c = document.createElement('canvas');
                c.width = Math.round(img.width * scale);
                c.height = Math.round(img.height * scale);
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                c.toBlob(b => {
                    if(!b){ resolve(file); return; }
                    resolve(new File([b], (file.name||'kep').replace(/\.[^.]+$/,'') + '.jpg', { type:'image/jpeg' }));
                }, 'image/jpeg', 0.82);
            };
            img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('A fájl nem kép, vagy nem olvasható.')); };
            img.src = url;
        });
    }

    // Kép → Firestore-ba tehető alak. A célfal és a jegyzet is ezt használja;
    // a kettő csak abban különbözik, melyik kollekcióba kerül a dokumentum.
    //
    // Miért nem a Firebase Storage? Mert az BLAZE (fizetős) csomagot igényel,
    // a projekt pedig Spark csomagon van – emiatt a célfal feltöltés némán
    // elhasalt. A Firestore itt is elérhető, cserébe egy dokumentum legfeljebb
    // 1 MB, és a base64 ~33%-kal hizlal: kb. 700 kB nyers kép fér el. Ezért
    // zsugorítunk lépcsőzetesen, és inkább hibát dobunk, mint hogy a mentés
    // magyarázat nélkül szálljon el.
    const SF_IMG_MAX_B64 = 900 * 1024;
    function sfBlobToB64(blob){
        return new Promise((res, rej) => {
            const r = new FileReader();
            r.onload = () => res(String(r.result).split(",")[1] || "");
            r.onerror = () => rej(new Error("A képet nem sikerült beolvasni."));
            r.readAsDataURL(blob);
        });
    }
    async function sfKepToB64(blob, nev){
        const tipus = /\.png$/i.test(nev||'') ? 'image/png'
                    : /\.gif$/i.test(nev||'') ? 'image/gif' : 'image/jpeg';
        const file = new File([blob], String(nev||'kep.jpg').split('/').pop() || 'kep.jpg',
                              { type: blob.type || tipus });
        let b64 = '', mime = file.type, fajlNev = file.name;
        for(const px of [1400, 1000, 700]){
            // A zsugorítás JPEG-et ad vissza .jpg névvel, ezért a nevet és a
            // típust is a ténylegesen eltárolt változatból vesszük – különben
            // egy .png nevű dokumentumban JPEG-adat ülne.
            const kicsi = await clShrinkImage(file, px).catch(() => file);
            b64 = await sfBlobToB64(kicsi);
            mime = kicsi.type || mime;
            fajlNev = kicsi.name || fajlNev;
            if(b64.length <= SF_IMG_MAX_B64) break;
        }
        if(b64.length > SF_IMG_MAX_B64) throw new Error('A kép a zsugorítás után is túl nagy.');
        return { mime, data: b64, nev: fajlNev };
    }
    // A célfal képeit akkor kérjük le, amikor a Célok oldal tényleg látszik –
    // egy munkamenetben egyszer, innentől ez a gyorsítótár szolgálja ki őket,
    // így az oldal újrarajzolása (pl. egy felirat átírása) nem tölt le újra.
    const clImgCache = new Map();

    // A kép a Firestore-ba megy (cel_images), NEM a Storage-ba – az fizetős
    // csomagot igényelne. A célok dokumentumban csak a kép azonosítója marad,
    // így a célok betöltése nem rángatja be az összes képet.
    async function clAddWallImage(file){
        const uid = clUid();
        if(!isConfigured || uid === 'local'){ alert('A képfeltöltéshez be kell lépni.'); return; }
        const lbl = document.getElementById('clWallAddLbl');
        const box = document.getElementById('clWallAdd');
        if(box) box.classList.add('busy');
        if(lbl) lbl.textContent = 'Feltöltés…';
        try {
            const k = await sfKepToB64(file, file.name);
            const imgId = await addCelImage({ ownerUid: uid, mime: k.mime, data: k.data,
                                              nev: k.nev, created: new Date().toISOString() });
            clImgCache.set(imgId, `data:${k.mime};base64,${k.data}`);
            clData.celfal = clWall().concat([{ id:'w'+Date.now().toString(36)+Math.random().toString(36).slice(2,5), imgId, caption:'' }]);
            clPersist(true);
            clRender();
        } catch(e){
            alert('Nem sikerült feltölteni a képet: ' + (e.message || e)
                + '\n\nHa jogosultsági hibát írt: a Firebase konzolban publikálni kell a firestore.rules-t.');
            if(box) box.classList.remove('busy');
            if(lbl) lbl.textContent = 'Kép hozzáadása';
        }
    }
    async function clDeleteWallImage(id){
        const k = clWall().find(x => x.id === id);
        if(!k || !confirm('Törlöd ezt a képet a célfalról?')) return;
        clData.celfal = clWall().filter(x => x.id !== id);
        clPersist(true);
        clRender();
        // A kép külön dokumentum: ha itt maradna, senki nem hivatkozna rá.
        if(k.imgId) deleteCelImageDoc(k.imgId);
        if(k.path) deleteCelKep(k.path);   // a régi, Storage-os képekhez
    }

    async function clLoadWallImages(){
        // Az alt-ot csak a sikeres betöltéskor tesszük ki: egy src nélküli
        // <img alt="..."> a törött kép ikonját és a szöveget mutatná, a szürke
        // helytartó doboz helyett.
        const kesz = el => { el.alt = el.dataset.alt || ''; };
        for(const el of document.querySelectorAll('img[data-celimg]')){
            const id = el.dataset.celimg;
            if(clImgCache.has(id)){ el.src = clImgCache.get(id); kesz(el); continue; }
            try {
                const d = await getCelImage(id);
                if(!d || !d.data){ el.closest('.cl-wall-item')?.classList.add('hiba'); continue; }
                const url = `data:${d.mime || 'image/jpeg'};base64,${d.data}`;
                clImgCache.set(id, url);
                el.src = url;
                kesz(el);
            } catch(e){
                el.closest('.cl-wall-item')?.classList.add('hiba');
            }
        }
    }

    // ---- mentés ----
    function clFlash(msg){
        const el = document.getElementById('clSaved'); if(!el) return;
        el.textContent = msg || 'Mentve';
        el.classList.add('on');
        clearTimeout(el._t);
        el._t = setTimeout(() => el.classList.remove('on'), 1600);
    }
    // Mentéskor a célokat szétválogatjuk: a Szakmai területűek a celok/{uid}-be
    // (a vezető is látja), minden más a privát tárolóba. Előbb a privátot írjuk:
    // ha az elhasal, a nyilvánosból se tűnjön el semmi. Ha a privát tároló nem
    // érhető el (még nincs kitelepítve a szabály, vagy ránézés), minden marad,
    // ahol eddig volt.
    let clSaveTimer = null;
    function clPersist(immediate){
        const uid = clUid();
        if(!isConfigured || uid === 'local') return;
        const priv = clSajat() && clPrivOk;
        if(priv){
            const osszes = clOsszes();
            clData.goals = osszes.filter(clSzakmai);
            clPriv.goals = osszes.filter(g => !clSzakmai(g));
        }
        const pub = JSON.parse(JSON.stringify(clData)), pr = priv ? JSON.parse(JSON.stringify(clPriv)) : null;
        const go = async () => {
            try {
                if(pr) await savePrivat(uid, 'celok', pr);
                await saveCelok(uid, pub);
                clFlash();
            } catch(e){ console.warn('Célok mentése sikertelen:', e); clFlash('Mentés sikertelen'); }
        };
        clearTimeout(clSaveTimer);
        if(immediate) go(); else clSaveTimer = setTimeout(go, 700);
    }

    function clRender(){
        const body = document.getElementById('celokBody'); if(!body) return;
        body.innerHTML = clShell();
        body.dataset.clnezet = clNezet;   // (nem data-clnez: az a nézetváltó gombok jele, a closest() elkapná)
        clWire();
        clLoadWallImages();
        clKepBetolt();
        // telefonon a területek sora vízszintesen gördül – a kiválasztott legyen látható
        const bal = body.querySelector('.cl-ter-bal'), on = bal && bal.querySelector('.cl-tc.on');
        if(on && bal.scrollWidth > bal.clientWidth) bal.scrollLeft = Math.max(0, on.offsetLeft - bal.offsetLeft - 8);
    }
    // A célok borítóképei a privát tárolóban vannak (privat/{uid}_kep_…); egy
    // munkamenetben egyszer töltjük le őket.
    async function clKepBetolt(){
        if(!clSajat()) return;
        const uid = clUid();
        for(const el of document.querySelectorAll('img[data-clkep]')){
            const k = 'p:' + el.dataset.clkep;
            if(clImgCache.has(k)){ el.src = clImgCache.get(k); continue; }
            try {
                const d = await getPrivatStrict(uid, 'kep_' + el.dataset.clkep);
                if(d && d.data){ const u = `data:${d.mime || 'image/jpeg'};base64,${d.data}`; clImgCache.set(k, u); el.src = u; }
            } catch(e){ /* a helyén marad a terület színe */ }
        }
    }

    // Egyetlen kezelő a lap minden gombjára (onclick-kel, hogy az újrarajzolás ne duplázza).
    function clWire(){
        const body = document.getElementById('celokBody'); if(!body) return;
        body.onclick = e => {
            const c = s => e.target.closest(s);
            let b;
            if((b = c('[data-clnez]'))){ clNezet = b.dataset.clnez; clRender(); const cb = document.getElementById('celokBody'); if(cb) cb.scrollTop = 0; return; }   // új nézet a tetejéről (gépen a lista saját keretben görög)
            if((b = c('[data-clmobstat]'))){ clMobStat = b.dataset.clmobstat; clRender(); return; }
            if((b = c('[data-clcsop]'))){
                const k = b.dataset.clcsop; clCsukva.has(k) ? clCsukva.delete(k) : clCsukva.add(k);
                try { store.save('sf_cl_csukva', [...clCsukva]); } catch(err){}
                clRender(); return;
            }
            if((b = c('[data-clterszuro]'))){ clTerSzuro = b.dataset.clterszuro; clRender(); return; }
            if((b = c('[data-clter]'))){ clTerAkt = b.dataset.clter; clRender(); return; }
            if((b = c('[data-clarch]'))){ clNezet = 'gal'; clTerSzuro = b.dataset.clarch; clStatSzuro = 'arch'; clRender(); return; }
            if((b = c('[data-clpont]'))){
                const q = clQuarterKey(new Date()), n = +b.dataset.clpont;
                clPriv.elet = Object.assign({}, clPriv.elet || {});
                const most = Object.assign({}, clPriv.elet[q] || {});
                if(most[clTerAkt] === n) delete most[clTerAkt]; else most[clTerAkt] = n;
                clPriv.elet[q] = most;
                clPersist(true); clRender(); return;
            }
            if((b = c('[data-clak]'))){ clAddAkcio(b.dataset.clak); return; }
            if((b = c('[data-clwalldel]'))){ e.preventDefault(); clDeleteWallImage(b.dataset.clwalldel); return; }
            if((b = c('.cl-wall-item img'))){ const l = [...document.querySelectorAll('.cl-wall-item img')]; sfKepNezo(l.map(i => ({ src: i.currentSrc || i.src, cim: i.closest('figure')?.querySelector('input')?.value || '' })), l.indexOf(b)); return; }
            if((b = c('[data-clujter]'))){ if(window.stoaAktiv && window.stoaAktiv() && window.stRogNyit){ stRogNyit('cel', { gyors: false, ter: [b.dataset.clujter] }); return; } clNyit(null, { ter: [b.dataset.clujter] }); return; }
            if((b = c('[data-clnyit]'))){ clNyit(b.dataset.clnyit); return; }
            if(c('#clNew') || c('[data-cluj]')){ if(window.stoaAktiv && window.stoaAktiv() && window.stRogNyit){ stRogNyit('cel', { gyors: false, ...(clTerSzuro ? { ter: [clTerSzuro] } : {}) }); return; } clNyit(null, clTerSzuro ? { ter: [clTerSzuro] } : null); return; }
            if(c('#clNotion') || c('[data-clnotion]')) clNotionImport();
        };
        body.onkeydown = e => { if(e.key === 'Enter' && e.target.matches('tr[data-clnyit]')) clNyit(e.target.dataset.clnyit); };
        body.oninput = e => {
            const t = e.target;
            if(t.dataset.clvis){ clData.vizio = Object.assign({}, clData.vizio || {}, { [t.dataset.clvis]: t.value }); clPersist(); }
            if(t.dataset.clwallcap){ const k = clWall().find(x => x.id === t.dataset.clwallcap); if(k){ k.caption = t.value; clPersist(); } }
        };
        body.onchange = e => {
            const t = e.target;
            if(t.id === 'clWallFile'){ const f = t.files && t.files[0]; if(f) clAddWallImage(f); t.value = ''; }
            if(t.dataset.clstatszuro !== undefined){ clStatSzuro = t.value; clRender(); }
        };
    }

    // ---- egy cél ablaka: megnézés, szerkesztés, új cél ----
    function clUresCel(){ return { name:'', ter:['sz'], tip:'cel', neh:0, ev:'', stat:'nincs', start:'', due:'', hor:'', kapcs:[], leiras:'', src:'' }; }
    function clModalHtml(g, reg){
        const sajat = clSajat();
        const mezo = (cim, f, v, extra) => `<label class="ez-mezo"><span>${cim}</span><input data-clm="${f}" value="${escM(v == null ? '' : v)}" autocomplete="off"${extra || ''}></label>`;
        const opt = (v, l, cur) => `<option value="${escM(v)}"${v === cur ? ' selected' : ''}>${escM(l)}</option>`;
        const szam = v => v != null && v !== '' ? clFmt(clNum(v)) : '';
        const t0 = clTer(clTerek(g)[0]), src = g.src || '';
        const masok = clOsszes().filter(x => x.id !== g.id && !(g.kapcs || []).includes(x.id)).sort((a, b) => String(a.name).localeCompare(String(b.name), 'hu'));
        const ak = reg ? clAkOf(reg.id) : [];
        return `
        <div class="cl-m-fej">
            <span class="cl-m-kep" style="background:${t0.hat};color:${t0.szin}">${g.kep && sajat ? `<img data-clkep="${escM(g.kep)}" alt="Borítókép">` : clIc(t0.ikon)}</span>
            <div class="cl-m-kepg">${sajat && clPrivOk ? `<label class="btn cl-m-kepgomb">${g.kep ? 'Másik borítókép…' : 'Borítókép feltöltése…'}<input type="file" id="clmKep" accept="image/*" hidden></label>
                ${g.kep ? '<button type="button" class="ez-link" id="clmKepTorol">Kép törlése</button>' : ''}` : ''}
                <span class="cl-m-lat">${clTerek(g).includes('ov') ? 'Szakmai cél: a vezetőd is látja a ránézéssel.' : 'Csak te látod – a vezetőd a ránézéssel sem.'}</span>
                <span class="ez-uz" id="clmKepUz"></span></div>
        </div>
        ${mezo('A cél neve', 'name', g.name, ' maxlength="100" placeholder="pl. Iron Man – teljesítése"')}
        <div class="ez-mezo-c">Terület (több is lehet)</div>
        <div class="cl-m-terek">${CL_TER.map(t => `<button type="button" data-clmter="${t.k}" aria-pressed="${clTerek(g).includes(t.k)}" class="${clTerek(g).includes(t.k) ? 'on' : ''}" style="--c:${t.szin};--h:${t.hat};--tx:${t.tx}">${clIc(t.ikon)}${escM(t.rov || t.n)}</button>`).join('')}</div>
        <div class="ez-mezok3">
            <label class="ez-mezo"><span>Típus</span><select data-clm="tip">${Object.entries(CL_TIP).map(([k, v]) => opt(k, v, g.tip)).join('')}</select></label>
            ${mezo('Év', 'ev', g.ev, ' inputmode="numeric" maxlength="4" placeholder="pl. 2026"')}
            <label class="ez-mezo"><span>Táv</span><select data-clm="hor">${opt('', '—', g.hor || '')}${opt('rovid', 'Rövid táv', g.hor || '')}${opt('hosszu', 'Hosszú táv', g.hor || '')}</select></label>
        </div>
        <div class="ez-mezok2">
            <label class="ez-mezo"><span>Kezdés</span><input type="date" data-clm="start" value="${escM(g.start || '')}"></label>
            <label class="ez-mezo"><span>Határidő</span><input type="date" data-clm="due" value="${escM(g.due || '')}"></label>
        </div>
        <div class="ez-mezo-c">Státusz</div>
        <div class="pz-seg2 cl-m-seg">${Object.entries(CL_STAT).map(([k, [n]]) => `<button type="button" data-clmstat="${k}" class="${clStat(g) === k ? 'on' : ''}">${n}</button>`).join('')}</div>
        <div class="ez-mezo-c">Nehézség</div>
        <div class="pz-seg2 cl-m-seg">${CL_NEH.map((n, i) => `<button type="button" data-clmneh="${i}" class="${(g.neh || 0) === i ? 'on' : ''}">${i ? n : '—'}</button>`).join('')}</div>
        <div class="ez-mezo-c">Mérés</div>
        <div class="ez-mezok2">
            <label class="ez-mezo"><span>Mit mérünk?</span><select data-clm="src">${opt('', 'Nem mérjük', src)}${Object.entries(CL_SRC).map(([k, v]) => opt(k, v.label, src)).join('')}</select></label>
            ${src === 'karrier' ? `<label class="ez-mezo"><span>Célpozíció</span><select data-clm="karrierTier">${pgKarrierTiers().map(t => opt(t.tier, t.title, g.karrierTier || 'fiok')).join('')}</select></label>`
              : src ? mezo('Célérték', 'to', szam(g.to), ' inputmode="numeric" placeholder="pl. 12 000"') : '<span></span>'}
        </div>
        ${src && src !== 'karrier' ? `<div class="ez-mezok3">${mezo('Kiindulás', 'from', szam(g.from) || '0', ' inputmode="numeric"')}
            ${src === 'manual' ? mezo('Jelenlegi érték', 'manual', szam(g.manual), ' inputmode="numeric"') + mezo('Mértékegység', 'unit', g.unit, ' maxlength="10" placeholder="pl. Ft, db, km"') : ''}</div>` : ''}
        <div class="ez-mezo-c">Kapcsolódó célok</div>
        <div class="cl-m-kapcs">${(g.kapcs || []).map(id => { const x = clById(id); return x ? `<span class="cl-m-kc">${escM(x.name)}<button type="button" data-clkapcsx="${escM(id)}" aria-label="Kapcsolat törlése: ${escM(x.name)}">×</button></span>` : ''; }).join('')}
            ${masok.length ? `<select data-clkapcsuj aria-label="Kapcsolódó cél hozzáadása"><option value="">+ kapcsolódó cél…</option>${masok.map(x => opt(x.id, x.name || '(névtelen cél)', '')).join('')}</select>` : ''}</div>
        <label class="ez-mezo"><span>Leírás, jegyzet</span><textarea data-clm="leiras" rows="4" maxlength="5000">${escM(g.leiras || '')}</textarea></label>
        ${reg ? `<div class="cl-m-ak"><span>${ak.length ? `${ak.filter(a => a.done).length}/${ak.length} akcióterv kész` : 'Nincs még akcióterv'}</span><button type="button" class="ez-link" id="clmAk">+ akcióterv (Bedolgozás)</button></div>` : ''}
        <div class="ez-uz" id="clmUz"></div>`;
    }
    function clNyit(id, elore){
        const reg = id ? clById(id) : null;
        if(id && !reg) return;
        // gépen jobb oldali panel (mint a 10 perces füzet adatlapja): egyszerre egy, egy másik cél a helyére nyílik
        document.querySelectorAll('.cl-panel-ov [data-ezx]').forEach(x => x.click());
        const g = JSON.parse(JSON.stringify(reg || Object.assign(clUresCel(), elore || {})));
        let ujKep = null;         // a most feltöltött, még nem mentett borítókép
        const eldob = () => { if(ujKep){ deletePrivat(clUid(), 'kep_' + ujKep).catch(() => {}); ujKep = null; } };
        const ov = ezModal(reg ? escM(reg.name || 'Cél') : 'Új cél', '<div id="clMod"></div>',
            `${reg ? '<button type="button" class="btn ez-torol" id="clmDel">Törlés</button>' : ''}<span class="ez-hely"></span>
             <button type="button" class="btn" data-ezx>Mégse</button><button type="button" class="btn primary ez-gb-kek" id="clmMent">${reg ? 'Mentés' : 'Létrehozás'}</button>`, eldob);
        ov.querySelector('.modal').classList.add('cl-modal'); ov.classList.add('cl-panel-ov');
        document.querySelectorAll('#celokBody [data-clnyit]').forEach(x => x.classList.toggle('cl-nyitott', !!reg && x.dataset.clnyit === reg.id));
        document.body.classList.add('cl-panel-nyitva');   // gépen a lista keskenyebb lesz, hogy a panel ne takarja
        { const pg = document.getElementById('page-celok');   // másik oldalra lépve a panel bezárul
          if(pg) new MutationObserver((_, m) => { if(!ov.isConnected) return m.disconnect(); if(pg.hidden){ m.disconnect(); ov.querySelector('[data-ezx]')?.click(); } }).observe(pg, { attributes: true, attributeFilter: ['hidden'] }); }
        new MutationObserver((_, m) => { if(ov.isConnected) return; m.disconnect();
            if(!document.querySelector('.cl-panel-ov')){ document.body.classList.remove('cl-panel-nyitva'); document.querySelectorAll('#celokBody .cl-nyitott').forEach(x => x.classList.remove('cl-nyitott')); } }).observe(document.body, { childList: true });
        const rajz = () => { const b = ov.querySelector('.modal-body'), fel = b.scrollTop; ov.querySelector('#clMod').innerHTML = clModalHtml(g, reg); b.scrollTop = fel; clKepBetolt(); };
        const olvas = () => ov.querySelectorAll('[data-clm]').forEach(el => {
            const f = el.dataset.clm; let v = el.value;
            if(['to', 'from', 'manual'].includes(f)) v = v === '' ? '' : clNum(v);
            g[f] = typeof v === 'string' ? v.trim() : v;
        });
        const uz = t => { const u = ov.querySelector('#clmUz'); if(u) u.textContent = t; };
        rajz();
        ov.addEventListener('change', async e => {
            const t = e.target;
            if(t.dataset.clm === 'src'){ olvas(); rajz(); return; }
            if(t.dataset.clkapcsuj !== undefined && t.value){ olvas(); g.kapcs = [...new Set([...(g.kapcs || []), t.value])]; rajz(); return; }
            if(t.id === 'clmKep'){
                const f = t.files && t.files[0]; if(!f) return;
                olvas();
                const ku = ov.querySelector('#clmKepUz'); if(ku) ku.textContent = 'Feltöltés…';
                try {
                    const k = await sfKepToB64(f, f.name);
                    const kid = 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
                    await savePrivat(clUid(), 'kep_' + kid, { mime: k.mime, data: k.data, nev: k.nev, created: clMost() });
                    clImgCache.set('p:' + kid, `data:${k.mime};base64,${k.data}`);
                    eldob(); ujKep = kid; g.kep = kid; rajz();
                } catch(err){ if(ku) ku.textContent = 'A kép feltöltése nem sikerült: ' + (err.message || err); }
            }
        });
        ov.addEventListener('click', e => {
            const b = e.target.closest('button'); if(!b) return;
            if(b.dataset.clmter){
                olvas(); const k = b.dataset.clmter, l = clTerek(g);
                g.ter = l.includes(k) ? (l.length > 1 ? l.filter(x => x !== k) : l) : [...l, k];
                rajz(); return;
            }
            if(b.dataset.clmstat){ olvas(); g.stat = b.dataset.clmstat; rajz(); return; }
            if(b.dataset.clmneh !== undefined){ olvas(); g.neh = +b.dataset.clmneh; rajz(); return; }
            if(b.dataset.clkapcsx){ olvas(); g.kapcs = (g.kapcs || []).filter(x => x !== b.dataset.clkapcsx); rajz(); return; }
            if(b.id === 'clmKepTorol'){ olvas(); eldob(); g.kep = ''; rajz(); return; }
            if(b.id === 'clmAk'){ ov.remove(); eldob(); clAddAkcio(reg.id); return; }
            if(b.id === 'clmDel'){
                const ak = clAkOf(reg.id);
                if(!confirm(`Törlöd ezt a célt?\n\n${reg.name || ''}${ak.length ? `\n\nA hozzá tartozó ${ak.length} akcióterv megmarad a Bedolgozás oldalon.` : ''}`)) return;
                clData.goals = (clData.goals || []).filter(x => x.id !== reg.id);
                clPriv.goals = (clPriv.goals || []).filter(x => x.id !== reg.id);
                clOsszes().forEach(x => { if((x.kapcs || []).includes(reg.id)) x.kapcs = x.kapcs.filter(i => i !== reg.id); });
                if(reg.kep) deletePrivat(clUid(), 'kep_' + reg.kep).catch(() => {});
                eldob(); ov.remove(); clPersist(true); clRender(); return;
            }
            if(b.id !== 'clmMent') return;
            olvas();
            if(!g.name){ uz('Adj nevet a célnak.'); return; }
            if(g.ev && !/^\d{4}$/.test(g.ev)){ uz('Az év négy számjegy legyen (pl. 2026), vagy hagyd üresen.'); return; }
            if(g.src && g.src !== 'karrier' && (g.to === '' || g.to == null)){ uz('Mérhető célnál add meg a célértéket.'); return; }
            // mérhető célnak kell időszak – ha nincs, az év (vagy az idei év) egésze
            if(g.src){ const y = g.ev || String(new Date().getFullYear()); if(!g.start) g.start = `${y}-01-01`; if(!g.due) g.due = `${y}-12-31`; }
            const regiKep = reg ? reg.kep : '';
            let cel;
            if(reg){ Object.keys(reg).forEach(k => delete reg[k]); Object.assign(reg, g, { updated: clMost() }); cel = reg; }
            else { cel = clNormal(Object.assign(g, { id: clUjId(), created: clMost() })); clData.goals.push(cel); }
            // a kapcsolat kétirányú, mint a Notionben
            for(const x of clOsszes()){
                if(x === cel) continue;
                const kell = cel.kapcs.includes(x.id), van = (x.kapcs || []).includes(cel.id);
                if(kell && !van) x.kapcs = [...(x.kapcs || []), cel.id];
                if(!kell && van) x.kapcs = x.kapcs.filter(i => i !== cel.id);
            }
            if(regiKep && regiKep !== cel.kep) deletePrivat(clUid(), 'kep_' + regiKep).catch(() => {});
            ujKep = null; ov.remove();
            clPersist(true); clRender();
        });
    }

    // ---- Notion-import (Goal Planner) ----
    // A Notion "Markdown & CSV" exportjában minden cél egy .md fájl a Goals
    // mappában: "# Cím", alatta "Mező: érték" sorok (Dátum, Terület, Cél Tipusa,
    // Interval, Difficulty, Related Goals, Status, Év), utána a szöveg. A fájlnév
    // végén az oldal 32 jegyű azonosítója – ezzel ismerjük fel újraimportkor, és
    // ezzel kötjük össze a kapcsolódó célokat. A borítóképek nincsenek az
    // exportban (a Notion csak hivatkozásként tárolja őket).
    const CL_N_TER = [['Sport','sp'], ['Szakmai','ov'], ['Business','ov'], ['Egészség','eg'], ['Health','eg'], ['Anyagi','pe'], ['Finances','pe'], ['Párkapcsolat','cs'], ['Family','cs'], ['Szociális','sz'], ['Personal','sz']];
    const CL_N_TIP = { 'cél':'cel', 'bakancs lista':'bakancs', 'bakancslista':'bakancs', 'challenge':'challenge', 'szokás':'szokas', 'havi cél':'havi' };
    const CL_N_NEH = { 'könnyű':1, 'közepes':2, 'nehéz':3, 'kurva nehéz':4 };
    const CL_N_STAT = { 'nincs elkezdve':'nincs', 'folyamatban':'fut', 'sikerült':'kesz', 'archive':'arch', 'archív':'arch' };
    const CL_N_HO = ['january','february','march','april','may','june','july','august','september','october','november','december'];
    function clNDatum(s){
        s = String(s || '').trim();
        const p = n => String(n).padStart(2, '0');
        let m = s.match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/);
        if(m){ const i = CL_N_HO.indexOf(m[1].toLowerCase()); return i < 0 ? '' : `${m[3]}-${p(i + 1)}-${p(m[2])}`; }
        m = s.match(/^(\d{4})[-.]\s*(\d{1,2})[-.]\s*(\d{1,2})/);
        return m ? `${m[1]}-${p(m[2])}-${p(m[3])}` : '';
    }
    function clNotionParse(entries){
        const dec = new TextDecoder('utf-8');
        return entries.filter(e => /(^|\/)Goals\/[^/]+\.md$/i.test(e.name)).map(e => {
            const sorok = dec.decode(e.data).replace(/\r/g, '').split('\n');
            let i = 0, cim = '';
            while(i < sorok.length && !sorok[i].trim()) i++;
            if(/^#\s+/.test(sorok[i] || '')){ cim = sorok[i].replace(/^#\s+/, '').trim(); i++; }
            while(i < sorok.length && !sorok[i].trim()) i++;
            const props = {};
            for(let m; i < sorok.length && (m = sorok[i].match(/^([^:\n]{1,40}):\s(.*)$/)); i++) props[m[1].trim()] = m[2];
            const hash = (e.name.match(/([0-9a-f]{32})\.md$/i) || [])[1] || '';
            return { hash, cim: cim || e.name.split('/').pop().replace(/\s*[0-9a-f]{32}\.md$/i, '').replace(/\.md$/i, ''), props,
                     szoveg: sorok.slice(i).join('\n').replace(/^!\[[^\]]*\]\([^)]*\)\s*$/gm, '').trim() };
        });
    }
    function clNotionCel(n){
        const p = k => String(n.props[k] || '').trim();
        const terSz = p('Terület');
        const ter = [...new Set(CL_N_TER.filter(([s]) => terSz.includes(s)).map(([, k]) => k))];
        const dat = p('Dátum').split('→');
        return {
            name: n.cim, ter: ter.length ? ter : ['sz'],
            tip: CL_N_TIP[(p('Cél Tipusa') || p('Cél Típusa')).toLowerCase()] || 'cel',
            neh: CL_N_NEH[p('Difficulty').toLowerCase()] || 0,
            ev: /^\d{4}$/.test(p('Év')) ? p('Év') : '',
            stat: CL_N_STAT[p('Status').toLowerCase()] || 'nincs',
            start: dat.length > 1 ? clNDatum(dat[0]) : '', due: clNDatum(dat[dat.length - 1]),
            hor: /hossz/i.test(p('Interval')) ? 'hosszu' : /r[öo]vid/i.test(p('Interval')) ? 'rovid' : '',
            leiras: n.szoveg.slice(0, 5000), notion: n.hash,
            kapcsHash: [...String(n.props['Related Goals'] || '').matchAll(/([0-9a-f]{32})\.md\)/gi)].map(m => m[1]),
        };
    }
    function clNotionBeolvas(lista){
        const osszes = clOsszes();
        const byHash = new Map(osszes.filter(g => g.notion).map(g => [g.notion, g]));
        const byNev = new Map(osszes.map(g => [String(g.name || '').trim().toLowerCase(), g]));
        const hashId = new Map(), kesz = [];
        let uj = 0, fris = 0;
        for(const n of lista){
            const c = clNotionCel(n), hs = c.kapcsHash; delete c.kapcsHash;
            let g = (c.notion && byHash.get(c.notion)) || byNev.get(c.name.toLowerCase());
            if(g){ Object.assign(g, c, { updated: clMost() }); fris++; }
            else { g = clNormal(Object.assign({ id: clUjId(), created: clMost(), src: '' }, c)); clData.goals.push(g); byNev.set(c.name.toLowerCase(), g); uj++; }
            if(c.notion) hashId.set(c.notion, g.id);
            kesz.push([g, hs]);
        }
        for(const [g, hs] of kesz) g.kapcs = [...new Set([...(g.kapcs || []), ...hs.map(h => hashId.get(h)).filter(id => id && id !== g.id)])];
        for(const [g] of kesz) for(const id of g.kapcs){ const x = clById(id); if(x && !(x.kapcs || []).includes(g.id)) x.kapcs = [...(x.kapcs || []), g.id]; }
        clPersist(true);
        return { uj, fris };
    }
    function clNotionImport(){
        if(!clSajat()){ alert('A Notion-importot a saját nézetedben tudod indítani.'); return; }
        if(!clPrivOk){ alert('Előbb a privát céltárolónak kell elérhetőnek lennie (a Firestore-szabály kitelepítése), különben a privát céljaid oda kerülnének, ahová a vezetőd is belát.'); return; }
        const ov = ezModal('Célok behozása a Notionből', `
            <p class="cl-megj" style="margin:0 0 12px;">A Notionben a Goal Planner céljait tartalmazó adatbázis oldalán: <b>••• → Export</b>,
                <b>Markdown &amp; CSV</b>, és az <b>Include content</b> legyen <b>Everything</b>. A kapott .zip fájlt válaszd ki itt.
                Újra behozva a már meglévő célok frissülnek, nem duplázódnak; a mérést, a borítóképet és az akcióterveket megtartják.</p>
            <label class="ez-mezo"><span>Az export ZIP-fájlja</span><input type="file" id="clnZip" accept=".zip,application/zip"></label>
            <div id="clnInfo" class="cl-n-info"></div>`,
            `<span class="ez-hely"></span><button type="button" class="btn" data-ezx>Mégse</button><button type="button" class="btn primary ez-gb-kek" id="clnGo" disabled>Behozom</button>`);
        const info = ov.querySelector('#clnInfo'), go = ov.querySelector('#clnGo');
        let talalt = [];
        ov.querySelector('#clnZip').addEventListener('change', async e => {
            const f = e.target.files && e.target.files[0]; if(!f) return;
            go.disabled = true; info.textContent = 'Beolvasás…';
            try {
                if(typeof DecompressionStream === 'undefined') throw new Error('Ez a böngésző nem tud ZIP-et kibontani – próbáld másikban.');
                talalt = clNotionParse(await jgUnzipDeep(await f.arrayBuffer(), 0));
                if(!talalt.length) throw new Error('Nem találtam célokat. A Goal Planner adatbázis oldalán exportálj, „Markdown & CSV” formában, „Include content: Everything” beállítással.');
                const celok = talalt.map(clNotionCel);
                const szakmai = celok.filter(c => c.ter.includes('ov')).length;
                const meglevo = new Set(clOsszes().map(g => g.notion).filter(Boolean));
                const frissul = celok.filter(c => c.notion && meglevo.has(c.notion)).length;
                const db = s => celok.filter(c => c.stat === s).length;
                info.innerHTML = `<b>${celok.length} célt találtam.</b> ${frissul ? `Ebből ${frissul} már megvan – azok frissülnek.` : ''}
                    <ul><li><b>${celok.length - szakmai}</b> privát cél – csak te látod.</li>
                        <li><b>${szakmai}</b> Szakmai (OVB) cél – a vezetőd is látja a ránézéssel.</li>
                        <li>${db('fut')} folyamatban, ${db('nincs')} nincs elkezdve, ${db('kesz')} sikerült, ${db('arch')} archív.</li></ul>`;
                go.disabled = false;
            } catch(err){ info.innerHTML = `<span class="hiba">Nem sikerült: ${escM(err.message || err)}</span>`; }
        });
        go.addEventListener('click', () => {
            const r = clNotionBeolvas(talalt);
            ov.remove(); clNezet = 'gal'; clRender();
            clFlash(`${r.uj} új, ${r.fris} frissült cél`);
        });
    }

    // A cél és a heti akcióterv összekötése: ami innen indul, a PG Modulban és
    // onnan a Google Tasks-ban folytatódik. Ha egy célhoz nulla akcióterv
    // tartozik, az a kártyán pirosan látszik – ez a legőszintébb jelzés.
    async function clAddAkcio(celId){
        const g = clById(celId); if(!g) return;
        const text = prompt(`Új akcióterv ehhez: ${g.name}`, '');
        if(text === null) return;
        const t = text.trim(); if(!t) return;
        const uid = clUid(), own = (window.sfCurrentUser && window.sfCurrentUser.uid) || '';
        if(uid !== own){ alert('Akciótervet csak a saját nézetedben tudsz felvenni.'); return; }
        const name = (window.sfCurrentUser && (window.sfCurrentUser.name || window.sfCurrentUser.email)) || '';
        const a = { mtUid: own, mtName: name, leaderUid: own, leaderName: name,
                    text: t, prio:'Közepes', due: g.due || '', source:'cel', fromPgId:'', fromName:'',
                    celId, celNev: g.name || '', done:false, taskId:'',
                    created:new Date().toISOString(), updated:new Date().toISOString() };
        try { a.id = await addAkcio(a); }
        catch(e){ alert('Nem sikerült menteni az akciótervet: ' + (e.message||e)); return; }
        clAkciok.push(a);
        if(typeof pgAkciok !== 'undefined') pgAkciok.push(a);
        clRender();
    }

    // A privát Ma oldalnak és a szokásoknak: a folyamatban lévő célok röviden.
    // Ha a Célok lap még nem töltötte be az adatot, itt betöltjük (rajzolás nélkül).
    window.sfCelokOsszegzes = async function(){
        const uid = clUid();
        if(!isConfigured) return [];
        if(clLoadedUid !== uid){
            const [remote, priv] = await Promise.all([
                getCelok(uid).catch(() => null),
                clSajat() ? getPrivatStrict(uid, 'celok').then(d => ({ ok:true, d }), e => ({ ok:false, e })) : Promise.resolve({ ok:false }),
            ]);
            if(clUid() !== uid) return [];
            clData = Object.assign({ vizio:{}, goals:[], life:{}, celfal:[] }, remote || {});
            clData.goals = (Array.isArray(clData.goals) ? clData.goals : []).map(clNormal);
            clPrivOk = !!priv.ok;
            clPriv = Object.assign({ goals:[], elet:{} }, (priv.ok && priv.d) || {});
            clPriv.goals = (Array.isArray(clPriv.goals) ? clPriv.goals : []).map(clNormal);
            clLoadedUid = uid;
        }
        if(!clLive) await clLoadLive().catch(() => {});
        return clRend(clOsszes().filter(g => clStat(g) === 'fut')).map(g => {
            const t = clTer(clTerek(g)[0]);
            let pct = null;
            if(clMert(g) && !CL_SRC[g.src].milestone){ try { pct = Math.round(clPace(g, clGoalNow(g)).donePct); } catch(e){} }
            return { id: g.id, name: g.name || '(névtelen cél)', ter: t.k, terNev: t.rov || t.n, szin: t.szin, hat: t.hat, ikon: clIc(t.ikon), due: g.due || '', dueSzo: g.due ? clDateLabel(g.due) : '', pct };
        });
    };
    // Stoa rögzítő panel: új cél lépésenként (gyors: név + mikorra; részletes: + milyen, mérés, miért)
    window.clStoaMeta = () => ({ TER: CL_TER, TIP: CL_TIP, NEH: CL_NEH, STAT: Object.entries(CL_STAT).map(([k, v]) => [k, v[0]]),
        SRC: Object.entries(CL_SRC).filter(([k, v]) => k === 'karrier' || !v.milestone).map(([k, v]) => [k, v.label, v.unit || '']),
        KARRIER: (() => { try { return pgKarrierTiers().filter(t => t.tier); } catch(_){ return []; } })(), KEP: clSajat() && clPrivOk });
    window.clStoaCelok = async () => { await window.sfCelokOsszegzes(); return clOsszes().map(g => { const t = clTer(clTerek(g)[0]); return { id: g.id, n: g.name || '(névtelen cél)', szin: t.szin, stat: clStat(g) }; }); };
    window.clStoaKepFel = async f => {
        await window.sfCelokOsszegzes(); if(!(clSajat() && clPrivOk)) throw new Error('Borítóképet csak a saját céljaidhoz tölthetsz fel.');
        const k = await sfKepToB64(f, f.name), kid = 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        await savePrivat(clUid(), 'kep_' + kid, { mime: k.mime, data: k.data, nev: k.nev, created: clMost() });
        const url = `data:${k.mime};base64,${k.data}`; clImgCache.set('p:' + kid, url); return { kid, url };
    };
    window.clStoaKepTorol = kid => deletePrivat(clUid(), 'kep_' + kid).catch(() => {});
    window.clStoaLetrehoz = async g0 => {
        await window.sfCelokOsszegzes();                          // betöltés előbb – különben felülírnánk a meglévőket
        if(clLoadedUid !== clUid()) throw new Error('A célok most nem töltődtek be – próbáld újra.');
        const g = Object.assign(clUresCel(), g0);
        ['to', 'from', 'manual'].forEach(f => { if(g[f] !== '' && g[f] != null) g[f] = clNum(g[f]); });
        if(g.src){ const y = g.ev || String(new Date().getFullYear()); if(!g.start) g.start = `${y}-01-01`; if(!g.due) g.due = `${y}-12-31`; }
        const cel = clNormal(Object.assign(g, { id: clUjId(), created: clMost() }));
        clData.goals.push(cel);
        for(const x of clOsszes()) if(x !== cel && (cel.kapcs || []).includes(x.id) && !(x.kapcs || []).includes(cel.id)) x.kapcs = [...(x.kapcs || []), cel.id];   // kétirányú kapcsolat
        clPersist(true);
        const pg = document.getElementById('page-celok'); if(pg && !pg.hidden) clRender();
        return cel.id;
    };
    window.clStoaTorol = id => { const c = clById(id); if(c && c.kep) deletePrivat(clUid(), 'kep_' + c.kep).catch(() => {});
        clData.goals = (clData.goals || []).filter(x => x.id !== id); clPriv.goals = (clPriv.goals || []).filter(x => x.id !== id);
        clOsszes().forEach(x => { if((x.kapcs || []).includes(id)) x.kapcs = x.kapcs.filter(i => i !== id); }); clPersist(true);
        const pg = document.getElementById('page-celok'); if(pg && !pg.hidden) clRender(); };
    window.sfShowCelok = async function(){
        const body = document.getElementById('celokBody'); if(!body) return;
        const uid = clUid();
        body.innerHTML = '<div class="card pg-loading">Célok betöltése…</div>';
        if(!isConfigured){
            body.innerHTML = `<div class="card"><div class="card-body cl-empty">A Google bejelentkezés még nincs beállítva, ezért a célok nem menthetők.</div></div>`;
            return;
        }
        const sajat = clSajat();
        const [remote, akciok, priv] = await Promise.all([
            getCelok(uid).catch(()=>null),
            getAkciok(uid).catch(()=>[]),
            sajat ? getPrivatStrict(uid, 'celok').then(d => ({ ok:true, d }), e => ({ ok:false, e })) : Promise.resolve({ ok:false }),
        ]);
        // Közben átválthattak másik munkatársra – az elavult válasz ne írja felül.
        if(clUid() !== uid) return;
        clData = Object.assign({ vizio:{}, goals:[], life:{}, celfal:[] }, remote || {});
        clData.goals = (Array.isArray(clData.goals) ? clData.goals : []).map(clNormal);
        clData.celfal = Array.isArray(clData.celfal) ? clData.celfal : [];
        clPrivOk = !!priv.ok;
        clPrivHiba = sajat && !priv.ok ? String((priv.e && (priv.e.code || priv.e.message)) || priv.e || '') : '';
        clPriv = Object.assign({ goals:[], elet:{} }, (priv.ok && priv.d) || {});
        clPriv.goals = (Array.isArray(clPriv.goals) ? clPriv.goals : []).map(clNormal);
        clAkciok = akciok || [];
        if(clLoadedUid !== uid){ clTerAkt = ''; clTerSzuro = ''; }
        clLoadedUid = uid;
        await clLoadLive();
        if(window.sfSzokasElore) await window.sfSzokasElore().catch(() => {});   // a területi panel szokás-arányához
        if(window.sfVallElore) await window.sfVallElore().catch(() => {});       // … és a havi vállalásaihoz
        if(clUid() !== uid) return;
        clRender();
        // Átköltöztetés: a korábban a közös dokumentumban tartott nem szakmai
        // célok a privát tárolóba kerülnek (előbb oda írunk, csak utána törlünk).
        if(clPrivOk && remote && clData.goals.some(g => !clSzakmai(g))) clPersist(true);
        if(clImportUtana){ clImportUtana = false; clNotionImport(); }
    };

    // ===================== JEGYZETEK =====================
    // Magánjegyzet-füzet: lapos lista + címkék, szigorúan a gazdájáé (a
    // firestore.rules-ban se a felettes, se az admin nem fér hozzá). A törzs
    // Markdown; a megjelenítést a mdToHtml() végzi, ami escape-first módon
    // dolgozik – a Notionből importált szöveg is adat, nem program.
    let jgNotes = [], jgLoaded = false, jgOpenId = null, jgSearch = "", jgTag = "";
    // Az OVB-s és a privát jegyzetek külön: jgMind az összes, jgNotes csak az
    // éppen bekapcsolt rész (menü kapcsolója) jegyzetei. A privát jegyzet
    // ter: "priv" mezőt kap; ami ilyet nem visel, az OVB-s.
    let jgMind = [];
    const jgTerem = () => window.sfTer === "priv" ? "priv" : "ovb";
    const jgTerje = nt => nt.ter === "priv" ? "priv" : "ovb";
    function jgSzur(){
        jgNotes = jgMind.filter(nt => jgTerje(nt) === jgTerem());
        if(jgOpenId && !jgNotes.some(x => x.id === jgOpenId)){ jgOpenId = null; jgEditing = false; }
        if(jgTag && !jgNotes.some(nt => (nt.tags || []).includes(jgTag) || jgIx(nt).alkat === jgTag)) jgTag = "";
        if(jgEmber && !jgNotes.some(nt => jgIx(nt).emb.includes(jgEmber))) jgEmber = "";
    }
    window.addEventListener("sf-ter", () => {
        jgFlush(); jgSzur();
        const pg = document.getElementById("page-jegyzetek");
        if(jgLoaded && pg && !pg.hidden) renderJegyzetek();
    });
    let jgView = store.load("sf_jg_nezet", "kereso") === "tabla" ? "tabla" : "kereso", jgEv = "", jgSort = { mezo: "d", irany: -1 }, jgKerNyit = false;
    let jgGroup = "", jgClosed = new Set();
    // Oldalsáv-szűrők: gyűjtemény (címke-család), ember, és az "Emberek" lista állapota.
    let jgKat = "", jgEmber = "", jgEmberKer = "", jgEmberMind = false;
    let jgEditing = false, jgSaveTimer = null, jgDirty = false, jgSearchTimer = null;
    // A szűrők (gyűjtemény, év, ember) a „Szűrő” gomb mögötti panelen – így balra csak a jegyzetlista marad.
    let jgSzuroNyit = false, jgSzuroKint = null;
    const jgSzuroLe = () => { if(!jgSzuroKint) return; document.removeEventListener("click", jgSzuroKint); document.removeEventListener("keydown", jgSzuroKint); jgSzuroKint = null; };
    const jgSzuroDb = () => (jgKat || jgTag ? 1 : 0) + (jgEv ? 1 : 0) + (jgEmber ? 1 : 0);

    const jgNow = () => new Date().toISOString();
    const jgOwner = () => (window.sfCurrentUser && window.sfCurrentUser.uid) || "";
    const jgById = id => jgNotes.find(x => x.id === id);
    const jgTagList = t => String(t || "").split(",").map(x => x.trim()).filter(Boolean);
    function jgDateLabel(iso){
        const d = new Date(iso); if(isNaN(d)) return "";
        const p2 = n => String(n).padStart(2, "0");
        return `${d.getFullYear()}. ${p2(d.getMonth()+1)}. ${p2(d.getDate())}. ${p2(d.getHours())}:${p2(d.getMinutes())}`;
    }
    // ===================== JEGYZET-KERESŐ =====================
    // A Notionből behozott 169 jegyzetnél a régi "tartalmazza-e" keresés
    // használhatatlan volt: nem tűrte az ékezetet, nem mondta meg, MIÉRT talált,
    // és az "updated" mező mindnél az import ideje, ezért a sorrend is véletlen
    // volt. Ez a rész ezt a hármat orvosolja.

    // Ékezet-független alak úgy, hogy közben megjegyezzük, melyik normalizált
    // karakter melyik EREDETI karakterből jött. Enélkül a találat kiemelése
    // elcsúszna, mert az "á" két karakterre bomlik.
    function jgNormMap(s){
        let out = "", map = [];
        for(let i = 0; i < s.length; i++){
            const c = s.charCodeAt(i);
            if(c < 128){ out += s[i].toLowerCase(); map.push(i); continue; }
            const d = s[i].normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
            for(let j = 0; j < d.length; j++){ out += d[j]; map.push(i); }
        }
        return { out, map };
    }
    const jgNorm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const jgTerms = q => jgNorm(q).trim().split(/\s+/).filter(Boolean);

    // A dátum 143 jegyzetnél a CÍMBEN van ("2025.01.18 - …"); a Notion Date
    // mezője csak 20-nál. Az "updated" pedig mindnél az import ideje, ezért az
    // utolsó lehetőség – abból ugyanis minden jegyzet egyformának látszik.
    function jgDateOf(nt){
        const c = String(nt.title || "").match(/(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})/);
        if(c) return `${c[1]}-${String(c[2]).padStart(2,"0")}-${String(c[3]).padStart(2,"0")}`;
        const b = String(nt.body || "").match(/^>\s*\*\*Date:\*\*\s*(\d{4}-\d{2}-\d{2})/m);
        if(b) return b[1];
        // Az appban írt jegyzet dátuma automatikusan a létrehozás napja (helyi idő szerint).
        // Az importáltnál NEM: ott a "created" az import pillanata, mindnél ugyanaz.
        if(nt.datum) return nt.datum;
        const imp = nt.forras === "notion" || /^>\s*\*\*[^*\n]+:\*\*/m.test(String(nt.body || "").slice(0, jgBodyStart(nt.body)));
        if(!imp && nt.created){ const d = new Date(nt.created); if(!isNaN(d)) return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
        return "";
    }
    function jgOktOf(nt){
        // a jegyzetnél kézzel megadott előadó az elsődleges (üresen hagyva is: akkor nincs előadó)
        if(typeof nt.eloado === "string") return nt.eloado.split(",").map(x => x.trim()).filter(Boolean);
        const m =String(nt.body || "").match(/^>\s*\*\*Oktató:\*\*\s*(.+)$/m);
        return m ? m[1].split(",").map(x => x.trim()).filter(Boolean) : [];
    }
    // Az importált jegyzet elején idézetként áll a Notion-metaadat. Az előnézet
    // ezt mutatta minden sorban, ezért nézett ki mind egyformán – itt kiszámoljuk,
    // hol kezdődik a VALÓDI tartalom.
    function jgBodyStart(body){
        let i = 0;
        for(const sor of String(body || "").split("\n")){
            if(sor.trim() === "" || /^>/.test(sor.trim())){ i += sor.length + 1; continue; }
            break;
        }
        return Math.min(i, String(body || "").length);
    }

    function jgIx(nt){
        if(nt._ix) return nt._ix;
        const body = String(nt.body || "");
        return (nt._ix = {
            nb: jgNormMap(body),
            nc: jgNormMap(String(nt.title || "")),
            // A jelöléseket AZONOS HOSSZÚ szóközre cseréljük: az előnézet így
            // tiszta lesz, a találat-pozíciók viszont érvényben maradnak.
            disp: body.replace(/[#*`~|>]/g, " "),
            start: jgBodyStart(body),
            // A "date" csak akkor valódi, ha a jegyzetből jön. Tartalékként a
            // létrehozás ideje áll a rendezéshez, de dátumként NEM mutatjuk:
            // importált jegyzetnél az mindnél ugyanaz az egy pillanat volna.
            date: jgDateOf(nt),
            sort: jgDateOf(nt) || String(nt.created || nt.updated || "").slice(0, 10),
            okt: jgOktOf(nt),
            meta: jgNorm([...(nt.tags || []), ...jgOktOf(nt)].join(" ")),
            ...jgOsztaly(nt),
        });
    }

    // ===================== GYŰJTEMÉNYEK ÉS EMBEREK =====================
    // A címkesor egy 50+ elemes falban keverte a jegyzet TÍPUSÁT ("Kifizető
    // Training", "Oktatás") és a RÉSZTVEVŐKET ("Seres Áron"). Itt szétválnak:
    // a típus-címkék családokba (gyűjtemény) kerülnek, a nevek az Emberek közé.
    // [kulcs, név az oldalsávban, rövid név a címkén, szín, felismerő minta]
    const JG_CSAL = [
        ["training", "Training", "Training", "#16a34a", /trai?ni?ng/],
        ["oktatas", "Oktatás", "Oktatás", "#7c3aed", /oktatas|kepzes|eloadas|tananyag/],
        ["szem", "Szemináriumok, rendezvények", "Szeminárium", "#ea580c", /szeminar|rendezveny|konferencia|negyedeves|\bnap\b|\bday\b|gala|tabor|kick.?off|workshop|webinar/],
        ["meeting", "Meetingek", "Meeting", "#0891b2", /meeting|megbeszeles|vezetosegi|csapat/],
        ["ugyfel", "Ügyfél-jegyzetek", "Ügyfél", "#db2777", /ugyfel/],
        ["egyeb", "Egyéb", "Egyéb", "#64748b", null],
    ];
    // Két-négy nagybetűs szó névnek számít – kivéve, ha ezek közül van benne valami.
    const JG_NEM_NEV = /kiemelt|jegyzet|egyeb|fontos|otlet|konyv|olvasas|video|podcast|terv|osszefoglalo|tema|tipp|strategia|motivacio|ertekesites|toborzas|termek|biztositas|befektetes|nyugdij|megtakaritas|felepito|kifizeto|\bvip\b|\balap\b/;
    const jgTipusTar = new Map();
    function jgTagTip(t){   // → "ember", vagy a család kulcsa
        if(jgTipusTar.has(t)) return jgTipusTar.get(t);
        const n = jgNorm(t);
        let tip = (JG_CSAL.find(c => c[4] && c[4].test(n)) || [])[0];
        if(!tip){
            const sz = String(t).trim().split(/\s+/);
            const nev = !/\d/.test(t) && !JG_NEM_NEV.test(n) && sz.length >= 2 && sz.length <= 4
                && sz.every(w => /^\p{Lu}/u.test(w) || /^(de|von|van|dr\.?|ifj\.?|id\.?)$/i.test(w));
            tip = nev ? "ember" : "egyeb";
        }
        jgTipusTar.set(t, tip);
        return tip;
    }
    function jgOsztaly(nt){
        const tags = nt.tags || [];
        const kat = tags.filter(t => jgTagTip(t) !== "ember");
        // a kézzel megadott jegyzettípus felülírja a címkékből kitalált gyűjteményt
        const csal = nt.tipus && JG_CSAL.some(c => c[0] === nt.tipus) ? [nt.tipus] : [...new Set(kat.map(jgTagTip))];
        // alkategória: kézzel megadva a jegyzetnél (a gyűjteményen belül szűrhető, mint a gyűjtemény címkéi)
        const alkat = typeof nt.alkat === "string" ? nt.alkat.trim() : "";
        return { kat, alkat, csal: csal.length ? csal : ["egyeb"],
                 emb: [...new Set([...jgOktOf(nt), ...tags.filter(t => jgTagTip(t) === "ember")])] };
    }
    const jgCsal = k => JG_CSAL.find(c => c[0] === k) || JG_CSAL[JG_CSAL.length - 1];
    const jgA = s => escM(s).replace(/"/g, "&quot;");
    const jgMonogram = n => String(n).trim().split(/\s+/).filter(w => /^\p{L}/u.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join("");
    const JG_HO = ["január","február","március","április","május","június","július","augusztus","szeptember","október","november","december"];
    const JG_HO_R = ["jan","feb","márc","ápr","máj","jún","júl","aug","szept","okt","nov","dec"];
    const jgDatumHosszu = d => d ? `${d.slice(0, 4)}. ${JG_HO[+d.slice(5, 7) - 1]} ${+d.slice(8, 10)}.` : "";
    // A cím elején álló dátum ("2025.01.18 - …") a lista dátum-blokkjában már látszik.
    const jgCimElo = t => (String(t || "").match(/^\s*\d{4}[.\-\/]\d{1,2}[.\-\/]\d{1,2}\.?\s*(?:[-–—:|]\s*)?/) || [""])[0].length;
    const jgDirty2 = nt => { if(nt) delete nt._ix; };

    function jgRanges(nm, ts){
        const r = [];
        for(const t of ts){
            let i = nm.out.indexOf(t);
            while(i !== -1){
                r.push([nm.map[i], (nm.map[i + t.length - 1] ?? nm.map[nm.map.length - 1]) + 1]);
                i = nm.out.indexOf(t, i + t.length);
            }
        }
        r.sort((a, b) => a[0] - b[0]);
        const ki = [];
        for(const x of r){ const v = ki[ki.length - 1]; if(v && x[0] <= v[1]) v[1] = Math.max(v[1], x[1]); else ki.push(x.slice()); }
        return ki;
    }
    function jgMark(text, rs, tol, ig){
        let h = "", p = tol;
        for(const [a, b] of rs){
            if(b <= tol || a >= ig) continue;
            const s = Math.max(a, tol), e = Math.min(b, ig);
            h += escM(text.slice(p, s)) + "<mark>" + escM(text.slice(s, e)) + "</mark>";
            p = e;
        }
        return h + escM(text.slice(p, ig));
    }
    // A címben és a címkében talált egyezés előrébb sorol, hogy a "Toborzás"
    // című jegyzet megelőzze azt, amelyik csak megemlíti.
    function jgScore(nt, ts){
        const ix = jgIx(nt);
        let pont = 0, db = 0;
        for(const t of ts){
            let van = false;
            if(ix.nc.out.includes(t)){ pont += 40; van = true; }
            if(ix.meta.includes(t)){ pont += 18; van = true; }
            let i = ix.nb.out.indexOf(t), n = 0;
            while(i !== -1 && n < 60){ n++; i = ix.nb.out.indexOf(t, i + t.length); }
            if(n){ pont += 6 + Math.min(n, 12); db += n; van = true; }
            if(!van) return null;
        }
        return { pont, db };
    }
    // Részlet a találat köré vágva, szóhatárra igazítva.
    function jgContext(nt, ts){
        const ix = jgIx(nt), d = ix.disp;
        const sima = (a, b) => escM(d.slice(a, b).replace(/\s+/g, " ").trim());
        if(!ts.length) return sima(ix.start, ix.start + 150) + (d.length > ix.start + 150 ? " …" : "");
        const rs = jgRanges(ix.nb, ts);
        if(!rs.length) return sima(ix.start, ix.start + 150);
        // A jegyzet tetején álló Notion-metaadat már külön sorban látszik, ezért
        // a részletet a VALÓDI tartalomtól kezdjük. Ha a szó csak a metaadatban
        // van (pl. az oktató neve), marad az első előfordulás.
        const r0 = rs.find(r => r[0] >= ix.start) || rs[0];
        let tol = Math.max(r0[0] >= ix.start ? ix.start : 0, r0[0] - 60), ig = Math.min(d.length, r0[0] + 160);
        if(tol > 0){ const sz = d.indexOf(" ", tol); if(sz !== -1 && sz < tol + 25) tol = sz + 1; }
        if(ig < d.length){ const sz = d.lastIndexOf(" ", ig); if(sz > ig - 25) ig = sz; }
        return (tol > 0 ? "… " : "")
             + jgMark(d, rs, tol, ig).replace(/\n+/g, " · ").replace(/\s{2,}/g, " ")
             + (ig < d.length ? " …" : "");
    }
    const jgTitleHtml = (nt, ts, vag) => {
        const t = nt.title || "(névtelen jegyzet)";
        let tol = vag ? jgCimElo(t) : 0; if(tol >= t.length) tol = 0;
        return ts.length ? jgMark(t, jgRanges(jgIx(nt).nc, ts), tol, t.length) : escM(t.slice(tol));
    };
    const jgDateHu = d => d ? d.split("-").join(". ") + "." : "—";

    // A szűrők és a keresés eredménye – a nézetek ebből dolgoznak.
    function jgMatched(){
        const ts = jgTerms(jgSearch);
        let sor = jgNotes.filter(nt => jgAtmegy(nt));
        if(!ts.length)
            return sor.map(nt => ({ nt, db: 0 }))
                      .sort((a, b) => jgIx(b.nt).date.localeCompare(jgIx(a.nt).date)
                                   || jgIx(b.nt).sort.localeCompare(jgIx(a.nt).sort));
        const ki = [];
        for(const nt of sor){ const s = jgScore(nt, ts); if(s) ki.push({ nt, db: s.db, pont: s.pont }); }
        return ki.sort((a, b) => b.pont - a.pont || jgIx(b.nt).date.localeCompare(jgIx(a.nt).date));
    }
    // Átmegy-e a jegyzet a szűrőkön. A "kihagy" szűrőt nem nézzük: az oldalsáv
    // számai így azt mutatják, hány jegyzet lesz, ha AZT a szűrőt átállítod.
    function jgAtmegy(nt, kihagy){
        const ix = jgIx(nt);
        if(kihagy !== "kat" && jgKat && !ix.csal.includes(jgKat)) return false;
        if(kihagy !== "kat" && jgTag && !(nt.tags || []).includes(jgTag) && ix.alkat !== jgTag) return false;
        if(kihagy !== "ev" && jgEv && ix.date.slice(0, 4) !== jgEv) return false;
        if(kihagy !== "emb" && jgEmber && !ix.emb.includes(jgEmber)) return false;
        return true;
    }
    function jgFazis(){
        const kat = new Map(), tagDb = new Map(), emb = new Map(), alDb = new Map(), novel = (m, k) => m.set(k, (m.get(k) || 0) + 1);
        let osszes = 0;
        for(const nt of jgNotes){
            const ix = jgIx(nt);
            if(jgAtmegy(nt, "kat")){ osszes++; ix.csal.forEach(k => novel(kat, k)); ix.kat.forEach(t => novel(tagDb, t));
                // gyűjteményenkénti alkategóriák: a gyűjtemény címkéi + a kézzel megadott alkategória
                const volt = new Set();
                const ad = (k, t) => { if(volt.has(k + "|" + t)) return; volt.add(k + "|" + t); if(!alDb.has(k)) alDb.set(k, new Map()); novel(alDb.get(k), t); };
                ix.kat.forEach(t => ad(jgTagTip(t), t));
                if(ix.alkat) ix.csal.forEach(k => ad(k, ix.alkat));
            }
            if(jgAtmegy(nt, "emb")) ix.emb.forEach(e => novel(emb, e));
        }
        const rend = m => [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "hu"));
        return { osszes, kat, tagok: rend(tagDb), emb: rend(emb), alok: k => rend(alDb.get(k) || new Map()) };
    }
    // Egy gyűjtemény alkategória-javaslatai az összes jegyzetből (a szerkesztő mezőjéhez).
    function jgAlJavaslat(k){
        const s = new Set();
        for(const nt of jgNotes){ const ix = jgIx(nt);
            ix.kat.forEach(t => { if(jgTagTip(t) === k) s.add(t); });
            if(ix.alkat && ix.csal.includes(k)) s.add(ix.alkat); }
        return [...s].sort((a, b) => a.localeCompare(b, "hu"));
    }
    // Csoportosítás. A címke és az oktató TÖBBÉRTÉKŰ: az ilyen jegyzet minden
    // csoportjában megjelenik – ez szándékos, egy "Oktatás + Kiemelt" jegyzetet
    // mindkét helyen keresne az ember. Az üres eset külön csoport, a lista végén.
    const JG_GROUPS = [["", "Hónapok szerint"], ["ev", "Évek szerint"], ["tag", "Gyűjtemények szerint"], ["okt", "Emberek szerint"]];
    const JG_NINCS = { ev: "Dátum nélkül", tag: "Egyéb", okt: "Nincs megadva" };
    function jgGroupsOf(list){
        if(!jgGroup) return [{ cim: "", items: list }];
        const map = new Map();
        const be = (k, x) => { if(!map.has(k)) map.set(k, []); map.get(k).push(x); };
        for(const x of list){
            const ix = jgIx(x.nt);
            const kulcsok = jgGroup === "ev"  ? [ix.date.slice(0, 4)]
                          : jgGroup === "tag" ? ix.csal.map(k => jgCsal(k)[1])
                          : ix.emb;
            const tiszta = kulcsok.filter(Boolean);
            if(tiszta.length) tiszta.forEach(k => be(k, x)); else be(JG_NINCS[jgGroup], x);
        }
        const ures = JG_NINCS[jgGroup];
        return [...map.entries()].map(([cim, items]) => ({ cim, items })).sort((a, b) => {
            if(a.cim === ures) return 1;
            if(b.cim === ures) return -1;
            if(jgGroup === "tag") return JG_CSAL.findIndex(c => c[1] === a.cim) - JG_CSAL.findIndex(c => c[1] === b.cim);
            return jgGroup === "ev" ? b.cim.localeCompare(a.cim) : a.cim.localeCompare(b.cim, "hu");
        });
    }

    // Az évszűrő csak azokra szűr, amiknek VAN valódi dátuma.
    function jgYears(){
        return [...new Set(jgNotes.map(nt => jgIx(nt).date.slice(0, 4)).filter(Boolean))].sort().reverse();
    }

    window.sfShowJegyzetek = async function(){
        const host = document.getElementById("jegyzetekBody"); if(!host) return;
        if(!isConfigured){
            host.innerHTML = `<div class="card"><div class="card-body jg-none">A Google bejelentkezés még nincs beállítva, ezért a jegyzetek nem menthetők.</div></div>`;
            return;
        }
        if(!jgLoaded){
            host.innerHTML = `<div class="card"><div class="card-body jg-none">Jegyzetek betöltése…</div></div>`;
            jgMind = await getNotes(jgOwner());
            jgLoaded = true;
            jgAlkatAtrak();
            jgSzur();
        }
        renderJegyzetek();
    };
    // Egységesítés: ha egy jegyzet címkéje megegyezik egy már létező alkategóriával
    // (bármelyik jegyzetnél kézzel megadott alkat), akkor átkerül az alkategóriába,
    // és kikerül a címkék közül. Ami nem egyezik, ahhoz nem nyúlunk.
    function jgAlkatAtrak(){
        if(!Array.isArray(jgMind)) return;
        const alok = new Map();   // normalizált → leggyakoribb írásmód
        const db = new Map();
        for(const nt of jgMind){
            const a = typeof nt.alkat === "string" ? nt.alkat.trim() : "";
            if(!a) continue;
            db.set(a, (db.get(a) || 0) + 1);
            const n = jgNorm(a), r = alok.get(n);
            if(!r || db.get(a) > db.get(r)) alok.set(n, a);
        }
        if(!alok.size) return;
        for(const nt of jgMind){
            const tags = Array.isArray(nt.tags) ? nt.tags : [];
            if(!tags.length) continue;
            let alkat = typeof nt.alkat === "string" ? nt.alkat.trim() : "";
            let marad = tags;
            if(alkat){
                // már van alkategóriája: csak a vele azonos címkét vesszük ki
                const n = jgNorm(alkat);
                marad = tags.filter(t => jgNorm(t) !== n);
            } else {
                const t = tags.find(x => alok.has(jgNorm(x)));
                if(!t) continue;
                alkat = alok.get(jgNorm(t));
                marad = tags.filter(x => x !== t);
            }
            if(marad.length === tags.length && alkat === nt.alkat) continue;
            nt.tags = marad; nt.alkat = alkat; jgDirty2(nt);
            saveNote(nt.id, { tags: marad, alkat, ownerUid: nt.ownerUid })
                .catch(e => console.warn("Alkategória-áthelyezés mentése nem sikerült:", e));
        }
    }

    function renderJegyzetek(){
        const host = document.getElementById("jegyzetekBody"); if(!host) return;
        // két nézet gépen: Lista (balra a lista, jobbra a szerkesztő) és Táblázat (rendezhető oszlopok); telefonon csak a lista
        if(jgMobil() || jgView !== "tabla") jgView = "kereso";
        const list = jgMatched();
        // széles képernyőn a Lista nézetben mindig van nyitott jegyzet (az első a listából), szerkesztő módban
        if(!jgMobil() && jgView !== "tabla" && list.length && !(jgOpenId && jgById(jgOpenId))){ jgOpenId = list[0].nt.id; jgEditing = true; }
        const open = jgOpenId ? jgById(jgOpenId) : null;
        document.body.classList.toggle("jg-mlap-on", !!(open && jgMobil()));
        const kb = document.getElementById("mbKereso");
        if(kb){ kb.hidden = false; const ny = jgKerNyit || !!jgSearch.trim(); kb.classList.toggle("on", ny); kb.setAttribute("aria-expanded", String(ny)); kb.setAttribute("aria-label", ny ? "Keresés bezárása" : "Keresés"); }
        // Telefonon a megnyitott jegyzet a lista HELYÉN, teljes képernyőn jelenik meg
        // (nem a lista alatt, ahova le kellene görgetni); a "vissza" a listára visz.
        if(open && jgMobil()){
            host.innerHTML = `<div class="jg-mlap"><div class="jg-mlap-fej"><button type="button" class="jg-mvissza" id="jgBack" aria-label="Vissza a jegyzetekhez">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>Jegyzetek</button><span class="grow"></span></div>
                <div class="card"><div class="card-body">${jgDetailHtml(open)}</div></div></div>`;
            wireJegyzetek();
            jgLoadImages(host.querySelector(".jg-view"));
            return;
        }
        // Ha az olvasás elhasalt, azt MEG KELL MONDANI. A jogosultsági hiba
        // ugyanis némán üres listának látszik, és az ember a saját jegyzetét
        // keresi hiába – pont ez történt a task_meta-nál is.
        const hiba = window.sfNotesError || "";
        const f = jgFazis();
        const jogHiba = /permission|insufficient/i.test(hiba);
        host.innerHTML = `
        ${hiba ? `<div class="card jg-err"><div class="card-body">
            <b>A jegyzeteket nem sikerült betölteni.</b>
            ${jogHiba
                ? `A szerver visszautasította az olvasást. Ilyenkor a Firestore biztonsági szabályát
                   még közzé kell tenni a Firebase konzolban (Firestore Database → Rules → Publish) –
                   a <code>notes</code> kollekció szabálya enélkül nem létezik, és a mentés is elhasal.`
                : `A hiba: ${escM(hiba)}`}
            <div style="margin-top:10px;"><button class="btn" id="jgRetry">Újra</button></div>
        </div></div>` : ""}
        ${jgToolsHtml(list.length)}
        <div class="jg-lay jg-lay2">
            <div class="jg-fo">
                ${jgSzuroSavHtml(f)}
                ${jgView === "tabla" ? jgTableViewHtml(list, open) : `
                <div class="jg-wrap">
                    <div class="jg-side"><div class="card">${jgListaFejHtml(list.length)}<div class="jg-list" id="jgListBox">${jgListHtml(list)}</div></div></div>
                    <div class="card jg-olvaso"><div class="card-body">${open ? jgDetailHtml(open) : `<div class="jg-none">Válassz egy jegyzetet a listából, vagy hozz létre újat.</div>`}</div></div>
                </div>`}
            </div>
        </div>
        ${(() => { const t = jgView === 'tabla' ? 'tabla' : (jgGroup || 'osszes');
            return sfAlsoHtml({ id: 'jgTobb', cim: 'Jegyzetek nézetei', tobbOn: ['tabla', 'okt'].includes(t),
                bal: [['data-jgalso="osszes"', 'Összes', 'jegyzet', t === 'osszes'], ['data-jgalso="ev"', 'Évek', 'naptar', t === 'ev']],
                jobb: ['data-jgalso="tag"', 'Gyűjtem.', 'cimke', t === 'tag'], plusz: { attr: 'data-jgalsouj', cim: 'Új jegyzet' },
                tobb: [['Nézetek', [['data-jgalso="okt"', 'Emberek', 'ember', 'szerint csoportosítva', t === 'okt']]],
                       ['Behozatal', [['data-jgalsoimp', 'Import', 'import', 'Notion-exportból']]]] }); })()}`;
        wireJegyzetek();
        jgMagassag();
        jgLoadImages(host.querySelector(".jg-view"));
    }
    // Hol kezdődnek az oszlopok – ebből számolja a CSS a képernyőt kitöltő magasságot.
    function jgMagassag(){
        const lay = document.querySelector("#jegyzetekBody .jg-lay"); if(!lay) return;
        const wrap = lay.closest(".page-wrap"), alul = wrap ? parseFloat(getComputedStyle(wrap).paddingBottom) || 0 : 0;
        const fent = Math.max(0, Math.round(lay.getBoundingClientRect().top + window.scrollY + alul));
        lay.style.setProperty("--jg-fent", fent + "px");
        // ami még alatta van (pl. egy alsó sáv), azt is levonjuk, hogy az oldal ne görögjön
        const tobb = document.scrollingElement.scrollHeight - window.innerHeight;
        if(tobb > 0 && tobb < 200) lay.style.setProperty("--jg-fent", (fent + tobb) + "px");
    }
    window.addEventListener("resize", () => { const pg = document.getElementById("page-jegyzetek"); if(pg && !pg.hidden) jgMagassag(); });

    const jgMobil = () => { try { return matchMedia("(max-width:900px)").matches; } catch(e){ return false; } };
    // Telefonon a jegyzet megnyitása előzmény-bejegyzést kap, így a rendszer
    // "vissza" gesztusa / gombja a listára visz, nem az előző oldalra.
    window.addEventListener("popstate", async () => {
        if(!jgOpenId || (history.state && history.state.sfJg)) return;
        const pg = document.getElementById("page-jegyzetek"); if(!pg || pg.hidden) return;
        await jgFlush(); jgOpenId = null; jgEditing = false; renderJegyzetek();
    });
    // A fejléc jobb felső kereső-ikonja (telefonon): lenyitja / bezárja a keresőmezőt.
    document.getElementById("mbKereso")?.addEventListener("click", () => {
        const nyitva = jgKerNyit || !!jgSearch.trim();
        jgKerNyit = !nyitva;
        if(nyitva) jgSearch = "";
        renderJegyzetek();
        if(jgKerNyit){ window.scrollTo(0, 0); const i = document.getElementById("jgSearch"); if(i) i.focus(); }
    });
    const jgElozmeny = id => { if(jgMobil()) try { history.pushState({ sfJg: id }, ""); } catch(e){} };

    // A keresősáv – minden nézet fölött ugyanaz.
    function jgToolsHtml(n){
        const ker = jgSearch.trim();
        return `
        <div class="jg-tools${jgKerNyit || ker ? " ker-nyit" : ""}">
            <div class="jg-fejt"><h2>Jegyzetek</h2><p>${ker ? `<b>${n} találat</b> · ` : ""}${jgNotes.length} jegyzet · ${jgYears().length} év jegyzetei egy helyen</p></div>
            <input type="search" id="jgSearch" placeholder="Keresés a jegyzetekben…" value="${jgA(jgSearch)}">
            <span class="jg-szw"><button type="button" class="btn jg-szgomb${jgSzuroNyit ? " on" : ""}" data-jgszuro aria-expanded="${jgSzuroNyit}" title="Szűrés gyűjtemény, év és ember szerint">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16l-6 7v6l-4 2v-8z"/></svg>Szűrő${jgSzuroDb() ? `<em>${jgSzuroDb()}</em>` : ""}</button>
                ${jgSzuroNyit ? `<div class="jg-szpop" role="dialog" aria-label="Szűrés">${jgOldalHtml(jgFazis())}
                    <div class="jg-szlab">${jgSzuroDb() ? `<button type="button" class="jg-szx" data-jgszurx>Szűrők törlése</button>` : "<span></span>"}<button type="button" class="btn primary" data-jgszuro>${n} jegyzet mutatása</button></div></div>` : ""}</span>
            <div class="sf-seg jg-nezv" role="tablist" aria-label="Nézet"><button type="button" role="tab" class="${jgView === "tabla" ? "" : "on"}" data-jgview="kereso" aria-selected="${jgView !== "tabla"}">Lista</button><button type="button" role="tab" class="${jgView === "tabla" ? "on" : ""}" data-jgview="tabla" aria-selected="${jgView === "tabla"}">Táblázat</button></div>
            <select id="jgGroupSel" title="Csoportosítás">${JG_GROUPS.map(([k, lab]) => `<option value="${k}"${jgGroup === k ? " selected" : ""}>${escM(lab)}</option>`).join("")}</select>
            <button class="btn" id="jgImp" title="Jegyzetek behozása Notion-exportból" style="white-space:nowrap;">Import</button>
            <button class="btn primary" id="jgNew" style="background:var(--blue);color:#fff;border-color:var(--blue);white-space:nowrap;">+ Új jegyzet</button>
        </div>
        <div class="sf-hos jg-mhos"><span class="c">${ker ? 'Találatok' : 'Jegyzeteid'}</span><b>${ker ? n : jgNotes.length}</b>
            <span class="s">${ker ? `${jgNotes.length} jegyzetből` : `${jgYears().length} év jegyzetei`}</span></div>`;
    }

    // Bal oldalsáv (széles képernyőn): gyűjtemények, évek, emberek.
    const JG_EMB_TOP = 8;
    function jgOldalHtml(f){
        const gy = (attr, on, szin, cim, db, al) => `<button type="button" class="jg-gy${on ? " on" : ""}${al ? " al" : ""}" ${attr}>${al ? "" : `<i style="--c:${szin}"></i>`}<span class="n">${escM(cim)}</span><span class="d">${db}</span></button>`;
        let h = gy('data-jgkat=""', !jgKat && !jgTag, "var(--blue)", "Összes jegyzet", f.osszes);
        const csal = JG_CSAL.filter(c => f.kat.get(c[0]));
        if(csal.length){
            h += `<h4>Gyűjtemények</h4>`;
            for(const c of csal){
                h += gy(`data-jgkat="${c[0]}"`, jgKat === c[0] && !jgTag, c[3], c[1], f.kat.get(c[0]));
                // a család címkéi csak a kiválasztott család alatt nyílnak le
                if(jgKat === c[0]) f.alok(c[0])
                    .forEach(([t, db]) => h += gy(`data-jgsub="${jgA(t)}"`, jgTag === t, "", t, db, true));
            }
        }
        const evek = jgYears();
        if(evek.length) h += `<h4>Év</h4><div class="jg-evek">${["", ...evek].map(e =>
            `<button type="button" class="jg-ev${jgEv === e ? " on" : ""}" data-jgev="${e}">${e || "Mind"}</button>`).join("")}</div>`;
        if(f.emb.length){
            h += `<h4>Emberek</h4>
            ${f.emb.length > JG_EMB_TOP ? `<input type="search" class="jg-embker" placeholder="Ember keresése…" value="${jgA(jgEmberKer)}">` : ""}
            <div class="jg-emblista${jgEmberMind ? " mind" : ""}">${f.emb.map(([n, db], i) =>
                `<button type="button" class="jg-em${jgEmber === n ? " on" : ""}${i >= JG_EMB_TOP && jgEmber !== n ? " tobb" : ""}" data-jgemb="${jgA(n)}" data-nn="${jgA(jgNorm(n))}">
                    <b>${escM(jgMonogram(n))}</b><span class="n">${escM(n)}</span><span class="d">${db}</span></button>`).join("")}</div>
            ${f.emb.length > JG_EMB_TOP ? `<button type="button" class="jg-emtobb" data-jgembmind data-tobb="${f.emb.length - JG_EMB_TOP}">${jgEmberMind ? "Kevesebb" : `+ ${f.emb.length - JG_EMB_TOP} további`}</button>` : ""}`;
        }
        return `<nav class="card jg-sb" aria-label="Jegyzetek szűrése">${h}</nav>`;
    }
    // Keskenyebb képernyőn ugyanez gombsorként és lenyíló menükként.
    function jgSzuroSavHtml(f){
        const csal = JG_CSAL.filter(c => f.kat.get(c[0]));
        const evek = jgYears();
        const al = jgKat ? f.alok(jgKat) : [];
        const opt = (v, cim, on) => `<option value="${jgA(v)}"${on ? " selected" : ""}>${escM(cim)}</option>`;
        return `<div class="jg-msz">
            ${csal.length ? `<div class="jg-chips">
                <button type="button" class="jg-chip${!jgKat && !jgTag ? " on" : ""}" data-jgkat="">Összes</button>
                ${csal.map(c => `<button type="button" class="jg-chip${jgKat === c[0] ? " on" : ""}" data-jgkat="${c[0]}" data-mobil="1">${escM(c[2])}</button>`).join("")}
            </div>` : ""}
            <div class="jg-msel">
                ${al.length > 1 ? `<select data-jgsel="sub" aria-label="Címke">${opt("", jgCsal(jgKat)[2] + ": mind", !jgTag)}${al.map(([t, db]) => opt(t, `${t} (${db})`, jgTag === t)).join("")}</select>` : ""}
                ${evek.length ? `<select data-jgsel="ev" aria-label="Év">${opt("", "Év: mind", !jgEv)}${evek.map(e => opt(e, e, jgEv === e)).join("")}</select>` : ""}
                ${f.emb.length ? `<select data-jgsel="emb" aria-label="Ember">${opt("", "Ember: mind", !jgEmber)}${f.emb.map(([n, db]) => opt(n, `${n} (${db})`, jgEmber === n)).join("")}</select>` : ""}
            </div>
        </div>`;
    }
    // A lista kártyájának feje: darabszám és a bekapcsolt szűrők (×-szel törölhetők).
    function jgListaFejHtml(n){
        const akt = [];
        if(jgKat || jgTag) akt.push(["kat", jgTag || jgCsal(jgKat)[1]]);
        if(jgEv) akt.push(["ev", jgEv]);
        if(jgEmber) akt.push(["emb", jgEmber]);
        if(jgSearch.trim()) akt.push(["ker", `„${jgSearch.trim()}”`]);
        return `<div class="jg-lfej">
            <span class="jg-count"><b>${n}</b> ${jgSearch.trim() ? "találat" : "jegyzet"}</span>
            ${akt.map(([k, cim]) => `<button type="button" class="jg-aktiv" data-jgtorol="${k}" title="Szűrő törlése">${escM(cim)}<span aria-hidden="true">×</span></button>`).join("")}
            ${akt.length > 1 ? `<button class="jg-clear" id="jgClear">Mind törlése</button>` : ""}
        </div>`;
    }

    // A) Kereső: a találat KÖRNYEZETÉVEL és a találatszámmal.
    function jgListHtml(list){
        if(!list.length) return `<div class="jg-empty">${jgNotes.length ? "Nincs találat." : "Még nincs jegyzeted. Kezdd az „+ Új jegyzet” gombbal, vagy az „Import” gombbal hozd át a Notion-jegyzeteidet."}</div>`;
        // Alapból hónapok szerint tagolva (kereséskor a relevancia-sorrend marad).
        if(!jgGroup && !jgTerms(jgSearch).length){
            const ho = new Map();
            for(const x of list){ const d = jgIx(x.nt).date, k = d ? d.slice(0, 7) : ""; if(!ho.has(k)) ho.set(k, []); ho.get(k).push(x); }
            return [...ho.entries()].map(([k, items]) =>
                `<div class="jg-ho">${k ? `${k.slice(0, 4)} · ${JG_HO[+k.slice(5, 7) - 1]}` : "Dátum nélkül"}</div>${jgItemsHtml(items)}`).join("");
        }
        if(jgGroup) return jgGroupsOf(list).map(g => `
            <details class="jg-grp"${jgClosed.has(g.cim) ? "" : " open"} data-jggrp="${escM(g.cim)}">
                <summary>${escM(g.cim)}<span>${g.items.length}</span></summary>
                ${jgItemsHtml(g.items)}
            </details>`).join("");
        return jgItemsHtml(list);
    }
    function jgItemsHtml(list){
        const ts = jgTerms(jgSearch);
        return list.map(({ nt, db }) => {
            const ix = jgIx(nt), cs = jgCsal(ix.csal[0]);
            const emb = ix.emb.length > 3 ? escM(ix.emb.slice(0, 2).join(", ")) + ` +${ix.emb.length - 2}` : escM(ix.emb.join(", "));
            return `<button type="button" class="jg-li${nt.id === jgOpenId ? " on" : ""}" data-jgopen="${jgA(nt.id)}">
                <span class="jg-nap${ix.date ? "" : " nincs"}">${ix.date ? `<b>${ix.date.slice(8, 10)}</b><small>${JG_HO_R[+ix.date.slice(5, 7) - 1]}</small>` : "<b>–</b>"}</span>
                <span class="jg-lt">
                    <span class="jg-lc"><span class="t">${jgTitleHtml(nt, ts, true)}</span>${db ? `<span class="jg-n">${db}</span>` : ""}</span>
                    ${ix.kat.length || nt.tipus || ix.alkat || emb ? `<span class="jg-le">${ix.kat.length || nt.tipus || ix.alkat ? `<span class="jg-pill2" style="--c:${cs[3]}">${escM(ix.alkat || cs[2])}</span>` : ""}${emb ? `<span class="jg-leemb">${emb}</span>` : ""}</span>` : ""}
                    ${ts.length ? `<span class="jg-lk">${jgContext(nt, ts) || ""}</span>` : ""}
                </span>
            </button>`;
        }).join("");
    }

    // B) Táblázat: rendezhető oszlopok. Megnyitáskor a teljes szélességű adatlap
    // lép a helyére – a táblázat mellé nem férne el olvashatóan.
    function jgTableViewHtml(list, open){
        // ugyanaz a kártya, mint a lista nézet olvasója: a fejléc és az eszköztár áll, csak a szöveg görget
        if(open) return `<div class="card jg-olvaso"><div class="card-body">
            <button class="btn jg-back" id="jgBack">← Vissza a listához</button>${jgDetailHtml(open)}</div></div>`;
        const ts = jgTerms(jgSearch);
        const kulcs = nt => jgSort.mezo === "d" ? jgIx(nt).date
                          : jgSort.mezo === "c" ? jgNorm(nt.title)
                          : jgSort.mezo === "o" ? jgNorm(jgIx(nt).okt.join(" "))
                          : jgSort.mezo === "k" ? jgNorm(jgCsal(jgIx(nt).csal[0])[1] + " " + jgIx(nt).alkat)
                          : jgSort.mezo === "a" ? (jgIx(nt).alkat ? jgNorm(jgIx(nt).alkat) : "￿")
                          : jgNorm((nt.tags || []).join(" "));
        const rendez = sor => sor.slice().sort((a, b) =>
            String(kulcs(a.nt)).localeCompare(String(kulcs(b.nt)), "hu") * jgSort.irany);
        const fej = (m, cim) => `<th><button data-jgsort="${m}">${cim}${jgSort.mezo === m ? `<span class="jg-ar">${jgSort.irany < 0 ? "▼" : "▲"}</span>` : ""}</button></th>`;
        const sorHtml = ({ nt }) => {
            const ix = jgIx(nt);
            return `<tr data-jgopen="${escM(nt.id)}">
                <td class="jg-td-d">${escM(jgDateHu(ix.date))}</td>
                <td class="jg-td-c">${jgTitleHtml(nt, ts)}</td>
                <td>${(() => { const cs = jgCsal(ix.csal[0]); return `<span class="jg-pill2" style="--c:${cs[3]}">${escM(cs[2])}</span>`; })()}</td>
                <td class="jg-td-alk">${ix.alkat ? escM(ix.alkat) : "<span class=\"jg-td-d\">—</span>"}</td>
                <td>${escM(ix.okt.join(", ")) || "<span class=\"jg-td-d\">—</span>"}</td>
                <td>${(nt.tags || []).map(t => `<span class="jg-pill">${escM(t)}</span>`).join("") || "<span class=\"jg-td-d\">—</span>"}</td>
            </tr>`;
        };
        const torzs = !list.length
            ? `<tr><td colspan="6"><div class="jg-empty">Nincs találat.</div></td></tr>`
            : jgGroup
                ? jgGroupsOf(list).map(g =>
                    `<tr class="jg-grow"><td colspan="6">${escM(g.cim)}<span>${g.items.length}</span></td></tr>`
                    + rendez(g.items).map(sorHtml).join("")).join("")
                : rendez(list).map(sorHtml).join("");
        return `<div class="card">${jgListaFejHtml(list.length)}<div class="jg-tbox"><table class="jg-table">
            <thead><tr>${fej("d", "Dátum")}${fej("c", "Cím")}${fej("k", "Kategória")}${fej("a", "Alkategória")}${fej("o", "Előadó")}${fej("t", "Címke")}</tr></thead>
            <tbody>${torzs}</tbody>
        </table></div></div>`;
    }

    function jgDetailHtml(nt){
        const ix = jgIx(nt), body = String(nt.body || "");
        // A Notion-import metaadata (Date, Oktató, Type…) idézetként áll a jegyzet
        // elején. Olvasáskor ezt a fejléc mutatja, a nyers sorok lenyithatók.
        const metaVeg = jgBodyStart(body);
        const vanMeta = !jgEditing && metaVeg > 0 && /^>\s*\*\*[^*\n]+:\*\*/m.test(body.slice(0, metaVeg));
        const resz = ix.emb.filter(e => !ix.okt.includes(e));
        // a kézzel megadott típus elöl, ha a címkék között nincs ilyen családú
        const tipPill = nt.tipus && !ix.kat.some(t => jgTagTip(t) === nt.tipus) ? `<span class="jg-pill2" style="--c:${jgCsal(nt.tipus)[3]}">${escM(jgCsal(nt.tipus)[2])}</span>` : "";
        // előadó-javaslatok: akik már előadóként szerepelnek valamelyik jegyzetben
        const eloadok = [...new Set(jgNotes.flatMap(x => jgIx(x).okt))].sort((a, b) => a.localeCompare(b, "hu"));
        return `<div class="jg-rfej">
            ${!jgEditing && (ix.kat.length || tipPill || ix.alkat) ? `<div class="jg-rpills">${tipPill}${ix.alkat && !ix.kat.includes(ix.alkat) ? `<span class="jg-pill2" style="--c:${jgCsal(ix.csal[0])[3]}">${escM(ix.alkat)}</span>` : ""}${ix.kat.map(t => `<span class="jg-pill2" style="--c:${jgCsal(jgTagTip(t))[3]}">${escM(t)}</span>`).join("")}</div>` : ""}
            <div class="jg-head">
                <input type="text" class="jg-title" id="jgTitle" value="${jgA(nt.title || "")}" placeholder="A jegyzet címe">
                <button class="btn" id="jgToggle">${jgEditing ? "Megnézem" : "Szerkesztem"}</button>
            </div>
            ${!jgEditing && (ix.date || ix.okt.length) ? `<div class="jg-rmeta">${ix.date ? `<span><b>${escM(jgDatumHosszu(ix.date))}</b></span>` : ""}${ix.okt.length ? `<span>Előadó: <b>${escM(ix.okt.join(", "))}</b></span>` : ""}</div>` : ""}
            ${!jgEditing && resz.length ? `<div class="jg-resz">${resz.map(e => `<button type="button" class="jg-rem" data-jgembset="${jgA(e)}" title="${jgA(e)} összes jegyzete"><b>${escM(jgMonogram(e))}</b>${escM(e)}</button>`).join("")}</div>` : ""}
            </div>
            ${jgEditing ? `<div class="jg-adatsor">
                <label title="Milyen jegyzet?"><span>Típus</span><select id="jgTipus"><option value="">– Nincs megadva –</option>${JG_CSAL.map(c => `<option value="${c[0]}"${nt.tipus === c[0] ? " selected" : ""}>${escM(c[1])}</option>`).join("")}</select></label>
                <label title="A gyűjteményen belüli alkategória – a Szűrőben a gyűjtemény alatt jelenik meg"><span>Alkategória</span><input type="text" id="jgAlkat" list="jgAlkatLista" value="${jgA(ix.alkat)}" placeholder="pl. Kifizető Training" autocomplete="off" maxlength="80"></label>
                <datalist id="jgAlkatLista">${jgAlJavaslat(nt.tipus || ix.csal[0]).map(e => `<option value="${jgA(e)}"></option>`).join("")}</datalist>
                <label><span>Előadó</span><input type="text" id="jgEloado" list="jgEloadoLista" value="${jgA(ix.okt.join(", "))}" placeholder="Ki tartotta?" autocomplete="off"></label>
                <label><span>Címkék</span><input type="text" id="jgTags" value="${escM((nt.tags||[]).join(", "))}" placeholder="pl. ügyfél, ötlet, képzés"></label>
                ${ix.date ? `<span class="jg-adatdat" title="A jegyzet dátuma">${escM(jgDatumHosszu(ix.date))}</span>` : ""}
                <datalist id="jgEloadoLista">${eloadok.map(e => `<option value="${jgA(e)}"></option>`).join("")}</datalist></div>
            ${jgEszkoztarHtml()}
            ${jgNyers ? `<textarea class="jg-body" id="jgBody" placeholder="Írd ide… Formázás: # címsor, **félkövér**, - lista, - [ ] teendő, > idézet, [link](cím)">${escM(nt.body || "")}</textarea>`
                : `<div class="jg-view jg-rte" id="jgRte" contenteditable="true" role="textbox" aria-multiline="true" aria-label="A jegyzet szövege" data-ures="Írd ide a jegyzetet…">${mdToHtml(nt.body || "")}</div>`}
            <input type="file" accept="image/*" multiple hidden id="jgKepF">`
            : `<div class="jg-view" id="jgView">${mdToHtml(vanMeta ? body.slice(metaVeg) : body) || '<p style="color:var(--muted);">Ez a jegyzet még üres.</p>'}</div>
            ${vanMeta ? `<details class="jg-nmeta"><summary>Notion-adatok</summary>${mdToHtml(body.slice(0, metaVeg))}</details>` : ""}`}
            <div class="jg-meta">
                <span id="jgState">${jgDirty ? "Mentés…" : "Mentve"}</span>
                <span>Módosítva: ${escM(jgDateLabel(nt.updated))}</span>
                <span class="grow"></span>
                <button class="btn" id="jgTer" title="A jegyzet átkerül a másik részbe, és ott látszik">${jgTerje(nt) === "priv" ? "Áthelyezés az OVB-részbe" : "Áthelyezés a privát részbe"}</button>
                <button class="btn" id="jgDel" style="color:var(--red);border-color:#f6c9c5;">Törlés</button>
            </div>`;
    }

    // ===================== FORMÁZÓ SZERKESZTŐ =====================
    // A jegyzet Markdownként tárolódik (kereső, Notion-import, könyv-jegyzetek
    // mind erre épülnek). A szerkesztő a mdToHtml() kimenetét szerkeszti
    // (contenteditable), és minden változáskor visszaalakítja Markdownná.
    let jgNyers = false, jgRteRange = null, jgKepTolt = 0;
    const JG_TB = [
        ["p", "Normál szöveg", "<b class='t'>Aa</b>"], ["h1", "Címsor 1", "<b class='t'>H1</b>"], ["h2", "Címsor 2", "<b class='t'>H2</b>"], ["h3", "Címsor 3", "<b class='t'>H3</b>"], ["|"],
        ["b", "Félkövér", "<b class='t'>B</b>"], ["i", "Dőlt", "<i class='t' style='font-family:Georgia,serif'>I</i>"], ["s", "Áthúzott", "<s class='t'>S</s>"], ["|"],
        ["ul", "Felsorolás", '<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/></svg>'],
        ["ol", "Számozott lista", '<svg viewBox="0 0 24 24"><path d="M10 6h10M10 12h10M10 18h10M4 5l1.5-1v5M3.5 13.5c.4-1 2.6-1 2.5.4 0 .9-2.5 1.8-2.5 3.1h2.7"/></svg>'],
        ["todo", "Teendőlista", '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="6" height="6" rx="1.5"/><path d="m4.5 16 1.5 1.5 3-3M12 7h9M12 16h9"/></svg>'],
        ["q", "Idézet", '<svg viewBox="0 0 24 24"><path d="M5 5v14M10 8h9M10 12h9M10 16h6"/></svg>'], ["|"],
        ["link", "Link", '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>'],
        ["kep", "Kép beszúrása", '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-9 9"/></svg>'],
        ["hr", "Elválasztó vonal", '<svg viewBox="0 0 24 24"><path d="M3 12h18"/></svg>'], ["|"],
        ["undo", "Visszavonás", '<svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>'],
        ["redo", "Újra", '<svg viewBox="0 0 24 24"><path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/></svg>'],
    ];
    function jgEszkoztarHtml(){
        return `<div class="jg-tb" role="toolbar" aria-label="Formázás">${jgNyers ? "" : JG_TB.map(([k, cim, ik]) => k === "|" ? '<span class="jg-tb-v"></span>'
                : `<button type="button" data-jgtb="${k}" title="${cim}" aria-label="${cim}">${ik}</button>`).join("")}
            <span class="grow"></span><button type="button" class="jg-tb-md${jgNyers ? " on" : ""}" data-jgtb="nyers" title="${jgNyers ? "Vissza a formázott szerkesztőhöz" : "Markdown-forrás szerkesztése"}">${jgNyers ? "Formázott" : "Markdown"}</button></div>`;
    }
    const JG_BLOKK = /^(P|DIV|H[1-6]|UL|OL|LI|BLOCKQUOTE|PRE|HR|TABLE|THEAD|TBODY|TR|SECTION|ARTICLE|HEADER|FOOTER|FIGURE|ASIDE|NAV)$/;
    // HTML → Markdown (a szerkesztő tartalmából, és a beillesztett formázott szövegből)
    function jgHtmlMd(root){
        const ki = [];
        const wrap = (x, m) => { const r = x.match(/^(\s*)([\s\S]*?)(\s*)$/); return r[2] ? r[1] + m + r[2] + m + r[3] : x; };
        const imgMd = el => {
            const alt = String(el.getAttribute("alt") || "").replace(/[\[\]\n]/g, "");
            // a beállított méret és igazítás a cím végére kerül: #kep-<szélesség %>-<bal|kozep|jobb>
            const w = parseInt((el.dataset && el.dataset.w) || "", 10) || 0, a = (el.dataset && el.dataset.a) || "";
            const jel = w || (a && a !== "bal") ? `#kep-${w}-${a || "bal"}` : "";
            if(el.dataset && el.dataset.noteimg) return `![${alt}](noteimg:${el.dataset.noteimg}${jel})`;
            const src = String(el.getAttribute("src") || "");
            return /^https?:\/\//i.test(src) ? `![${alt}](${src.replace(/\)/g, "%29").replace(/\s/g, "%20")}${jel})` : "";
        };
        function inl(n){
            if(n.nodeType === 3) return n.nodeValue.replace(/\u00a0/g, " ").replace(/[ \t\r\n]+/g, " ");
            if(n.nodeType !== 1) return "";
            const t = n.tagName;
            if(t === "BR") return "\n";
            if(t === "IMG") return imgMd(n);
            if(t === "SCRIPT" || t === "STYLE" || n.classList.contains("md-box")) return "";
            const b = [...n.childNodes].map(inl).join("");
            if(t === "B" || t === "STRONG") return wrap(b, "**");
            if(t === "I" || t === "EM") return wrap(b, "*");
            if(t === "S" || t === "STRIKE" || t === "DEL") return wrap(b, "~~");
            if(t === "CODE") return b.trim() ? "`" + b.replace(/`/g, "") + "`" : b;
            if(t === "A"){
                const h = String(n.getAttribute("href") || "");
                if(!/^(https?:|mailto:|tel:)/i.test(h)) return b;
                const tx = b.trim().replace(/[\[\]]/g, "");
                return !tx || tx === h ? h : `[${tx}](${h.replace(/\)/g, "%29").replace(/\s/g, "%20")})`;
            }
            if(t === "SPAN" || t === "FONT"){
                let r = b; const st = n.style || {};
                if(/bold|^[6-9]00$/.test(st.fontWeight || "")) r = wrap(r, "**");
                if(st.fontStyle === "italic") r = wrap(r, "*");
                if(/line-through/.test((st.textDecorationLine || "") + (st.textDecoration || ""))) r = wrap(r, "~~");
                return r;
            }
            if(JG_BLOKK.test(t)) return "\n" + b + "\n";
            return b;
        }
        const sorok = x => x.split("\n").map(y => y.replace(/\s+/g, " ").trim()).filter(Boolean);
        const bekezd = x => sorok(x).forEach(y => ki.push({ k: "p", s: y }));
        function kont(el){
            let buf = [];
            const urit = () => { if(buf.length){ bekezd(buf.map(inl).join("")); buf = []; } };
            for(const c of el.childNodes){
                if(c.nodeType === 1 && JG_BLOKK.test(c.tagName)){ urit(); blk(c); } else buf.push(c);
            }
            urit();
        }
        function blk(n){
            const t = n.tagName;
            if(/^H[1-6]$/.test(t)){ const x = sorok(inl(n)).join(" "); if(x) ki.push({ k: "h", s: "#".repeat(+t[1]) + " " + x }); return; }
            if(t === "HR"){ ki.push({ k: "hr", s: "---" }); return; }
            if(t === "PRE"){ ki.push({ k: "pre", s: "```\n" + n.textContent.replace(/\n$/, "") + "\n```" }); return; }
            if(t === "BLOCKQUOTE"){ const l = sorok([...n.childNodes].map(inl).join("")); if(l.length) ki.push({ k: "q", s: l.map(y => "> " + y).join("\n") }); return; }
            if(t === "UL" || t === "OL"){
                const todo = n.classList.contains("md-todo"); let i = 0;
                for(const li of n.children){
                    if(li.tagName !== "LI"){ blk(li); continue; }
                    const sajat = [...li.childNodes].filter(c => !(c.nodeType === 1 && /^(UL|OL)$/.test(c.tagName)));
                    const x = sorok(sajat.map(inl).join("")).join(" ");
                    const jel = todo ? `- [${li.classList.contains("done") ? "x" : " "}] ` : t === "OL" ? `${++i}. ` : "- ";
                    if(x) ki.push({ k: "li", f: todo ? "todo" : t, s: jel + x });
                    [...li.children].filter(c => /^(UL|OL)$/.test(c.tagName)).forEach(blk);
                }
                return;
            }
            if(t === "TABLE"){
                const rows = [...n.querySelectorAll("tr")].map(tr => [...tr.children].map(c => sorok(inl(c)).join(" ").replace(/\|/g, "/")));
                if(rows.length){
                    const w = Math.max(...rows.map(r => r.length));
                    const sor = r => "| " + Array.from({ length: w }, (_, j) => r[j] || "").join(" | ") + " |";
                    ki.push({ k: "t", s: [sor(rows[0]), "| " + Array(w).fill("---").join(" | ") + " |", ...rows.slice(1).map(sor)].join("\n") });
                }
                return;
            }
            kont(n);
        }
        kont(root);
        let md = "";
        ki.forEach((b, i) => { const e = ki[i - 1]; if(i) md += b.k === "li" && e.k === "li" && b.f === e.f ? "\n" : "\n\n"; md += b.s; });
        return md;
    }
    // Szerkesztés közben a teendő-négyzetet CSS rajzolja (::before), hogy az új sorok is kapjanak.
    function jgRteElokeszit(rte){ rte.querySelectorAll(".md-box").forEach(b => b.remove()); }
    function jgRteValt(){
        const rte = document.getElementById("jgRte"), nt = jgById(jgOpenId); if(!rte || !nt) return;
        rte.classList.toggle("ures", !rte.textContent.trim() && !rte.querySelector("img,hr,li"));
        const md = jgHtmlMd(rte);
        if(md === (nt.body || "")) return;
        nt.body = md; nt.updated = jgNow(); jgDirty2(nt); jgQueueSave();
    }
    const jgEx = (c, v) => { try { document.execCommand(c, false, v); } catch(e){} };
    function jgRteBlokk(rte){
        const sel = getSelection(); if(!sel.rangeCount) return null;
        let n = sel.anchorNode; if(n && n.nodeType === 3) n = n.parentNode;
        while(n && n !== rte && !JG_BLOKK.test(n.tagName)) n = n.parentNode;
        return n && n !== rte ? n : null;
    }
    function jgRteVissza(rte){
        rte.focus();
        if(jgRteRange && rte.contains(jgRteRange.startContainer)){ const sel = getSelection(); sel.removeAllRanges(); sel.addRange(jgRteRange); }
    }
    function jgRteParancs(k, rte){
        jgRteVissza(rte);
        const b = jgRteBlokk(rte), ul = b && b.closest ? b.closest("ul, ol") : null;
        if(/^(p|h1|h2|h3)$/.test(k)) jgEx("formatBlock", `<${k}>`);
        else if(k === "q") jgEx("formatBlock", b && b.closest("blockquote") ? "<p>" : "<blockquote>");
        else if(k === "b") jgEx("bold"); else if(k === "i") jgEx("italic"); else if(k === "s") jgEx("strikeThrough");
        else if(k === "ul"){ if(ul && ul.classList.contains("md-todo")) ul.classList.remove("md-todo"); else jgEx("insertUnorderedList"); }
        else if(k === "ol") jgEx("insertOrderedList");
        else if(k === "todo"){
            if(ul && ul.tagName === "UL"){ ul.classList.toggle("md-todo"); }
            else if(b){
                // saját listát rakunk a bekezdés helyére – az execCommand a szomszédos listába olvasztaná
                const ujUl = document.createElement("ul"); ujUl.className = "md-todo";
                const li = document.createElement("li"); li.innerHTML = b.innerHTML || "<br>"; ujUl.appendChild(li);
                b.replaceWith(ujUl);
                const r = document.createRange(); r.selectNodeContents(li); r.collapse(false);
                const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
            }
        }
        else if(k === "hr") jgEx("insertHorizontalRule");
        else if(k === "undo") jgEx("undo"); else if(k === "redo") jgEx("redo");
        else if(k === "link"){
            const sel = getSelection(), vanSzoveg = sel.rangeCount && !sel.isCollapsed;
            let url = (prompt("A link címe (URL):", "https://") || "").trim();
            if(!url || url === "https://") return;
            if(!/^(https?:|mailto:|tel:)/i.test(url)) url = "https://" + url;
            jgRteVissza(rte);
            if(vanSzoveg) jgEx("createLink", url); else jgEx("insertHTML", `<a href="${escM(url).replace(/"/g, "&quot;")}">${escM(url)}</a>&nbsp;`);
        }
        else if(k === "kep"){ const f = document.getElementById("jgKepF"); if(f) f.click(); return; }
        jgRteValt(); jgTbAllapot(rte);
    }
    function jgTbAllapot(rte){
        const tb = document.querySelector(".jg-tb"); if(!tb || !rte) return;
        const b = jgRteBlokk(rte), tag = b ? b.tagName : "P", ul = b && b.closest ? b.closest("ul, ol") : null;
        const q = c => { try { return document.queryCommandState(c); } catch(e){ return false; } };
        const on = { b: q("bold"), i: q("italic"), s: q("strikeThrough"), h1: tag === "H1", h2: tag === "H2", h3: tag === "H3",
            ul: !!ul && ul.tagName === "UL" && !ul.classList.contains("md-todo"), ol: !!ul && ul.tagName === "OL", todo: !!ul && ul.classList.contains("md-todo"),
            q: !!(b && b.closest && b.closest("blockquote")) };
        tb.querySelectorAll("[data-jgtb]").forEach(x => x.classList.toggle("on", !!on[x.dataset.jgtb]));
    }
    async function jgKepBeszur(fajlok, rte){
        const nt = jgById(jgOpenId); if(!nt) return;
        const st = document.getElementById("jgState");
        for(const f of fajlok){
            if(!/^image\//.test(f.type || "")) continue;
            jgKepTolt++; if(st) st.textContent = "Kép feltöltése…";
            try {
                const k = await sfKepToB64(f, f.name || "kep.jpg");
                const id = await addNoteImage({ ownerUid: nt.ownerUid || jgOwner(), mime: k.mime, data: k.data, nev: k.nev, created: jgNow() });
                const url = `data:${k.mime};base64,${k.data}`; jgImgCache.set(id, url);
                const el = document.getElementById("jgRte");
                if(el && jgOpenId === nt.id){ jgRteVissza(el); jgEx("insertHTML", `<p><img class="jg-img" data-noteimg="${id}" src="${url}" alt=""></p><p><br></p>`); jgRteValt(); }
                else { nt.body = (nt.body ? nt.body + "\n\n" : "") + `![](noteimg:${id})`; nt.updated = jgNow(); jgDirty2(nt); jgDirty = true; jgFlush(); }
            } catch(e){ alert("A kép beszúrása nem sikerült: " + (e.message || e)); }
            jgKepTolt--;
        }
        if(st && !jgKepTolt) st.textContent = jgDirty ? "Mentés…" : "Mentve";
    }
    // Kép a szerkesztőben: kattintásra eszköztár (méret, igazítás, törlés) és a jobb alsó sarokban húzható fogantyú.
    // A beállítás a kép Markdown-címének végére kerül (#kep-50-kozep), így olvasó nézetben is így látszik.
    function jgKepEszk(img, rte){
        document.querySelectorAll(".jg-kepeszk, .jg-kepfog").forEach(x => x.remove());
        document.querySelectorAll("img.jg-kep-on").forEach(x => x.classList.remove("jg-kep-on"));
        if(!img) return;
        img.classList.add("jg-kep-on");
        const KW = [[25, "Kicsi"], [50, "Közepes"], [75, "Nagy"], [100, "Teljes"], [0, "Eredeti"]], KA = [["bal", "Balra"], ["kozep", "Középre"], ["jobb", "Jobbra"]];
        const sz = document.createElement("div"); sz.className = "jg-kepeszk"; sz.setAttribute("role", "toolbar"); sz.setAttribute("aria-label", "Kép beállításai");
        sz.innerHTML = `<span>Méret</span>${KW.map(([v, n]) => `<button type="button" data-kw="${v}">${n}</button>`).join("")}<i></i>
            <span>Igazítás</span>${KA.map(([v, n]) => `<button type="button" data-ka="${v}">${n}</button>`).join("")}<i></i><button type="button" class="del" data-kdel>Törlés</button>`;
        const fog = document.createElement("div"); fog.className = "jg-kepfog"; fog.title = "Húzd a méretezéshez";
        document.body.append(sz, fog);
        const allapot = () => {
            const w = parseInt(img.dataset.w, 10) || 0, a = img.dataset.a || "bal";
            sz.querySelectorAll("[data-kw]").forEach(x => x.classList.toggle("on", +x.dataset.kw === w));
            sz.querySelectorAll("[data-ka]").forEach(x => x.classList.toggle("on", x.dataset.ka === a));
        };
        const allit = (w, a) => {
            if(w != null){ img.dataset.w = w; img.style.width = w ? w + "%" : ""; }
            if(a != null){ img.dataset.a = a; KA.forEach(([k]) => img.classList.toggle("jg-a-" + k, k === a)); }
            if(!img.dataset.a) img.dataset.a = "bal"; if(!img.dataset.w) img.dataset.w = "0";
            allapot();
        };
        const hely = () => {
            if(!img.isConnected || !rte.isConnected){ zar(); return; }
            const r = img.getBoundingClientRect();
            sz.style.left = Math.max(8, Math.min(r.left, innerWidth - sz.offsetWidth - 8)) + "px";
            sz.style.top = (r.top > sz.offsetHeight + 16 ? r.top - sz.offsetHeight - 8 : r.bottom + 8) + "px";
            fog.style.left = (r.right - 8) + "px"; fog.style.top = (r.bottom - 8) + "px";
        };
        const kint = e => { if(!sz.contains(e.target) && e.target !== fog && e.target !== img) zar(); };
        function zar(){ sz.remove(); fog.remove(); img.classList.remove("jg-kep-on");
            rte.removeEventListener("scroll", hely); window.removeEventListener("resize", hely); document.removeEventListener("mousedown", kint, true); }
        sz.addEventListener("mousedown", e => e.preventDefault());
        sz.addEventListener("click", e => {
            const b = e.target.closest("button"); if(!b) return;
            if(b.hasAttribute("data-kdel")){
                const p = img.parentElement; img.remove();
                if(p && p.tagName === "P" && !p.textContent.trim() && !p.querySelector("img")) p.innerHTML = "<br>";
                zar(); jgRteValt(); return;
            }
            if(b.dataset.kw != null) allit(+b.dataset.kw, null);
            if(b.dataset.ka) allit(null, b.dataset.ka);
            jgRteValt(); requestAnimationFrame(hely);
        });
        // húzásos méretezés: a szélesség a szerkesztő szélességének %-a (10–100), 5-ösével
        fog.addEventListener("pointerdown", e => {
            e.preventDefault(); fog.setPointerCapture(e.pointerId);
            const x0 = e.clientX, w0 = img.getBoundingClientRect().width;
            const cs = getComputedStyle(rte), teljes = rte.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
            const mozog = ev => { const pct = Math.max(10, Math.min(100, Math.round((w0 + ev.clientX - x0) / teljes * 20) * 5)); allit(pct, null); hely(); };
            const vege = () => { fog.removeEventListener("pointermove", mozog); fog.removeEventListener("pointerup", vege); fog.removeEventListener("pointercancel", vege); jgRteValt(); };
            fog.addEventListener("pointermove", mozog); fog.addEventListener("pointerup", vege); fog.addEventListener("pointercancel", vege);
        });
        rte.addEventListener("scroll", hely); window.addEventListener("resize", hely);
        setTimeout(() => document.addEventListener("mousedown", kint, true), 0);
        allapot(); hely();
    }
    function jgRteBekot(rte){
        jgKepEszk(null, rte);
        jgRteElokeszit(rte);
        rte.classList.toggle("ures", !rte.textContent.trim() && !rte.querySelector("img,hr,li"));
        jgEx("defaultParagraphSeparator", "p");
        rte.addEventListener("input", e => {
            // Markdown-rövidítések a sor elején: "# ", "## ", "- ", "1. ", "[] ", "> "
            if(e.inputType === "insertText" && e.data === " "){
                const b = jgRteBlokk(rte);
                if(b && /^(P|DIV)$/.test(b.tagName) && !b.closest("li, blockquote")){
                    const m = b.textContent.replace(/\u00a0/g, " ").match(/^(#{1,3}|[-*]|1[.)]|\[ ?\]|>) $/);
                    if(m){
                        b.innerHTML = "<br>"; const r = document.createRange(); r.setStart(b, 0); r.collapse(true); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
                        const j = m[1]; jgRteRange = r;
                        jgRteParancs(j[0] === "#" ? "h" + j.length : j === "-" || j === "*" ? "ul" : j[0] === "1" ? "ol" : j === ">" ? "q" : "todo", rte);
                        return;
                    }
                }
            }
            jgRteValt();
        });
        rte.addEventListener("blur", () => jgFlush());
        // teendő kipipálása: a sor elején lévő négyzetre koppintva
        rte.addEventListener("click", e => {
            if(e.target && e.target.tagName === "IMG"){ jgKepEszk(e.target, rte); return; }
            const li = e.target.closest && e.target.closest("ul.md-todo > li");
            if(li && e.target === li && e.offsetX < 26){ li.classList.toggle("done"); jgRteValt(); }
        });
        rte.addEventListener("paste", e => {
            const cd = e.clipboardData; if(!cd) return;
            const kepek = [...(cd.files || [])].filter(f => /^image\//.test(f.type));
            if(kepek.length){ e.preventDefault(); jgKepBeszur(kepek, rte); return; }
            const html = cd.getData("text/html"), txt = cd.getData("text/plain");
            e.preventDefault();
            // A formázott beillesztést Markdownon át "mossuk": ami nem a mi formázásunk, az kiesik.
            if(html){ const d = new DOMParser().parseFromString(html, "text/html"); jgEx("insertHTML", mdToHtml(jgHtmlMd(d.body))); }
            else if(txt) jgEx("insertText", txt);
            jgRteElokeszit(rte); jgRteValt();
        });
        document.addEventListener("selectionchange", function figy(){
            if(!rte.isConnected){ document.removeEventListener("selectionchange", figy); return; }
            const sel = getSelection();
            if(sel.rangeCount && rte.contains(sel.anchorNode)){ jgRteRange = sel.getRangeAt(0).cloneRange(); jgTbAllapot(rte); }
        });
    }

    // A mentés késleltetett: gépelés közben nem küldünk minden leütésnél.
    function jgQueueSave(){
        jgDirty = true;
        const st = document.getElementById("jgState"); if(st) st.textContent = "Mentés…";
        clearTimeout(jgSaveTimer);
        jgSaveTimer = setTimeout(jgFlush, 900);
    }
    async function jgFlush(){
        clearTimeout(jgSaveTimer);
        if(!jgDirty || !jgOpenId) return;
        const nt = jgById(jgOpenId); if(!nt) return;
        jgDirty = false;
        try {
            await saveNote(nt.id, { title: nt.title, body: nt.body, tags: nt.tags, updated: nt.updated, ownerUid: nt.ownerUid,
                ...(typeof nt.eloado === "string" ? { eloado: nt.eloado } : {}), ...(typeof nt.tipus === "string" ? { tipus: nt.tipus } : {}),
                ...(typeof nt.alkat === "string" ? { alkat: nt.alkat } : {}) });
            const st = document.getElementById("jgState"); if(st) st.textContent = "Mentve";
        } catch(e){
            jgDirty = true;
            const st = document.getElementById("jgState"); if(st) st.textContent = "Nem sikerült menteni";
            console.warn("Jegyzet mentése sikertelen:", e);
        }
    }

    function wireJegyzetek(){
        const host = document.getElementById("jegyzetekBody"); if(!host) return;
        const sr = document.getElementById("jgSearch");
        if(sr) sr.addEventListener("input", () => {
            jgSearch = sr.value;
            clearTimeout(jgSearchTimer);
            // Késleltetve keresünk: 169 jegyzet teljes szövegében minden egyes
            // leütésre végigfutni fölösleges munka lenne.
            jgSearchTimer = setTimeout(() => {
                const pos = sr.selectionStart;
                renderJegyzetek();
                const ujra = document.getElementById("jgSearch");
                if(ujra){ ujra.focus(); try { ujra.setSelectionRange(pos, pos); } catch(_){} }
            }, 140);
        });
        // Szűrő panel: a gomb nyitja/zárja; kívülre kattintás és Esc is zárja
        host.querySelectorAll("[data-jgszuro]").forEach(b => b.addEventListener("click", e => { e.stopPropagation(); jgSzuroNyit = !jgSzuroNyit; renderJegyzetek(); }));
        host.querySelector("[data-jgszurx]")?.addEventListener("click", async () => { await jgFlush(); jgTag = ""; jgKat = ""; jgEv = ""; jgEmber = ""; renderJegyzetek(); });
        if(jgSzuroNyit && !jgSzuroKint){
            jgSzuroKint = e => {
                if(!jgSzuroNyit){ jgSzuroLe(); return; }
                if(e.type === "keydown" ? e.key !== "Escape" : (e.target.closest(".jg-szw") || !document.contains(e.target))) return;
                jgSzuroNyit = false; jgSzuroLe(); renderJegyzetek();
            };
            setTimeout(() => { document.addEventListener("click", jgSzuroKint); document.addEventListener("keydown", jgSzuroKint); }, 0);
        }
        host.querySelectorAll("[data-jgview]").forEach(b => b.addEventListener("click", async () => {
            await jgFlush(); jgView = b.dataset.jgview === "tabla" ? "tabla" : "kereso"; store.save("sf_jg_nezet", jgView);
            if(jgView === "tabla"){ jgOpenId = null; jgEditing = false; }   // a táblázat jelenjen meg, ne egy megnyitott jegyzet
            renderJegyzetek();
        }));
        host.querySelectorAll("[data-jgsort]").forEach(b => b.addEventListener("click", () => {
            const m = b.dataset.jgsort;
            if(jgSort.mezo === m) jgSort.irany *= -1; else { jgSort.mezo = m; jgSort.irany = m === "d" ? -1 : 1; }
            renderJegyzetek();
        }));
        // Oldalsáv és szűrősáv. Az újra kattintott elem kikapcsolja a szűrőt.
        const allit = async fn => { await jgFlush(); fn(); renderJegyzetek(); };
        host.querySelectorAll("[data-jgkat]").forEach(b => b.addEventListener("click", () => allit(() => {
            const k = b.dataset.jgkat;
            jgKat = k && (b.dataset.mobil || jgKat !== k || jgTag) ? k : ""; jgTag = "";
        })));
        host.querySelectorAll("[data-jgsub]").forEach(b => b.addEventListener("click", () => allit(() => {
            jgTag = jgTag === b.dataset.jgsub ? "" : b.dataset.jgsub;
        })));
        host.querySelectorAll("[data-jgev]").forEach(b => b.addEventListener("click", () => allit(() => {
            jgEv = jgEv === b.dataset.jgev ? "" : b.dataset.jgev;
        })));
        host.querySelectorAll("[data-jgemb]").forEach(b => b.addEventListener("click", () => allit(() => {
            jgEmber = jgEmber === b.dataset.jgemb ? "" : b.dataset.jgemb;
        })));
        // az olvasóban a résztvevőre kattintva az ő ÖSSZES jegyzete listázódik
        host.querySelectorAll("[data-jgembset]").forEach(b => b.addEventListener("click", async () => {
            await jgFlush(); jgEmber = b.dataset.jgembset; jgKat = ""; jgTag = ""; jgEv = "";
            if(jgMobil()){
                if(history.state && history.state.sfJg){ history.back(); return; }
                jgOpenId = null; jgEditing = false;
            }
            renderJegyzetek();
        }));
        host.querySelectorAll("[data-jgsel]").forEach(s => s.addEventListener("change", () => allit(() => {
            const k = s.dataset.jgsel;
            if(k === "sub") jgTag = s.value; else if(k === "ev") jgEv = s.value; else jgEmber = s.value;
        })));
        host.querySelectorAll("[data-jgtorol]").forEach(b => b.addEventListener("click", () => allit(() => {
            const k = b.dataset.jgtorol;
            if(k === "kat"){ jgKat = ""; jgTag = ""; } else if(k === "ev") jgEv = ""; else if(k === "emb") jgEmber = ""; else { jgSearch = ""; jgKerNyit = false; }
        })));
        // Az Emberek listája helyben szűrődik (újrarajzolás nélkül, hogy a fókusz maradjon).
        const emLista = host.querySelector(".jg-emblista"), emKer = host.querySelector(".jg-embker"), emTobb = host.querySelector("[data-jgembmind]");
        const emSzur = () => {
            const ts = jgTerms(jgEmberKer);
            if(emLista) emLista.classList.toggle("ker", !!ts.length);
            if(emTobb) emTobb.hidden = !!ts.length;
            if(emLista && ts.length) emLista.querySelectorAll(".jg-em").forEach(e => e.classList.toggle("talal", ts.every(t => e.dataset.nn.includes(t))));
        };
        if(emKer) emKer.addEventListener("input", () => { jgEmberKer = emKer.value; emSzur(); });
        if(emTobb) emTobb.addEventListener("click", () => {
            jgEmberMind = !jgEmberMind;
            if(emLista) emLista.classList.toggle("mind", jgEmberMind);
            emTobb.textContent = jgEmberMind ? "Kevesebb" : `+ ${emTobb.dataset.tobb} további`;
        });
        emSzur();
        const gr = document.getElementById("jgGroupSel");
        if(gr) gr.addEventListener("change", async () => { await jgFlush(); jgGroup = gr.value; jgClosed.clear(); renderJegyzetek(); });
        // A nyitott/csukott állapotot MEGJEGYEZZÜK: a teljes újrarajzolás
        // különben minden csoportot visszanyitna a keresés minden leütésénél.
        host.querySelectorAll("[data-jggrp]").forEach(d => d.addEventListener("toggle", () => {
            if(d.open) jgClosed.delete(d.dataset.jggrp); else jgClosed.add(d.dataset.jggrp);
        }));
        const cl = document.getElementById("jgClear");
        if(cl) cl.addEventListener("click", async () => {
            await jgFlush(); jgSearch = ""; jgKerNyit = false; jgTag = ""; jgKat = ""; jgEv = ""; jgEmber = ""; jgClosed.clear(); renderJegyzetek();
        });
        const bk = document.getElementById("jgBack");
        if(bk) bk.addEventListener("click", async () => {
            await jgFlush();
            if(history.state && history.state.sfJg){ history.back(); return; }   // a popstate zárja be
            jgOpenId = null; jgEditing = false; renderJegyzetek();
        });
        host.querySelectorAll("[data-jgopen]").forEach(b => b.addEventListener("click", () => jgOpen(b.dataset.jgopen)));
        const nw = document.getElementById("jgNew"); if(nw) nw.addEventListener("click", jgCreate);
        // telefonos alsó sáv: összes / év / címke / oktató szerint, vagy táblázat
        host.querySelectorAll("[data-jgalso]").forEach(b => b.addEventListener("click", async () => {
            await jgFlush(); const k = b.dataset.jgalso;
            jgView = k === "tabla" ? "tabla" : "kereso"; if(k !== "tabla") jgGroup = k === "osszes" ? "" : k;
            jgClosed.clear(); renderJegyzetek();
        }));
        host.querySelectorAll("[data-jgalsouj]").forEach(b => b.addEventListener("click", jgCreate));
        host.querySelectorAll("[data-jgalsoimp]").forEach(b => b.addEventListener("click", jgOpenImport));
        const imp = document.getElementById("jgImp"); if(imp) imp.addEventListener("click", jgOpenImport);
        const rt = document.getElementById("jgRetry");
        if(rt) rt.addEventListener("click", async () => { jgLoaded = false; await window.sfShowJegyzetek(); });

        const tgl = document.getElementById("jgToggle");
        if(tgl) tgl.addEventListener("click", async () => { await jgFlush(); jgEditing = !jgEditing; renderJegyzetek(); });
        // Mezőelhagyáskor azonnal mentünk, nem várjuk ki a késleltetést – aki
        // beírja a címet és rögtön továbbkattint, ne veszítse el.
        ["jgTitle", "jgBody", "jgTags", "jgEloado", "jgAlkat"].forEach(id => {
            const el = document.getElementById(id);
            if(el) el.addEventListener("blur", jgFlush);
        });
        const ti = document.getElementById("jgTitle");
        if(ti) ti.addEventListener("input", () => {
            const nt = jgById(jgOpenId); if(!nt) return;
            nt.title = ti.value; nt.updated = jgNow(); jgDirty2(nt); jgQueueSave();
        });
        const bd = document.getElementById("jgBody");
        if(bd) bd.addEventListener("input", () => {
            const nt = jgById(jgOpenId); if(!nt) return;
            nt.body = bd.value; nt.updated = jgNow(); jgDirty2(nt); jgQueueSave();
        });
        const rte = document.getElementById("jgRte");
        if(rte) jgRteBekot(rte);
        host.querySelectorAll("[data-jgtb]").forEach(b => {
            // a gomb ne vegye el a fókuszt (és a kijelölést) a szövegtől
            b.addEventListener("mousedown", e => e.preventDefault());
            b.addEventListener("click", async () => {
                if(b.dataset.jgtb === "nyers"){ await jgFlush(); jgNyers = !jgNyers; renderJegyzetek(); return; }
                const r = document.getElementById("jgRte"); if(r) jgRteParancs(b.dataset.jgtb, r);
            });
        });
        const kf = document.getElementById("jgKepF");
        if(kf) kf.addEventListener("change", () => { const l = [...kf.files]; kf.value = ""; const r = document.getElementById("jgRte"); if(r && l.length) jgKepBeszur(l, r); });
        // nézet módban a teendő négyzetére koppintva ki-be pipálható
        const vw = document.getElementById("jgView");
        if(vw) vw.addEventListener("click", async e => {
            const box = e.target.closest(".md-todo .md-box");
            // telefonon a szövegre koppintva rögtön szerkeszthető (linkre, képre nem)
            if(!box){
                if(jgMobil() && !e.target.closest("a, img, .md-todo") && !(getSelection() || {}).toString()){
                    await jgFlush(); jgEditing = true; renderJegyzetek();
                    const r = document.getElementById("jgRte"); if(r){ r.focus(); const rg = document.createRange(); rg.selectNodeContents(r); rg.collapse(false); const sl = getSelection(); sl.removeAllRanges(); sl.addRange(rg); }
                }
                return;
            }
            const nt = jgById(jgOpenId); if(!nt) return;
            const idx = [...vw.querySelectorAll(".md-todo .md-box")].indexOf(box); let n = -1;
            nt.body = String(nt.body || "").replace(/^(\s*[-*+]\s+\[)([ xX])(\]\s+)/gm, (m, a, x, c) => ++n === idx ? a + (x === " " ? "x" : " ") + c : m);
            nt.updated = jgNow(); jgDirty2(nt); jgQueueSave();
            const li = box.closest("li"); const kesz = li.classList.toggle("done"); box.textContent = kesz ? "✓" : "";
        });
        const tg = document.getElementById("jgTags");
        if(tg) tg.addEventListener("input", () => {
            const nt = jgById(jgOpenId); if(!nt) return;
            nt.tags = jgTagList(tg.value); nt.updated = jgNow(); jgDirty2(nt); jgQueueSave();
        });
        const tp = document.getElementById("jgTipus");
        if(tp) tp.addEventListener("change", async () => {
            const nt = jgById(jgOpenId); if(!nt) return;
            nt.tipus = tp.value; nt.updated = jgNow(); jgDirty2(nt); jgDirty = true; await jgFlush(); renderJegyzetek();
        });
        const el = document.getElementById("jgEloado");
        if(el){
            el.addEventListener("input", () => {
                const nt = jgById(jgOpenId); if(!nt) return;
                nt.eloado = el.value; nt.updated = jgNow(); jgDirty2(nt); jgQueueSave();
            });
            el.addEventListener("change", async () => { await jgFlush(); renderJegyzetek(); });   // a lista és a szűrők is frissüljenek
        }
        const ak = document.getElementById("jgAlkat");
        if(ak){
            ak.addEventListener("input", () => {
                const nt = jgById(jgOpenId); if(!nt) return;
                nt.alkat = ak.value; nt.updated = jgNow(); jgDirty2(nt); jgQueueSave();
            });
            ak.addEventListener("change", async () => { await jgFlush(); renderJegyzetek(); });
        }
        const del = document.getElementById("jgDel");
        if(del) del.addEventListener("click", jgDelete);
        const ter = document.getElementById("jgTer");
        if(ter) ter.addEventListener("click", jgAthelyez);
    }

    // A lapváltó (klasszikus script) ezt hívja, mielőtt elhagynánk az oldalt.
    window.sfLeaveJegyzetek = function(){ jgFlush(); };
    // Olvasás → Jegyzetek: könyvenként egy privát jegyzet a kiemelt gondolatokkal.
    // A könyv a forrás, a jegyzet törzsét belőle írjuk újra (a jegyzet tetején jelezzük).
    window.sfKonyvJegyzet = async function(k){
        const title = "📖 " + k.c + (k.szerzo ? " – " + k.szerzo : "");
        const body = "> Ezt a jegyzetet az Olvasás modul tölti a könyv kiemelt gondolataiból – ott szerkeszd őket.\n\n"
            + (k.kiemel || []).map(x => "> " + String(x.t || "").replace(/\n+/g, "\n> ") + (x.o ? "\n> — " + x.o + ". oldal" : "")).join("\n\n");
        const adat = { title, body, tags: ["olvasás"], ownerUid: jgOwner(), updated: jgNow(), ter: "priv" };
        if(k.jg){
            try {
                await saveNote(k.jg, adat);
                const nt = jgMind.find(x => x.id === k.jg); if(nt) Object.assign(nt, adat);
                return k.jg;
            } catch(e){ console.warn("Könyv-jegyzet frissítése nem sikerült, újat hozok létre:", e); }
        }
        const nt = { ...adat, created: jgNow() };
        nt.id = await addNote(nt);
        if(jgLoaded){ jgMind.push(nt); jgSzur(); }
        return nt.id;
    };
    window.sfUnzip = buf => jgUnzip(buf);
    // Stoa rögzítő panel: új privát jegyzet (cím + törzs + mappa-címke), és törlés a visszavonáshoz
    window.sfJegyzetUj = async ({ title, body, tags }) => {
        const nt = { title: title || "", body: body || "", tags: tags || [], ownerUid: jgOwner(), created: jgNow(), updated: jgNow(), ter: "priv" };
        nt.id = await addNote(nt);
        if(jgLoaded && Array.isArray(jgMind)){ jgMind.push(nt); jgSzur(); const pg = document.getElementById("page-jegyzetek"); if(pg && !pg.hidden) renderJegyzetek(); }
        return nt.id;
    };
    window.sfJegyzetTorol = async id => { await deleteNote(id); jgMind = (jgMind || []).filter(x => x.id !== id); jgSzur(); const pg = document.getElementById("page-jegyzetek"); if(pg && !pg.hidden) renderJegyzetek(); };
    window.sfJegyzetNyit = function(id){ jgOpenId = id; jgEditing = false; };
    // A globális keresőnek: az összes (OVB + privát) jegyzet, szükség esetén betöltve.
    window.sfJegyzetLista = async () => {
        if(!isConfigured) return [];
        if(!jgLoaded){ jgMind = (await getNotes(jgOwner())) || []; jgLoaded = true; jgAlkatAtrak(); jgSzur(); }
        return jgMind;
    };
    window.addEventListener("beforeunload", () => { if(jgDirty) jgFlush(); });

    async function jgOpen(id){
        await jgFlush();
        const volt = jgOpenId;
        jgOpenId = id; jgEditing = !jgMobil();   // gépen rögtön a szerkesztő nyílik
        if(!volt) jgElozmeny(id);
        renderJegyzetek();
        if(jgMobil()) window.scrollTo(0, 0);
    }
    async function jgCreate(){
        await jgFlush();
        const nt = { title: "", body: "", tags: jgTag ? [jgTag] : [], ownerUid: jgOwner(), created: jgNow(), updated: jgNow(), ...(jgKat ? { tipus: jgKat } : {}),
                     ...(jgTerem() === "priv" ? { ter: "priv" } : {}) };
        try { nt.id = await addNote(nt); }
        catch(e){ alert("Nem sikerült létrehozni a jegyzetet: " + (e.message || e)); return; }
        const volt = jgOpenId;
        jgMind.push(nt); jgNotes.push(nt); jgOpenId = nt.id; jgEditing = true;
        if(!volt) jgElozmeny(nt.id);
        renderJegyzetek();
        if(jgMobil()) window.scrollTo(0, 0);
        const ti = document.getElementById("jgTitle"); if(ti) ti.focus();
    }
    // Egy jegyzet átrakása a másik részbe (OVB ⇄ privát).
    async function jgAthelyez(){
        await jgFlush();
        const nt = jgById(jgOpenId); if(!nt) return;
        const uj = jgTerje(nt) === "priv" ? "ovb" : "priv";
        try { await saveNote(nt.id, { ter: uj, ownerUid: nt.ownerUid }); }
        catch(e){ alert("Nem sikerült áthelyezni: " + (e.message || e)); return; }
        nt.ter = uj;
        jgSzur(); renderJegyzetek();
    }
    async function jgDelete(){
        const nt = jgById(jgOpenId); if(!nt) return;
        if(!confirm(`Törlöd ezt a jegyzetet?\n\n${nt.title || "(névtelen jegyzet)"}`)) return;
        clearTimeout(jgSaveTimer); jgDirty = false;
        try { await deleteNote(nt.id); }
        catch(e){ alert("Nem sikerült törölni: " + (e.message || e)); return; }
        // A jegyzet képei külön dokumentumok: ha itt maradnának, senki nem
        // hivatkozna rájuk, de a tárhelyet fogyasztanák.
        for(const m of String(nt.body || "").matchAll(/\(noteimg:([A-Za-z0-9_-]+)(?:#kep-[^)\s]*)?\)/g))
            deleteNoteImageDoc(m[1]);
        jgNotes = jgNotes.filter(x => x.id !== nt.id);
        jgMind = jgMind.filter(x => x.id !== nt.id);
        jgOpenId = null; jgEditing = false;
        renderJegyzetek();
    }

    // ---------- Jegyzet-képek (Firestore) ----------
    // A zsugorítást és a base64-re alakítást a közös sfKepToB64() végzi (lásd a
    // célok modulnál) – itt csak az dől el, melyik kollekcióba kerül a kép.
    async function jgImageToDoc(blob, nev, owner){
        const k = await sfKepToB64(blob, nev);
        return await addNoteImage({ ownerUid: owner, mime: k.mime, data: k.data, nev: k.nev, created: jgNow() });
    }
    // A megjelenített jegyzet képeit akkor kérjük le, amikor tényleg látszanak.
    // Egy munkamenetben egyszer – a gyorsítótár miatt a lapozgatás nem kér újra.
    const jgImgCache = new Map();
    async function jgLoadImages(host){
        if(!host) return;
        for(const el of host.querySelectorAll("img[data-noteimg]")){
            const id = el.dataset.noteimg;
            if(jgImgCache.has(id)){ el.src = jgImgCache.get(id); continue; }
            try {
                const d = await getNoteImage(id);
                if(!d || !d.data){ el.replaceWith(Object.assign(document.createElement("i"),
                    { className: "jg-img-missing", textContent: "(a kép nem található)" })); continue; }
                const url = `data:${d.mime || "image/jpeg"};base64,${d.data}`;
                jgImgCache.set(id, url);
                el.src = url;
            } catch(e){
                el.replaceWith(Object.assign(document.createElement("i"),
                    { className: "jg-img-missing", textContent: "(a kép nem tölthető be)" }));
            }
        }
    }

    // ---------- Notion-import ----------
    // A Notion "Markdown & CSV" exportja egy ZIP: oldalanként egy .md, az
    // adatbázisok .csv-ben, a képek a lapok melletti mappákban.
    //
    // A ZIP-et magunk bontjuk ki, külső könyvtár nélkül: a böngésző
    // DecompressionStream-je tudja a deflate-et, a ZIP központi könyvtára pedig
    // néhány tucat sorból kiolvasható. Így az import akkor is működik, ha egy
    // CDN épp elérhetetlen, és nincs több idegen kód a lapon.
    const JG_IMG_RE = /\.(png|jpe?g|gif|webp|svg|bmp)$/i;
    async function jgUnzip(buf){
        const dv = new DataView(buf), u8 = new Uint8Array(buf);
        // A záró rekordot (EOCD) a fájl végéről visszafelé keressük.
        let eocd = -1;
        for(let i = buf.byteLength - 22; i >= 0 && i > buf.byteLength - 66000; i--){
            if(dv.getUint32(i, true) === 0x06054b50){ eocd = i; break; }
        }
        if(eocd < 0) throw new Error("Ez nem ZIP-fájl, vagy sérült.");
        let count = dv.getUint16(eocd + 10, true);
        let cdOff = dv.getUint32(eocd + 16, true);
        // ZIP64: egy nagy munkaterület-export átlépheti a 65535 bejegyzést vagy a
        // 4 GB-ot; ilyenkor a klasszikus mezők csupa egyest tartalmaznak, az igazi
        // értékek pedig a ZIP64 záró rekordban vannak.
        if(count === 0xFFFF || cdOff === 0xFFFFFFFF){
            const loc = eocd - 20;
            if(loc >= 0 && dv.getUint32(loc, true) === 0x07064b50){
                const z64 = Number(dv.getBigUint64(loc + 8, true));
                if(dv.getUint32(z64, true) === 0x06064b50){
                    count = Number(dv.getBigUint64(z64 + 32, true));
                    cdOff = Number(dv.getBigUint64(z64 + 48, true));
                }
            }
        }
        let off = cdOff;
        const dec = new TextDecoder("utf-8");
        const out = [];
        for(let k = 0; k < count; k++){
            if(dv.getUint32(off, true) !== 0x02014b50) break;
            const method = dv.getUint16(off + 10, true);
            let compSize = dv.getUint32(off + 20, true);
            const nameLen = dv.getUint16(off + 28, true);
            const extraLen = dv.getUint16(off + 30, true);
            const cmtLen = dv.getUint16(off + 32, true);
            let localOff = dv.getUint32(off + 42, true);
            const name = dec.decode(u8.subarray(off + 46, off + 46 + nameLen));
            // ZIP64 kiegészítő mező (0x0001): a 0xFFFFFFFF-re állított méret és
            // eltolás valódi, 64 bites értéke itt van, a jelölt mezők sorrendjében.
            if(compSize === 0xFFFFFFFF || localOff === 0xFFFFFFFF){
                let e = off + 46 + nameLen;
                const eEnd = e + extraLen;
                while(e + 4 <= eEnd){
                    const hid = dv.getUint16(e, true), hsz = dv.getUint16(e + 2, true);
                    if(hid === 0x0001){
                        let q = e + 4;
                        if(dv.getUint32(off + 24, true) === 0xFFFFFFFF) q += 8;      // eredeti méret
                        if(compSize === 0xFFFFFFFF){ compSize = Number(dv.getBigUint64(q, true)); q += 8; }
                        if(localOff === 0xFFFFFFFF) localOff = Number(dv.getBigUint64(q, true));
                        break;
                    }
                    e += 4 + hsz;
                }
            }
            off += 46 + nameLen + extraLen + cmtLen;
            if(name.endsWith("/")) continue;                       // mappa-bejegyzés
            // A helyi fejlécben a név/extra hossza ELTÉRHET a központitól.
            const lNameLen = dv.getUint16(localOff + 26, true);
            const lExtraLen = dv.getUint16(localOff + 28, true);
            const start = localOff + 30 + lNameLen + lExtraLen;
            const raw = u8.subarray(start, start + compSize);
            let data;
            if(method === 0) data = raw;
            else if(method === 8){
                const ds = new DecompressionStream("deflate-raw");
                const ab = await new Response(new Blob([raw]).stream().pipeThrough(ds)).arrayBuffer();
                data = new Uint8Array(ab);
            } else continue;                                        // ismeretlen tömörítés
            out.push({ name, data });
        }
        return out;
    }
    // A teljes munkaterület exportját a Notion ZIP-BE CSOMAGOLT ZIP-ekként adja ki
    // (Export-…-Part-1.zip, Part-2.zip …). Ezért a belső ZIP-eket is kibontjuk,
    // és a nevüket az útvonal elé fűzzük, hogy a mappaszerkezet megmaradjon.
    let jgUnzipHibak = null;
    async function jgUnzipDeep(buf, melyseg){
        if(!(melyseg || 0)) jgUnzipHibak = [];
        const entries = await jgUnzip(buf);
        if((melyseg || 0) >= 3) return entries;                     // végtelen mélységtől óvva
        const out = [];
        for(const e of entries){
            if(/\.zip$/i.test(e.name)){
                try {
                    const inner = await jgUnzipDeep(e.data.buffer.slice(e.data.byteOffset, e.data.byteOffset + e.data.byteLength), (melyseg || 0) + 1);
                    for(const x of inner) out.push({ name: x.name, data: x.data });
                } catch(err){
                    // Ne némán vesszen el: enélkül úgy tűnne, hogy a ZIP-ben
                    // nincsenek oldalak, pedig csak a kibontás akadt el.
                    console.warn("Belső ZIP kibontása sikertelen:", e.name, err);
                    (jgUnzipHibak ||= []).push(`${e.name.split("/").pop()}: ${err.message || err}`);
                }
            } else out.push(e);
        }
        return out;
    }

    // A Notion minden névhez hozzáfűz egy 32 jegyű azonosítót – azt levágjuk.
    const jgClean = t => String(t || "").replace(/\s+[0-9a-f]{32}(?=$|\.)/i, "").replace(/\.md$/i, "").trim();

    // Az adatbázis-oldalak tulajdonságai (Tags, Oktató, Date, …) a .md tetején
    // állnak, a cím alatt, "Kulcs: érték" sorokként – NEM a mappanevekben. A
    // címkék tehát innen jönnek; a mappanév csak kiegészítés.
    //
    // Óvatosan nyúlunk hozzá: csak akkor tekintjük tulajdonság-blokknak, ha
    // legalább két ilyen sor van, vagy ha az egy sor épp a címkéké. Így egy
    // "Megállapodás: ..." kezdetű valódi jegyzetet nem csonkítunk meg. Amit nem
    // használunk fel, az sem vész el: idézetként a jegyzet elejére kerül.
    const JG_TAG_KEYS = ["tags", "címkék", "cimkék", "címke", "cimke"];
    // Ezekből is címke lesz (pl. a „Csapat – Training” adatbázis típusa és résztvevői),
    // hogy egy kattintással előjöjjön egy munkatárs vagy egy training-fajta összes jegyzete.
    const JG_TAG_EXTRA_KEYS = ["type", "típus", "tipus", "munkatárs", "munkatársak", "résztvevők", "resztvevok"];
    // A Notion „Vezető” mezője az Oktató-nézetbe kerül.
    const JG_OKT_KEYS = ["oktató", "oktato", "vezető", "vezeto"];
    const JG_DATE_KEYS = ["date", "dátum", "datum"];
    const JG_HONAP_EN = { january:1, february:2, march:3, april:4, may:5, june:6, july:7, august:8, september:9, october:10, november:11, december:12 };
    // A Notion-export a dátumot a mező beállítása szerint írja ki („2026/02/21”, „February 21, 2026” …) –
    // ÉÉÉÉ-HH-NN alakra hozzuk, mert a jegyzet dátuma ebből jön, ha a címben nincs.
    function jgIsoDatum(v){
        const s = String(v || "");
        let m = s.match(/(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})/);
        if(m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
        m = s.match(/([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/);
        if(m && JG_HONAP_EN[m[1].toLowerCase()]) return `${m[3]}-${String(JG_HONAP_EN[m[1].toLowerCase()]).padStart(2, "0")}-${m[2].padStart(2, "0")}`;
        return "";
    }
    // „VIP Traning”, „Felépitő Training” → egységes, helyesen írt címke.
    const jgTipusCimke = v => v.replace(/\bTraning\b/i, "Training").replace(/Felépitő/i, "Felépítő").replace(/Nyugdij/i, "Nyugdíj");
    function jgParseProps(body){
        const lines = body.split(/\r?\n/);
        const props = [];
        let i = 0;
        while(i < lines.length && lines[i].trim() === "") i++;
        const start = i;
        for(; i < lines.length; i++){
            const t = lines[i].trim();
            if(!t) break;
            const m = t.match(/^([^:\n]{1,40}):\s*(.*)$/);
            if(!m) break;
            props.push([m[1].trim(), m[2].trim()]);
        }
        const kis = k => k.toLowerCase();
        const tagLine = props.find(([k]) => JG_TAG_KEYS.includes(kis(k)));
        const extra = props.filter(([k, v]) => v && JG_TAG_EXTRA_KEYS.includes(kis(k)));
        if(props.length < 2 && !tagLine && !extra.length) return { tags: [], rest: body };
        const tags = tagLine ? tagLine[1].split(",").map(x => x.trim()).filter(Boolean) : [];
        for(const [k, v] of extra){
            const tipus = ["type", "típus", "tipus"].includes(kis(k));
            for(let x of v.split(",").map(y => y.trim()).filter(Boolean)){
                if(tipus){ x = jgTipusCimke(x); if(/training/i.test(x) && !tags.includes("Training")) tags.push("Training"); }
                if(!tags.includes(x)) tags.push(x);
            }
        }
        // A maradék tulajdonságot megtartjuk a jegyzet elején, hogy ne vesszen el.
        // Az oktató és a dátum egységes kulcsot kap, mert az Oktató-nézet és a dátum ezekből olvas.
        const keep = props.filter(([k, v]) => v && !JG_TAG_KEYS.includes(kis(k)) && !JG_TAG_EXTRA_KEYS.includes(kis(k)))
            .map(([k, v]) => JG_OKT_KEYS.includes(kis(k)) ? ["Oktató", v]
                : JG_DATE_KEYS.includes(kis(k)) && jgIsoDatum(v) ? ["Date", jgIsoDatum(v)] : [k, v]);
        const head = keep.length ? keep.map(([k, v]) => `> **${k}:** ${v}`).join("\n") + "\n\n" : "";
        return { tags, rest: head + lines.slice(i).join("\n").replace(/^\s*\n/, "") };
    }

    function jgOpenImport(){
        let cel = jgTerem();         // hová kerüljenek: alapból a menü kapcsolójának állása
        const overlay = document.createElement("div");
        overlay.className = "modal-overlay";
        overlay.innerHTML = `
            <div class="modal" role="dialog" aria-modal="true" style="max-width:560px;">
                <div class="modal-head">Notion-import</div>
                <div class="modal-body">
                    <p style="font-size:12px;color:var(--muted);line-height:1.65;margin:0;">
                        A Notionben: <b>••• → Export</b>, ott <b>Export format: Markdown &amp; CSV</b>,
                        és – ez a fontos – <b>Include content: Everything</b> (régebbi Notionben:
                        <b>Include subpages</b> bekapcsolva). Az így kapott <b>.zip</b> fájlt
                        válaszd ki itt.
                        <br><br>Ha az „Include content” nincs „Everything”-en, egy adatbázisból
                        csak a <b>táblázat</b> jön le (2 db .csv), a jegyzetek szövege nem – ilyenkor
                        az import azt írja, hogy nem talált oldalt.
                        <br><br>Minden oldalból egy jegyzet lesz, a címkék az oldal tulajdonságaiból
                        (Tags, Type, Munkatárs) és a mappanevekből jönnek; a Vezető az Oktató-nézetbe,
                        a Date a jegyzet dátumába kerül. A képek is átjönnek. A <b>teljes
                        munkaterület</b> exportja is jó: a Notion olyankor ZIP-be csomagolt ZIP-eket
                        ad, azokat magától kibontja.
                    </p>
                    <div><span style="display:block;font-size:11px;font-weight:700;color:var(--navy);margin-bottom:6px;">Hová kerüljenek?</span>
                        <div class="jg-cel" role="radiogroup" aria-label="Hová kerüljenek a jegyzetek">
                            <button type="button" role="radio" data-jgcel="ovb">OVB-s jegyzetek</button>
                            <button type="button" role="radio" data-jgcel="priv">Privát jegyzetek</button>
                        </div></div>
                    <div><label for="jgZip">Az export ZIP-fájlja</label>
                        <input id="jgZip" type="file" accept=".zip,.md,application/zip"></div>
                    <div id="jgImpMsg" style="font-size:12px;color:var(--muted);line-height:1.6;"></div>
                </div>
                <div class="modal-foot">
                    <button class="btn" id="jgImpCancel">Mégse</button>
                    <button class="btn primary" id="jgImpGo" disabled>Behozom</button>
                </div>
            </div>`;
        document.body.appendChild(overlay);
        const close = () => overlay.remove();
        const msg = overlay.querySelector("#jgImpMsg");
        const go = overlay.querySelector("#jgImpGo");
        const file = overlay.querySelector("#jgZip");
        const celRajz = () => overlay.querySelectorAll("[data-jgcel]").forEach(b => {
            const on = b.dataset.jgcel === cel; b.classList.toggle("on", on); b.setAttribute("aria-checked", on ? "true" : "false"); });
        celRajz();
        overlay.querySelectorAll("[data-jgcel]").forEach(b => b.addEventListener("click", () => { if(!file.disabled){ cel = b.dataset.jgcel; celRajz(); } }));
        overlay.querySelector("#jgImpCancel").addEventListener("click", close);
        overlay.addEventListener("click", e => { if(e.target === overlay) close(); });
        file.addEventListener("change", () => { go.disabled = !file.files.length; });
        go.addEventListener("click", async () => {
            const f = file.files[0]; if(!f) return;
            go.disabled = true; file.disabled = true;
            const say = t => { msg.innerHTML = t; };
            try {
                if(typeof DecompressionStream === "undefined" && /\.zip$/i.test(f.name))
                    throw new Error("Ez a böngésző nem tud ZIP-et kibontani. Próbáld másik böngészőben, vagy tölts fel egyetlen .md fájlt.");
                say("Fájl beolvasása…");
                const buf = await f.arrayBuffer();
                const entries = /\.zip$/i.test(f.name)
                    ? await jgUnzipDeep(buf, 0)
                    : [{ name: f.name, data: new Uint8Array(buf) }];
                await jgRunImport(entries, say, cel);
                jgLoaded = false;
                await window.sfShowJegyzetek();
                go.textContent = "Kész";
                setTimeout(close, 1500);
            } catch(e){
                say(`<span style="color:var(--red);">Nem sikerült: ${escM(e.message || e)}</span>`);
                go.disabled = false; file.disabled = false;
            }
        });
    }

    async function jgRunImport(entries, say, cel){
        const dec = new TextDecoder("utf-8");
        const mds = entries.filter(e => /\.md$/i.test(e.name));
        const csvs = entries.filter(e => /\.csv$/i.test(e.name));
        const imgs = new Map(entries.filter(e => JG_IMG_RE.test(e.name)).map(e => [e.name, e]));
        if(!mds.length){
            // Ne zsákutca legyen: soroljuk fel, mi VAN a fájlban, mert abból
            // rögtön látszik, mi ment félre (pl. HTML-export, vagy üres ZIP).
            const kiterj = {};
            for(const e of entries){
                const k = (String(e.name).match(/\.([a-z0-9]{1,6})$/i) || [, "(nincs kiterjesztés)"])[1].toLowerCase();
                kiterj[k] = (kiterj[k] || 0) + 1;
            }
            const lista = Object.entries(kiterj).sort((a, b) => b[1] - a[1]).slice(0, 6)
                .map(([k, v]) => `${v} db .${k}`).join(", ");
            const nevek = entries.slice(0, 5).map(e => e.name.split("/").pop()).join(", ")
                + (entries.length > 5 ? ` … (+${entries.length - 5})` : "");
            const belso = (jgUnzipHibak && jgUnzipHibak.length)
                ? ` Ezen felül ${jgUnzipHibak.length} belső ZIP-et nem sikerült kibontani (${jgUnzipHibak[0]}).` : "";
            if(!entries.length) throw new Error("A ZIP üresnek bizonyult – nem volt benne egyetlen fájl sem." + belso);
            if(kiterj.html) throw new Error(`Ez HTML-export (${lista}). A Notionben a „Markdown & CSV” lehetőséget válaszd, ne a HTML-t.` + belso);
            // A LEGGYAKORIBB ESET: adatbázis-export, amiben csak a tábla van.
            // A Notion ilyenkor a nézet CSV-jét és egy "_all.csv"-t ad – az
            // OLDALAK (a jegyzetek szövege) csak akkor jönnek, ha az exportnál
            // az "Include content" = "Everything". Ezt külön mondjuk meg, mert
            // a formátum ilyenkor helyes: a "válassz Markdown & CSV-t" tanács
            // ebben az esetben félrevezető, hiszen épp azt választotta.
            if(csvs.length && csvs.length === entries.length)
                throw new Error(`Ebben a ZIP-ben csak a táblázat van (${lista}: ${nevek}) – a jegyzetek szövege nincs benne. `
                    + `A formátum jó volt; az export ablakában az „Include content” legyen „Everything” (régebbi Notionben: `
                    + `kapcsold be az „Include subpages” kapcsolót). Enélkül csak a sorok listája jön le, az oldalak nem.` + belso);
            throw new Error(`Nem találtam .md oldalt. Ez volt a fájlban: ${lista} (${nevek}). `
                + `A Notionben a „Markdown & CSV” exportot válaszd, és az „Include content” legyen „Everything”.` + belso);
        }

        // Egy TELJES munkaterület-export nemcsak a jegyzeteket hozza, hanem
        // minden oldalt – ügyfeleket, haviterveket, szemináriumokat is. Sok
        // oldalnál ezért egyszer rákérdezünk: a visszacsinálás (több száz jegyzet
        // kézi törlése) sokkal fájdalmasabb, mint most egy kattintás.
        if(mds.length > 300){
            const ok = confirm(`A fájlban ${mds.length} oldal van.\n\n`
                + `Ez valószínűleg a TELJES munkaterület exportja, nem csak a jegyzeteké – `
                + `így az ügyféloldalak, havitervek és szemináriumok is jegyzetként jönnek be.\n\n`
                + `Behozzam mind a(z) ${mds.length} oldalt?`);
            if(!ok){ say("Megszakítva – nem hoztam be semmit."); return; }
        }
        say(`${mds.length} oldal, ${imgs.size} kép – kezdem…`);

        const owner = jgOwner();
        let kesz = 0, kepDb = 0, kepHiba = 0;
        for(const e of mds){
            const parts = e.name.split("/");
            // A legfelső mappa maga az export könyvtára – az nem címke.
            const dirs = parts.slice(1, -1).map(jgClean).filter(Boolean);
            let body = dec.decode(e.data).replace(/^﻿/, "");
            // Az első "# Cím" sor a jegyzet címe lesz, a törzsből kivesszük.
            let title = jgClean(parts[parts.length - 1]);
            const m = body.match(/^\s*#\s+(.+)\s*$/m);
            if(m && body.slice(0, m.index).trim() === ""){ title = m[1].trim(); body = body.slice(m.index + m[0].length).replace(/^\s*\n/, ""); }
            // A cím alatti tulajdonság-blokkból jönnek a valódi Notion-címkék.
            const props = jgParseProps(body);
            body = props.rest;
            // A mappanév is címke marad, de a tulajdonságból jövők az elsők, és
            // nem duplikálunk.
            for(const t of props.tags) if(!dirs.includes(t)) dirs.unshift(t);

            // Képek: a hivatkozott fájlt feltöltjük, és átírjuk rá a linket.
            const base = parts.slice(0, -1).join("/");
            const refs = [...body.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map(x => x[1]);
            for(const ref of [...new Set(refs)]){
                if(/^https?:/i.test(ref)) continue;                 // külső kép marad, ahogy van
                let path = ref.trim();
                try { path = decodeURIComponent(path); } catch(err){}
                const full = path.startsWith("/") ? path.slice(1) : (base ? base + "/" + path : path);
                const hit = imgs.get(full) || imgs.get(path);
                if(!hit) continue;
                try {
                    say(`Képek mentése… (${kepDb + 1})`);
                    const blob = new Blob([hit.data]);
                    const imgId = await jgImageToDoc(blob, hit.name, owner);
                    body = body.split(`(${ref})`).join(`(noteimg:${imgId})`);
                    kepDb++;
                } catch(err){
                    // Ha a feltöltés nem megy (pl. nincs bekapcsolva a Storage),
                    // a ZIP-beli útvonal a jegyzetben törött képként maradna.
                    // Cseréljük olvasható jelzésre, hogy tudni lehessen, mi
                    // hiányzik és hol keresd – a szöveg így is ép marad.
                    const nev = (hit.name.split("/").pop() || "kép");
                    body = body.split(`![`).map((r, idx) => idx === 0 ? r : r).join("![");
                    body = body.replace(new RegExp(`!\\[[^\\]]*\\]\\(${ref.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\)`, "g"),
                        `*(kép: ${nev} – nem jött át, a Notion-exportban megvan)*`);
                    kepHiba++;
                    console.warn("Kép feltöltése sikertelen:", hit.name, err);
                }
            }

            const nt = { title, body: body.trim(), tags: dirs, ownerUid: owner,
                         created: jgNow(), updated: jgNow(), forras: "notion", ...(cel === "priv" ? { ter: "priv" } : {}) };
            try { nt.id = await addNote(nt); kesz++; }
            catch(err){ console.warn("Jegyzet mentése sikertelen:", title, err); }
            say(`Jegyzetek behozása… ${kesz} / ${mds.length}`);
        }
        // Az Admin lapról indított import után a Jegyzetek lap még a régi listát
        // tartaná; a következő megnyitáskor töltsön újra a szerverről.
        jgLoaded = false;
        say(`Kész: <b>${kesz}</b> jegyzet behozva ${cel === "priv" ? "a <b>privát</b>" : "az <b>OVB-s</b>"} jegyzetek közé${kepDb ? `, <b>${kepDb}</b> képpel` : ""}.`
            + (kepHiba ? `<br><span style="color:var(--red);">${kepHiba} kép nem jött át</span> – a szövegük helyén jelzés maradt.` : "")
            + (csvs.length ? `<br>${csvs.length} adatbázis-exportot (.csv) kihagytam – azok táblázatok.` : ""));
    }

    // ===================== ADMIN OLDAL =====================
    const ADM_TABS = ['Felhasználók','Hozzáférés','INFO időpontok','Rangok','Fontos infók','Szeminárium','Naptár','Ikon','Import'];
    let admCurTab = 0;

    window.sfShowAdmin = async function(){
        const body = document.getElementById("adminBody"); if(!body) return;
        body.innerHTML = `<div class="adm-hero"><h2>Admin beállítások</h2><p>Felhasználók kezelése, INFO időpontok, rangok és egyéb beállítások.</p></div>
        <div class="adm-tabs">${ADM_TABS.map((t,i)=>`<button class="adm-tab${i===admCurTab?' active':''}" data-admtab="${i}">${t}</button>`).join('')}</div>
        <div id="admPanels"></div>`;
        body.querySelectorAll('[data-admtab]').forEach(b=>b.addEventListener('click',()=>{ admCurTab=+b.dataset.admtab; window.sfShowAdmin(); }));
        await renderAdmPanel(admCurTab);
    };

    // A Beállítások oldal admin-szekciói (és a bedolgozási program) – ablak nélkül, a megadott helyre.
    window.sfAdmSzekcio = async function(k, host){
        const ket = () => { host.innerHTML = '<div></div><div></div>'; return [host.children[0], host.children[1]]; };
        const biztos = async (f, el) => { try { await f(el); } catch(e){ console.warn('Beállítás betöltése sikertelen:', e); el.innerHTML = '<div class="card"><div class="card-body" style="color:var(--red)">Nem sikerült betölteni: ' + escM(e.message || String(e)) + '</div></div>'; } };
        if(k === 'fh'){
            await biztos(renderAdmFh, host); }
        else if(k === 'rang') renderAdmRanks(host);
        else if(k === 'info'){ const [a, b] = ket(); await biztos(renderAdmDates, a); await biztos(renderAdmSeminar, b); }
        else if(k === 'fontos') renderAdmInfos(host);
        else if(k === 'naptar') renderAdmCalendar(host);
        else if(k === 'ikon') renderAdmIcon(host);
        else if(k === 'import') renderAdmImport(host);
        else if(k === 'linkek') await renderAdmLinkek(host);
        else if(k === 'bed'){
            if(!bedSablon){ try { bedSablon = await getBedSablon(); } catch(e){} }
            if(!bedSablon || !Array.isArray(bedSablon.lepesek) || !bedSablon.lepesek.length) bedSablon = bedAlapSablon();
            bedSablonModal(host);
        }
    };
    // ===== Beállítások → Linkek: a menü Portál / Camelot melletti gombjai; linkenként ki láthatja =====
    let admLkNyit = null;
    async function renderAdmLinkek(host){
        host.innerHTML = sfVaz();
        let employees = [];
        try { employees = ((await getEmployees()) || []).filter(e => e.email && e.uid && (e.team || 'alap') === (window.sfTeam || 'alap')).sort((a, b) => String(a.name || a.email).localeCompare(String(b.name || b.email), "hu")); } catch(_){}
        let lista = (Array.isArray(sfLinkek) ? sfLinkek : []).map(l => ({ ...l }));
        const pa = () => (currentConfig && currentConfig.pageAccess) || {};
        // akinek még nincs bejegyzése: új munkatársnál (alapból minden ki) semmit nem lát, régebbinél mindent
        const latja = (uid, id) => { const m = pa(); if(m[uid] == null) return !m._ujAlapTiltva; return !m[uid].includes("lk_" + id); };
        const hanyan = id => employees.filter(e => latja(e.uid, id)).length;
        const rajz = () => {
            host.innerHTML = `<div class="card"><div class="card-body adm-lk">
                <div class="adm-section-title">Linkek</div>
                <p style="color:var(--muted);font-size:12px;margin:-4px 0 14px;">A linkek a menü alján, a <b>Portál</b> és a <b>Camelot</b> mellett jelennek meg, ugyanolyan gombként, és új lapon nyitják meg a címet. Linkenként beállíthatod, ki láthatja.</p>
                <div class="adm-lk-l">${lista.length ? lista.map((l, i) => `<div class="adm-lk-s" data-i="${i}">
                    <div class="adm-lk-sor"><input type="text" class="adm-lk-n" placeholder="Gomb neve" value="${escM(l.n || "")}"><input type="text" class="adm-lk-u" placeholder="https://…" value="${escM(l.url || "")}">
                        <button type="button" class="btn adm-lk-ki${admLkNyit === l.id ? " on" : ""}" data-lkki="${escM(l.id)}" title="Ki láthatja">👁 ${hanyan(l.id)} / ${employees.length}</button>
                        <button type="button" class="btn" data-lkfel2="${i}" title="Feljebb"${i ? "" : " disabled"}>↑</button><button type="button" class="btn adm-lk-tor" data-lktor2="${i}" title="Törlés">✕</button></div>
                    ${admLkNyit === l.id ? `<div class="adm-lk-jog"><div class="adm-lk-jf"><span>Ki láthatja a(z) „${escM(l.n || "link")}” gombot?</span><button type="button" class="btn" data-lkmind="1">Mindenki</button><button type="button" class="btn" data-lkmind="0">Senki</button></div>
                        <div class="adm-page-chips">${employees.map(e => `<button type="button" class="adm-page-chip${latja(e.uid, l.id) ? " on" : ""}" data-lkuid="${escM(e.uid)}">${escM(e.name || e.email)}</button>`).join("") || '<span style="color:var(--muted);font-size:12px">Még nincs bejelentkezett munkatárs.</span>'}</div></div>` : ""}
                </div>`).join("") : '<p style="color:var(--muted);font-size:13px">Még nincs link. Adj hozzá egyet lent.</p>'}</div>
                <div class="adm-lk-lab"><button type="button" class="btn" data-lkuj2>+ Új link</button><span class="adm-lk-uzi" role="status"></span><button type="button" class="btn primary" data-lkment2>Mentés</button></div>
            </div></div>`;
        };
        const olvas = () => host.querySelectorAll(".adm-lk-s").forEach(r => { const l = lista[+r.dataset.i]; if(!l) return; l.n = r.querySelector(".adm-lk-n").value.trim(); l.url = r.querySelector(".adm-lk-u").value.trim(); });
        const uzi = t => { const u = host.querySelector(".adm-lk-uzi"); if(u) u.textContent = t || ""; };
        const jogMent = async (uids, id, lat) => {
            const cur = pa(), next = Object.assign({}, cur);
            const minden = [...window.sfLapLista().map(x => x[0]), "_privkapcs"];
            uids.forEach(uid => { const b = new Set(cur[uid] != null ? cur[uid] : (cur._ujAlapTiltva ? minden : [])); if(lat) b.delete("lk_" + id); else b.add("lk_" + id); next[uid] = [...b]; });
            await saveAppConfig({ pageAccess: next });
            currentConfig = Object.assign({}, currentConfig, { pageAccess: next }); window._admCfg = currentConfig;
            if(typeof window.sfApplyPageAccess === "function") window.sfApplyPageAccess(next);
        };
        rajz();
        host.onclick = async e => {
            const t = e.target;
            if(t.closest("[data-lkuj2]")){ olvas(); const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5); lista.push({ id, n: "", url: "" }); rajz(); const u = host.querySelectorAll(".adm-lk-n"); u[u.length - 1]?.focus(); return; }
            const f = t.closest("[data-lkfel2]"); if(f){ olvas(); const i = +f.dataset.lkfel2; [lista[i - 1], lista[i]] = [lista[i], lista[i - 1]]; rajz(); return; }
            const d = t.closest("[data-lktor2]"); if(d){ olvas(); const i = +d.dataset.lktor2; if(lista[i].n && !confirm(`Törlöd a(z) „${lista[i].n}” linket?`)) return; lista.splice(i, 1); rajz(); return; }
            const k = t.closest("[data-lkki]"); if(k){ olvas(); admLkNyit = admLkNyit === k.dataset.lkki ? null : k.dataset.lkki; rajz(); return; }
            const c = t.closest("[data-lkuid]");
            if(c && admLkNyit){ olvas(); c.disabled = true; try { await jogMent([c.dataset.lkuid], admLkNyit, !c.classList.contains("on")); } catch(err){ alert("Nem sikerült menteni: " + (err.message || err)); } rajz(); return; }
            const m = t.closest("[data-lkmind]");
            if(m && admLkNyit){ olvas(); try { await jogMent(employees.map(x => x.uid), admLkNyit, m.dataset.lkmind === "1"); } catch(err){ alert("Nem sikerült menteni: " + (err.message || err)); } rajz(); return; }
            if(t.closest("[data-lkment2]")){
                olvas(); lista = lista.filter(l => l.n || l.url);
                if(lista.some(l => !l.n || !linkUrl(l.url))){ uzi("Minden linknek kell név és érvényes cím."); rajz(); uzi("Minden linknek kell név és érvényes cím."); return; }
                lista.forEach(l => l.url = linkUrl(l.url)); sfLinkek = lista.map(l => ({ ...l }));
                try { await linkekMent(); rajz(); uzi("Mentve ✓"); } catch(err){ uzi("Nem sikerült menteni: " + (err.message || err)); }
            }
        };
    }
    async function renderAdmPanel(tab){
        const cont = document.getElementById("admPanels"); if(!cont) return;
        if(tab===0 || tab===1) await renderAdmFh(cont);
        else if(tab===2) renderAdmDates(cont);
        else if(tab===3) renderAdmRanks(cont);
        else if(tab===4) renderAdmInfos(cont);
        else if(tab===5) await renderAdmSeminar(cont);
        else if(tab===6) renderAdmCalendar(cont);
        else if(tab===7) renderAdmIcon(cont);
        else if(tab===8) renderAdmImport(cont);
    }

    // ===================== NOTION IMPORT =====================
    // A Notion "… – Ügyfél / MT Potenciál" adatbázis CSV exportját olvassa be.
    // Az adat a böngészőből megy egyenesen a Firestore-ba – sehol nem tároljuk el.
    const NOTION_STATUS_MAP = {
        'Telefonra Vár': 'Telefonra Vár',
        'Folyamatban': 'Elemzés',
        'Függő (Visszatérni)': 'Inaktív',
        'Befejezve (Ügyfél)': 'Lezárt – Ügyfél',
        'Befejezve (MT)': 'Lezárt – Ügyfél',
        'Befejezve (Nem Ügyfél)': 'Lezárt – Nem ügyfél',
        'Befejezve (Nem MT)': 'Lezárt – Nem ügyfél',
    };
    // RFC 4180 szerinti CSV: idézőjeles mezők, bennük vessző, sortörés és "" escape.
    function parseCsv(text){
        const rows = []; let row = [], field = '', q = false;
        const s = String(text || '').replace(/^﻿/, '');
        for(let i = 0; i < s.length; i++){
            const c = s[i];
            if(q){
                if(c === '"'){ if(s[i+1] === '"'){ field += '"'; i++; } else q = false; }
                else field += c;
            } else if(c === '"') q = true;
            else if(c === ','){ row.push(field); field = ''; }
            else if(c === '\n'){ row.push(field); rows.push(row); row = []; field = ''; }
            else if(c !== '\r') field += c;
        }
        if(field !== '' || row.length){ row.push(field); rows.push(row); }
        return rows.filter(r => r.some(v => String(v).trim() !== ''));
    }
    const notionBool = v => ['yes','true','igen','x','✓','checked'].includes(String(v||'').trim().toLowerCase());
    const phoneKey = v => String(v||'').replace(/\D/g,'').replace(/^36/,'').replace(/^06/,'');
    const nameKey = v => String(v||'').trim().toLowerCase().replace(/\s+/g,' ');
    // Egy Notion CSV sorból ügyfél-rekord. Ismeretlen oszlopokat figyelmen kívül hagy.
    function notionRowToClient(get){
        const status = regStatusNorm(NOTION_STATUS_MAP[String(get('Status')||'').trim()] || '');
        const mt = notionBool(get('MT'));
        const notes = [];
        if(get('E Időpontja')) notes.push('Elemzés időpontja: ' + get('E Időpontja'));
        if(get('TA Időpontja')) notes.push('Tanácsadás időpontja: ' + get('TA Időpontja'));
        if(get('E/T/SZ/F - Időpont')) notes.push(get('E/T/SZ/F - Időpont'));
        const r = {
            name: String(get('Név')||'').trim(),
            phone: String(get('Telefonszám')||'').trim(),
            ajanlo: String(get('Ajánló Személy')||'').trim(),
            lakhely: String(get('Lakhely') || get('Település') || '').trim(),
            munkatars: String(get('Munkatárs')||'').trim(),
            status, tp: notionBool(get('TP')), mt,
            ajanlasok: (() => { const n = parseFloat(String(get('Ajánlás')||'').replace(',','.')); return isNaN(n) || n <= 0 ? '' : String(n); })(),
            elemzes: notionBool(get('E ID Biztositása')),
            tanacsadas: notionBool(get('TA ID Biztositása')),
            portal: false,
            details: notes.length ? { megjegyzes: notes.join(' · ') } : {},
            celok: {},
        };
        if(notionBool(get('Kiértékelő Telefon'))) r.kiertekelo = { status:'elvegezve', advisor:'', topic:'', amount:'', feedback:'' };
        if(mt) r.toborzas = { minoseg:'', modja:'', megjegyzes:'', hivasok:[], idopontok:[] };
        return r;
    }
    // A vezető kiértékelő-eredménye a Notionben kommentként él, mindig ezzel a
    // fejléccel. Csak akkor bontjuk mezőkre, ha a fejléc tényleg ott van –
    // szabad szövegből NEM találgatunk, az a jegyzetek közt marad.
    //
    //   Kiértékelő Telefon eredménye:
    //   • 10/9
    //   • Téma: Mindenről is (Pénzügyi védelem Önnek, Befektetés
    //   • Összeg: 100e
    const KT_RESULT_RE = /ki[eé]rt[eé]kel[őo]\s*telefon\s*eredm[eé]nye/i;
    function parseKtResult(text){
        const t = String(text || '');
        if(!KT_RESULT_RE.test(t)) return null;
        // A felsorolásjel többféle lehet (•, -, –, *), a sor elején állhat szóköz,
        // és a Notionből félkövér (**) jelölés is jöhet.
        const lines = t.split(/\r?\n/)
            .map(l => l.replace(/\*\*/g, '').replace(/^[\s•\-–*·]+/, '').trim())
            .filter(Boolean);
        const out = { pont:'', tema:'', osszeg:'' };
        const rest = [];
        for(const line of lines){
            if(KT_RESULT_RE.test(line)) continue;
            const m = line.match(/^t[eé]ma\s*:\s*(.+)$/i);
            if(m){ if(!out.tema) out.tema = m[1].trim(); continue; }
            const a = line.match(/^[öo]sszeg\s*:\s*(.+)$/i);
            if(a){ if(!out.osszeg) out.osszeg = a[1].trim(); continue; }
            const e = line.match(/^(?:[ée]rt[ée]kel[ée]s|pont(?:sz[áa]m)?)\s*:\s*(.+)$/i);
            if(e){ if(!out.pont) out.pont = e[1].trim(); continue; }
            rest.push(line);
        }
        // A címke nem mindig van kiírva – a gyakoribb alak három puszta
        // felsorolás: értékelés, téma, összeg, ebben a sorrendben. A címkézetlen
        // sorok ezért sorban töltik a még üres mezőket.
        for(const line of rest){
            const slot = ['pont','tema','osszeg'].find(k => !out[k]);
            if(!slot) break;
            out[slot] = line;
        }
        return (out.pont || out.tema || out.osszeg) ? out : null;
    }

    // Egy sor a kinyert Notion JSON-ból. Csak ismert mezőket engedünk át (a
    // Firestore-ba ne szivárogjon be semmi, amit az app nem kezel), a jegyzeteket
    // és a kiértékelő-eredményt pedig itt hozzuk a saját alakjukra.
    function notionJsonToClient(o){
        const s  = v => String(v == null ? '' : v).trim();
        const b  = v => v === true || v === 'true' || v === 1;
        const src = (o && typeof o === 'object') ? o : {};
        const det = (src.details && typeof src.details === 'object') ? src.details : {};
        const DET_KEYS = ['eletkor','telepules','miert','lakas','foglalkozas','gyerekek','megjegyzes'];
        const details = {};
        DET_KEYS.forEach(k => { if(s(det[k])) details[k] = s(det[k]); });
        const r = {
            name: s(src.name), phone: s(src.phone), ajanlo: s(src.ajanlo), lakhely: s(src.lakhely),
            munkatars: s(src.munkatars), status: regStatusNorm(s(src.status)),
            tp: b(src.tp), mt: b(src.mt), elemzes: b(src.elemzes), tanacsadas: b(src.tanacsadas),
            portal: b(src.portal), ajanlasok: s(src.ajanlasok),
            details, celok: {},
            kezeloNev: s(src.kezeloNev),
        };
        // A "Település" és a "Lakhely" ugyanaz az adat – egy mezőbe kerül.
        if(!r.lakhely && details.telepules) r.lakhely = details.telepules;
        delete details.telepules;
        const cel = (src.celok && typeof src.celok === 'object') ? src.celok : {};
        ['rovid','kozep','hosszu'].forEach(k => { if(s(cel[k])) r.celok[k] = s(cel[k]); });

        // Jegyzetek. Amelyikben ott a "Kiértékelő Telefon eredménye" fejléc, az
        // nem jegyzet: az a vezetői eredmény, és a Kiértékelő fülre kerül.
        let er = null;
        const notes = [];
        (Array.isArray(src.jegyzetek) ? src.jegyzetek : []).forEach((n, i) => {
            const text = s(n && n.text); if(!text) return;
            const kt = parseKtResult(text);
            if(kt && !er){ er = Object.assign(kt, { at: s(n.at), byName: s(n.byName) }); return; }
            notes.push({ id: s(n.id) || ('imp' + Date.now().toString(36) + i),
                         text, at: s(n.at) || new Date().toISOString(),
                         byUid: '', byName: s(n.byName) });
        });
        if(notes.length) r.jegyzetek = notes;

        const k = (src.kiertekelo && typeof src.kiertekelo === 'object') ? src.kiertekelo : null;
        if(k || er){
            r.kiertekelo = { status: (k && k.status === 'fuggo') ? 'fuggo' : 'elvegezve',
                             advisor: s(k && k.advisor), topic: s(k && k.topic),
                             amount: s(k && k.amount), feedback: s(k && k.feedback) };
            const kEr = (k && k.eredmeny && typeof k.eredmeny === 'object') ? k.eredmeny : null;
            const use = er || kEr;
            if(use && (s(use.pont) || s(use.tema) || s(use.osszeg))){
                r.kiertekelo.eredmeny = { pont: s(use.pont), tema: s(use.tema), osszeg: s(use.osszeg),
                                          at: s(use.at), byName: s(use.byName) };
            }
        }
        if(r.mt) r.toborzas = { minoseg:'', modja:'', megjegyzes:'', hivasok:[], idopontok:[] };
        return r;
    }
    function renderAdmImport(cont){
        const me = window.sfCurrentUser || {};
        const emps = (window.sfEmployeesList || []);
        const ownerOpts = (emps.length ? emps : [{ uid: me.uid, email: me.email, name: me.name }])
            .map(e => `<option value="${escM(e.uid||'')}"${(e.uid===me.uid)?' selected':''}>${escM(e.name||e.email||'')}</option>`).join('');
        // MINDEN import ezen az egy lapon van – ügyfelek, jegyzetek, pénzügyek.
        // Külön kártya mindegyiknek, mert egészen más fájlt és más célt takarnak.
        cont.innerHTML = `
        <div class="card" style="margin-bottom:14px;"><div class="card-body">
            <div class="adm-section-title">Jegyzetek – Notion (ZIP)</div>
            <p style="font-size:12px;color:var(--muted);line-height:1.6;margin:0 0 12px;">
                A Notion <b>„Markdown &amp; CSV”</b> exportja, az oldalak szövegével és a képekkel együtt.
                Az export ablakában az <b>„Include content” legyen „Everything”</b>, különben csak a
                táblázat jön le, a jegyzetek szövege nem. A jegyzetek a <b>saját</b> fiókodba kerülnek –
                rajtad kívül senki nem látja őket.
            </p>
            <button class="btn primary" id="admJgImport" style="background:var(--blue);color:#fff;border-color:var(--blue);">Jegyzet-import megnyitása</button>
        </div></div>

        <div class="card" style="margin-bottom:14px;"><div class="card-body">
            <div class="adm-section-title">Célok – Notion Goal Planner (ZIP)</div>
            <p style="font-size:12px;color:var(--muted);line-height:1.6;margin:0 0 12px;">
                A Goal Planner céljait tartalmazó adatbázis oldalán: <b>••• → Export</b>, <b>„Markdown &amp; CSV”</b>, az
                <b>„Include content” legyen „Everything”</b>. Minden mező átjön (terület, típus, nehézség, év, státusz,
                dátum, kapcsolódó célok, leírás). A <b>Szakmai</b> területű célokat a vezetőd is látja, minden más a privát
                részedbe kerül. Újra behozva a meglévő célok frissülnek, nem duplázódnak.
            </p>
            <button class="btn primary" id="admCelImport" style="background:var(--blue);color:#fff;border-color:var(--blue);">Cél-import megnyitása</button>
        </div></div>

        <div class="card" style="margin-bottom:14px;"><div class="card-body">
            <div class="adm-section-title">Pénzügyek – tranzakciók (CSV)</div>
            <p style="font-size:12px;color:var(--muted);line-height:1.6;margin:0 0 12px;">
                Költések és bevételek egy másik alkalmazásból vagy a bankodból (Spendee, Wallet, Revolut, bankszámla-kivonat).
                Az oszlopokat, a kategóriákat és a tárcákat felismeri, beolvasás előtt mindent átállíthatsz.
                A tételek a <b>saját</b> Tranzakcióid közé kerülnek, és a Tervező tény-oszlopai is frissülnek belőlük.
                Ugyanazt a fájlt újra beolvasva a már meglévő tételeket kihagyja.
            </p>
            <button class="btn primary" id="admPzTranzImport" style="background:var(--blue);color:#fff;border-color:var(--blue);">Tranzakció-import megnyitása</button>
        </div></div>

        <div class="card" style="margin-bottom:14px;"><div class="card-body">
            <div class="adm-section-title">Pénzügyek – éves terv (JSON)</div>
            <p style="font-size:12px;color:var(--muted);line-height:1.6;margin:0 0 12px;">
                Egy év pénzügyi adatainak beolvasása JSON-ból. A meglévő évek érintetlenül maradnak –
                csak a fájlban szereplő év(ek) íródnak felül.
            </p>
            <button class="btn primary" id="admPzImport" style="background:var(--blue);color:#fff;border-color:var(--blue);">Pénzügy-import megnyitása</button>
        </div></div>

        <div class="card"><div class="card-body">
            <div class="adm-section-title">Ügyfelek / MT potenciál (ZIP, CSV, JSON vagy Excel-pipeline)</div>
            <p style="font-size:12px;color:var(--muted);line-height:1.6;margin:0 0 14px;">
                <b>ZIP (ajánlott):</b> Notionben az „… – Ügyfél / MT Potenciál” adatbázison <b>••• → Export → Markdown &amp; CSV</b>,
                „Include content: Everything” – az ügyféloldalak (md) adataival és szövegével együtt. Ha az ügyfél már fent van,
                csak a hiányzó adatait és a még nem szereplő jegyzetét teszi fel; ha nincs, újként veszi fel.
                <b>CSV:</b> Notionben az „… – Ügyfél / MT Potenciál” adatbázison
                <b>••• → Export → Markdown &amp; CSV</b> – ez csak a táblázat oszlopait hozza.
                <b>JSON:</b> a kinyert fájl, amiben az oldalak szövege és a kommentek is benne vannak –
                ezek jegyzetként kerülnek az ügyfélhez, a kiértékelő telefon eredménye pedig a Kiértékelő fülre.
                Az <b>MT</b> jelölésű sorok a 2 órás füzetbe kerülnek, a többi a 10 percesbe.
                <b>Excel (xlsx):</b> „Pipeline” táblázat (Ügyfél, Munkatárs, Dátum, Termék, Díj, Gyakoriság, EH, esély, befizetve/off, termelési hónap) –
                ügyfelenként összevonva, a termékek az adatlap „Ügyletek” fülére kerülnek; a kezelőt munkatársanként választhatod.
                Az adat közvetlenül a böngésződből megy a közös adatbázisba.
            </p>
            <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px;">
                <label style="font-size:11.5px;font-weight:700;color:var(--muted);">Kezelő:</label>
                <select id="impOwner" style="padding:8px 10px;border:1px solid var(--border);border-radius:8px;font-family:inherit;font-size:12px;min-width:200px;">${ownerOpts}</select>
                <input type="file" id="impFile" accept=".zip,.csv,.json,.xlsx,.xls,application/zip,text/csv,application/json" style="font-size:12px;">
            </div>
            <div id="impPreview"></div>
        </div></div>`;
        document.getElementById('admJgImport').addEventListener('click', () => jgOpenImport());
        // A cél-import a Célok oldalon fut (ott látszik utána az eredmény): átlépünk, és betöltés után nyílik.
        document.getElementById('admCelImport').addEventListener('click', () => {
            clImportUtana = true;
            const a = document.querySelector('.nav a[data-page="celok"]'); if(a) a.click();
        });
        document.getElementById('admPzTranzImport').addEventListener('click', () => {
            if(typeof window.pzOpenTranzImport === 'function') window.pzOpenTranzImport();
            else alert('A tranzakció-import most nem érhető el – tölts újra az oldalon.');
        });
        document.getElementById('admPzImport').addEventListener('click', () => {
            // A pénzügyi rész a klasszikus szkriptben él, ezért globálisan érjük el.
            if(typeof window.pzOpenImport === 'function') window.pzOpenImport();
            else alert('A pénzügyi import most nem érhető el – tölts újra az oldalon.');
        });

        const prev = document.getElementById('impPreview');
        let pending = [];
        const impErr = msg => { prev.innerHTML = `<div style="color:var(--red);font-size:12px;">${msg}</div>`; };

        // Beolvasott sorok → előnézet + import gomb. A CSV és a JSON ág ugyanide fut be.
        // ---- ZIP: a Notion „Markdown & CSV” exportja – ügyféloldalak (md) + az adatbázis CSV-je ----
        // Az md eleje: „# Név”, utána „Mező: érték” sorok, aztán az oldal szövege (az jegyzet lesz).
        function impMdBol(szoveg, fajlnev){
            const sorok = String(szoveg || '').replace(/^﻿/, '').split(/\r?\n/);
            let i = 0; while(i < sorok.length && !sorok[i].trim()) i++;
            let nev = '';
            if(i < sorok.length && /^#\s+/.test(sorok[i])){ nev = sorok[i].replace(/^#\s+/, '').trim(); i++; }
            if(!nev) nev = jgClean(String(fajlnev || '').split('/').pop());
            while(i < sorok.length && !sorok[i].trim()) i++;
            const props = {};
            for(; i < sorok.length; i++){
                const m = sorok[i].match(/^([^:\n#*>\-][^:\n]{0,40}):\s*(.*)$/);
                if(!m) break;
                props[m[1].trim()] = m[2].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/%20/g, ' ').trim();
            }
            const torzs = sorok.slice(i).join('\n').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim();
            return { nev, props, torzs };
        }
        // A Notion-oldal törzse tagolt: „# Adatok:” alatt „- *Életkor: 31*” sorok, „# Elemzés / Célok:” alatt a célok.
        // Ezek az ügyfél mezőibe kerülnek; jegyzet csak abból lesz, ami ezeken kívül marad.
        const ekezetNelkul = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
        function impTorzsBontas(torzs){
            const ki = { details: {}, celok: {}, lakhely: '', phone: '', ajanlo: '', maradek: '' };
            const sorok = String(torzs || '').split(/\r?\n/);
            let szakasz = '', marad = [];
            const tisztit = v => String(v || '').replace(/[*_`]+/g, '').replace(/\s+/g, ' ').trim();
            for(const nyers of sorok){
                const sor = nyers.trim();
                const fej = sor.match(/^#{1,6}\s*(.+?)\s*:?\s*$/);
                if(fej){ const n = ekezetNelkul(tisztit(fej[1])); szakasz = /^adatok/.test(n) ? 'adat' : /elemzes|cel/.test(n) ? 'cel' : ''; if(!szakasz) marad.push(nyers); continue; }
                if(/^(-{3,}|\*{3,}|_{3,})$/.test(sor)) continue;
                const m = szakasz && sor.match(/^[-*•]\s*(.+)$/);
                if(m){
                    const t = tisztit(m[1]), kp = t.indexOf(':');
                    if(kp > 0){
                        const cim = ekezetNelkul(t.slice(0, kp)), ert = t.slice(kp + 1).trim();
                        if(!ert) continue;                       // üres mező („- *Miért gondolt rá:*”)
                        if(szakasz === 'cel'){
                            if(/rovid/.test(cim)){ ki.celok.rovid = ert; continue; }
                            if(/kozep/.test(cim)){ ki.celok.kozep = ert; continue; }
                            if(/hosszu/.test(cim)){ ki.celok.hosszu = ert; continue; }
                        } else {
                            if(/gyerek/.test(cim)){ const n = parseInt(ert, 10);
                                ki.details.gyerekek = isNaN(n) ? ert : n <= 0 ? 'Nincs gyermeke' : n >= 4 ? '4 vagy több gyermek' : n + ' gyermek'; continue; }
                            if(/eletkor/.test(cim)){ const n = ert.match(/\d+/); if(n){ ki.details.eletkor = n[0]; continue; } }
                            if(/telepules|lakhely|varos/.test(cim) && !/helyzet/.test(cim)){ ki.lakhely = ert; continue; }
                            if(/miert/.test(cim)){ ki.details.miert = ert; continue; }
                            if(/lakashelyzet|csaladi/.test(cim)){
                                const csal = RD_LAKAS_OPTS.find(o => ekezetNelkul(o) === ekezetNelkul(ert)), lak = RD_LAKHELYZET_OPTS.find(o => ekezetNelkul(o[0]) === ekezetNelkul(ert));
                                if(lak) ki.details.lakhelyzet = lak[0]; else ki.details.lakas = csal || ert; continue; }
                            if(/foglalkozas/.test(cim)){ ki.details.foglalkozas = ert; continue; }
                            if(/honnan/.test(cim)){ ki.details.honnan = ert; continue; }

                            if(/megjegyzes/.test(cim)){ ki.details.megjegyzes = ert; continue; }
                            if(/telefon/.test(cim)){ ki.phone = ert; continue; }
                            if(/ajanlo/.test(cim)){ ki.ajanlo = ert; continue; }
                        }
                    }
                }
                if(sor || marad.length) marad.push(nyers);
            }
            ki.maradek = marad.join('\n').replace(/\n{3,}/g, '\n\n').trim();
            return ki;
        }
        const notionTagolt = t => /^#{1,6}\s*adatok\s*:?\s*$/im.test(String(t || '')) || /^#{1,6}\s*elemz[eé]s\s*\/\s*c[eé]lok/im.test(String(t || ''));
        const IMP_KULCS = ['Telefonszám', 'Status', 'Ajánló Személy', 'MT', 'TP', 'Lakhely', 'Település', 'Munkatárs', 'Ajánlás'];
        const jegyKulcs = t => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();
        function impZipUgyfelek(fajlok){
            const dec = new TextDecoder('utf-8');
            // az adatbázis CSV-je (ha van): név szerint az oszlopai
            const csvSor = new Map();
            fajlok.filter(x => /\.csv$/i.test(x.name)).forEach(x => {
                let rows; try { rows = parseCsv(dec.decode(x.data)); } catch(_){ return; }
                if(rows.length < 2) return;
                const head = rows[0].map(h => String(h).trim()); if(!head.includes('Név')) return;
                rows.slice(1).forEach(r => { const o = {}; head.forEach((h, j) => { if(o[h] === undefined) o[h] = r[j]; }); if(o['Név']) csvSor.set(nameKey(o['Név']), o); });
            });
            const ki = new Map();
            fajlok.filter(x => /\.md$/i.test(x.name)).forEach((x, n) => {
                const md = impMdBol(dec.decode(x.data), x.name), k = nameKey(md.nev);
                const csv = csvSor.get(k) || {};
                // csak az ügyféloldalak: amelyiknek ügyfél-mezője van, vagy szerepel az adatbázis CSV-jében
                if(!IMP_KULCS.some(p => md.props[p] !== undefined) && !csvSor.has(k)) return;
                const get = p => p === 'Név' ? md.nev : (md.props[p] !== undefined && md.props[p] !== '' ? md.props[p] : (csv[p] || ''));
                const c = notionRowToClient(get); if(!c.name) return;
                if(md.torzs){
                    const bt = impTorzsBontas(md.torzs);
                    c.details = Object.assign({}, bt.details, c.details || {});
                    c.celok = Object.assign({}, bt.celok, c.celok || {});
                    if(!c.lakhely && bt.lakhely) c.lakhely = bt.lakhely;
                    if(!c.phone && bt.phone) c.phone = bt.phone;
                    if(!c.ajanlo && bt.ajanlo) c.ajanlo = bt.ajanlo;
                    const kt = parseKtResult(bt.maradek);
                    if(kt) c.kiertekelo = Object.assign(c.kiertekelo || { status:'elvegezve', advisor:'', topic:'', amount:'', feedback:'' }, { eredmeny: Object.assign(kt, { at:'', byName:'' }) });
                    else if(bt.maradek) c.jegyzetek = [{ id: 'md' + Date.now().toString(36) + n, text: bt.maradek, at: new Date().toISOString(), byUid: '', byName: 'Notion' }];
                }
                ki.set(k, c);
            });
            // ami csak a CSV-ben van (nincs hozzá md), az is jöjjön
            csvSor.forEach((o, k) => { if(!ki.has(k)){ const c = notionRowToClient(p => o[p] || ''); if(c.name) ki.set(k, c); } });
            return [...ki.values()];
        }
        // Meglévő ügyfélnél csak a hiányzó adat: üres mezők, hiányzó részletek, még nem szereplő jegyzet, kiértékelő-eredmény.
        function impHianyzo(ex, c){
            const patch = {}, mi = [];
            [['phone', 'telefon'], ['ajanlo', 'ajánló'], ['lakhely', 'település'], ['munkatars', 'munkatárs'], ['ajanlasok', 'ajánlások']].forEach(([f, n]) => {
                if(!String(ex[f] || '').trim() && String(c[f] || '').trim()){ patch[f] = c[f]; mi.push(n); } });
            const exD = ex.details || {}, ujD = {};
            Object.keys(c.details || {}).forEach(k => { if(!String(exD[k] || '').trim() && String(c.details[k] || '').trim()) ujD[k] = c.details[k]; });
            if(Object.keys(ujD).length){ patch.details = Object.assign({}, exD, ujD); mi.push('részletek'); }
            const exC = ex.celok || {}, ujC = {};
            Object.keys(c.celok || {}).forEach(k => { if(!String(exC[k] || '').trim() && String(c.celok[k] || '').trim()) ujC[k] = c.celok[k]; });
            if(Object.keys(ujC).length){ patch.celok = Object.assign({}, exC, ujC); mi.push('célok'); }
            // a korábbi importból egy-az-egyben jegyzetbe került Notion-oldal („# Adatok:” …) – az adatai a mezőkbe mennek, a jegyzet törlődik
            const regiTagolt = (Array.isArray(ex.jegyzetek) ? ex.jegyzetek : []).filter(m => m.byName === 'Notion' && notionTagolt(m.text));
            regiTagolt.forEach(m => { const bt = impTorzsBontas(m.text);
                Object.keys(bt.details).forEach(k => { const cel = patch.details || Object.assign({}, exD); if(!String(cel[k] || '').trim()){ cel[k] = bt.details[k]; patch.details = cel; } });
                Object.keys(bt.celok).forEach(k => { const cel = patch.celok || Object.assign({}, exC); if(!String(cel[k] || '').trim()){ cel[k] = bt.celok[k]; patch.celok = cel; } });
                if(bt.lakhely && !String(ex.lakhely || '').trim() && !patch.lakhely) patch.lakhely = bt.lakhely; });
            const exJ = (Array.isArray(ex.jegyzetek) ? ex.jegyzetek : []).filter(m => !regiTagolt.includes(m));
            const ujJ = (c.jegyzetek || []).filter(n => !exJ.some(m => jegyKulcs(m.text) === jegyKulcs(n.text) || jegyKulcs(m.text).includes(jegyKulcs(n.text))));
            if(ujJ.length || regiTagolt.length){ patch.jegyzetek = exJ.concat(ujJ); if(ujJ.length) mi.push('jegyzet'); }
            if(regiTagolt.length){ mi.push('Notion-jegyzet adatokká alakítva'); if(patch.details && !mi.includes('részletek')) mi.push('részletek'); if(patch.celok && !mi.includes('célok')) mi.push('célok'); }
            if(c.kiertekelo && c.kiertekelo.eredmeny && !(ex.kiertekelo && ex.kiertekelo.eredmeny)){
                patch.kiertekelo = Object.assign({}, ex.kiertekelo || {}, c.kiertekelo); mi.push('kiértékelő'); }
            // státusz-javítás: a régi (kettébontás előtti) „Lezárt” mind „Lezárt – Ügyfél” lett – a Notion szerinti „Nem ügyfél” ezt helyreteszi;
            // az üres / „Új” státusz a Notionéből töltődik
            const exSt = regStatusNorm(ex.status), cSt = c.status || '';
            if(cSt && cSt !== exSt && exSt !== 'Archív' && (cSt === 'Lezárt – Nem ügyfél' || !exSt || exSt === 'Új')){ patch.status = cSt; mi.push('státusz → ' + cSt); }
            return { patch, mi };
        }
        function impZipElonezet(all){
            if(!all.length){ impErr('A ZIP-ben nem találtam ügyféloldalt. Az „… – Ügyfél / MT Potenciál” adatbázis „Markdown & CSV” exportját válaszd, „Include content: Everything” beállítással.'); return; }
            const meglevo = new Map(); (window.sfAllClients || []).forEach(x => { const k = nameKey(x.name); if(k && !meglevo.has(k)) meglevo.set(k, x); });
            if(!meglevo.size){ impErr('Az ügyféllista még nem töltődött be (vagy üres) – így mindenki újként kerülne be, duplikálva. Várj pár másodpercet / frissítsd az oldalt, és válaszd ki újra a fájlt.'); return; }
            const ujak = [], frissit = [], nincs = [];
            // diagnosztika: a Notion szerint „Nem ügyfél” sorok most milyen státuszban vannak az appban
            const nemDiag = {}; all.filter(c => c.status === 'Lezárt – Nem ügyfél').forEach(c => { const ex = meglevo.get(nameKey(c.name));
                const k = ex ? (regStatusNorm(ex.status) || '(üres)') : 'nincs az appban'; nemDiag[k] = (nemDiag[k] || 0) + 1; });
            all.forEach(c => { const ex = meglevo.get(nameKey(c.name));
                if(!ex){ ujak.push(c); return; }
                const h = impHianyzo(ex, c); if(Object.keys(h.patch).length) frissit.push({ ex, c, ...h }); else nincs.push(c); });
            const td = 'style="padding:5px 8px;border-top:1px solid var(--border)"';
            const sorok = [...frissit.map(x => `<tr><td ${td}>${escM(x.c.name)}</td><td ${td}><span style="color:#1f5fd0;font-weight:600">kiegészül</span></td><td ${td}>${escM(x.mi.join(', '))}</td></tr>`),
                           ...ujak.map(c => `<tr><td ${td}>${escM(c.name)}</td><td ${td}><span style="color:var(--green);font-weight:600">új</span></td><td ${td}>${c.mt ? '2 órás füzet' : '10 perces füzet'}${(c.jegyzetek || []).length ? ' · jegyzettel' : ''}</td></tr>`)];
            prev.innerHTML = `
                <div style="display:flex;gap:18px;flex-wrap:wrap;font-size:12px;margin-bottom:12px;">
                    <span>A fájlban: <b>${all.length}</b> ügyfél</span>
                    ${Object.keys(nemDiag).length ? `<span style="color:#b91c1c;">Notion szerint „Nem ügyfél”: <b>${Object.values(nemDiag).reduce((a, b) => a + b, 0)}</b> – az appban most: ${Object.entries(nemDiag).map(([k, n]) => `${escM(k)} ${n}`).join(', ')}</span>` : ''}
                    <span style="color:#b91c1c;">Státusz-javítás: <b>${frissit.filter(x => x.patch.status).length}</b></span>
                    <span style="color:var(--green);">Új: <b>${ujak.length}</b></span>
                    <span style="color:#1f5fd0;">Kiegészül: <b>${frissit.length}</b></span>
                    <span style="color:var(--muted);">Már minden megvan: <b>${nincs.length}</b></span>
                </div>
                ${sorok.length ? `<div style="overflow:auto;max-height:320px;border:1px solid var(--border);border-radius:10px;margin-bottom:14px;">
                    <table style="width:100%;border-collapse:collapse;font-size:12px;"><thead><tr style="background:var(--bg);"><th style="text-align:left;padding:7px 8px;">Név</th><th style="text-align:left;padding:7px 8px;">Mi történik</th><th style="text-align:left;padding:7px 8px;">Részlet</th></tr></thead>
                    <tbody>${sorok.join('')}</tbody></table></div>
                    <button class="btn primary" id="impZipGo" style="background:var(--blue);color:#fff;border-color:var(--blue);">Mehet: ${ujak.length} új, ${frissit.length} kiegészítés</button>
                    <span id="impStat" style="margin-left:12px;font-size:12px;color:var(--muted);"></span>`
                : `<div style="color:var(--muted);font-size:12px;">Nincs teendő – minden ügyfél és adat már fent van.</div>`}`;
            const go = document.getElementById('impZipGo'); if(!go) return;
            go.addEventListener('click', async () => {
                const uid = document.getElementById('impOwner').value;
                const emp = emps.find(x => x.uid === uid) || { uid: me.uid, email: me.email, name: me.name };
                if(!confirm(`${ujak.length} új ügyfél (ide: ${emp.name || emp.email}) és ${frissit.length} meglévő kiegészítése. Mehet?`)) return;
                go.disabled = true;
                const stat = document.getElementById('impStat'); let ok = 0, fr = 0, fail = 0;
                const ossz = ujak.length + frissit.length;
                for(const x of frissit){
                    try { await window.sfSaveClientAsync(x.ex.id, x.patch); Object.assign(x.ex, x.patch);
                        const ri = registry.findIndex(r => r.id === x.ex.id); if(ri >= 0) Object.assign(registry[ri], x.patch); fr++; }
                    catch(err){ fail++; }
                    stat.textContent = `${ok + fr + fail} / ${ossz}…`;
                }
                for(const c of ujak){
                    const own = (c.kezeloNev && emps.find(x => nameKey(x.name) === nameKey(c.kezeloNev))) || emp;
                    const row = Object.assign({}, c); delete row.kezeloNev;
                    const payload = Object.assign(row, { ownerUid: own.uid || '', ownerEmail: own.email || '', ownerName: own.name || own.email || '' });
                    try { const id = await window.sfAddClient(payload); if(id){ ok++; (window.sfAllClients = window.sfAllClients || []).push(Object.assign({ id }, payload)); } else fail++; }
                    catch(err){ fail++; }
                    stat.textContent = `${ok + fr + fail} / ${ossz}…`;
                }
                try { store.save('sf_registry', registry); } catch(_){}
                stat.textContent = `Kész: ${ok} új, ${fr} kiegészítve${fail ? `, ${fail} sikertelen` : ''}.`;
                if(typeof window.sfShowUgyfelek === 'function') window.sfShowUgyfelek();
            });
        }
        function impPreviewRows(all){
            // Duplikátum-szűrés: a már meglévő ügyfelek név + telefon alapján.
            const existing = new Set((window.sfAllClients || []).map(c => nameKey(c.name)+'|'+phoneKey(c.phone)));
            const seen = new Set();
            pending = all.filter(c => {
                const k = nameKey(c.name)+'|'+phoneKey(c.phone);
                if(existing.has(k) || seen.has(k)) return false;
                seen.add(k); return true;
            });
            const skipped = all.length - pending.length;
            const mtN = pending.filter(c => c.mt).length;
            const noteN = pending.reduce((s,c) => s + (Array.isArray(c.jegyzetek) ? c.jegyzetek.length : 0), 0);
            const ktN = pending.filter(c => c.kiertekelo && c.kiertekelo.eredmeny).length;
            const sample = pending.slice(0, 8).map(c =>
                `<tr><td style="padding:5px 8px;">${escM(c.name)}</td><td style="padding:5px 8px;">${escM(c.phone)}</td>
                 <td style="padding:5px 8px;">${escM(c.lakhely)}</td><td style="padding:5px 8px;">${escM(c.status||'—')}</td>
                 <td style="padding:5px 8px;">${(c.jegyzetek||[]).length||'—'}</td>
                 <td style="padding:5px 8px;">${c.mt?'2 órás':'10 perces'}</td></tr>`).join('');
            prev.innerHTML = `
                <div style="display:flex;gap:18px;flex-wrap:wrap;font-size:12px;margin-bottom:12px;">
                    <span>Fájlban: <b>${all.length}</b> sor</span>
                    <span style="color:var(--green);">Importálható: <b>${pending.length}</b></span>
                    <span style="color:var(--muted);">Kihagyva (már létezik): <b>${skipped}</b></span>
                    <span>Ebből 2 órás füzet: <b>${mtN}</b></span>
                    ${noteN ? `<span>Jegyzet: <b>${noteN}</b></span>` : ''}
                    ${ktN ? `<span>Kiértékelő eredmény: <b>${ktN}</b></span>` : ''}
                </div>
                ${pending.length ? `<div style="overflow-x:auto;border:1px solid var(--border);border-radius:10px;margin-bottom:14px;">
                    <table style="width:100%;border-collapse:collapse;font-size:11.5px;">
                    <thead><tr style="background:var(--bg);"><th style="text-align:left;padding:7px 8px;">Név</th><th style="text-align:left;padding:7px 8px;">Telefon</th><th style="text-align:left;padding:7px 8px;">Település</th><th style="text-align:left;padding:7px 8px;">Státusz</th><th style="text-align:left;padding:7px 8px;">Jegyzet</th><th style="text-align:left;padding:7px 8px;">Hová</th></tr></thead>
                    <tbody>${sample}</tbody></table>
                </div>
                <div style="color:var(--muted);font-size:11px;margin-bottom:12px;">${pending.length > 8 ? `…és további ${pending.length-8} sor.` : ''}</div>
                <button class="btn primary" id="impGo" style="background:var(--blue);color:#fff;border-color:var(--blue);">${pending.length} ügyfél importálása</button>
                <span id="impStat" style="margin-left:12px;font-size:12px;color:var(--muted);"></span>`
                : `<div style="color:var(--muted);font-size:12px;">Nincs új importálható sor – úgy tűnik, már minden bent van.</div>`}`;
            const go = document.getElementById('impGo');
            if(go) go.addEventListener('click', async () => {
                const sel = document.getElementById('impOwner');
                const uid = sel.value;
                const emp = emps.find(x => x.uid === uid) || { uid: me.uid, email: me.email, name: me.name };
                if(!confirm(`${pending.length} ügyfél importálása ide: ${emp.name || emp.email}?`)) return;
                go.disabled = true;
                const stat = document.getElementById('impStat');
                let ok = 0, fail = 0;
                for(const c of pending){
                    // A JSON-ban benne lehet a Notion "Kezelő" neve – ha azt a munkatársat
                    // ismerjük, hozzá kerül a sor, különben a fent kiválasztotthoz.
                    const own = (c.kezeloNev && emps.find(x => nameKey(x.name) === nameKey(c.kezeloNev))) || emp;
                    const row = Object.assign({}, c); delete row.kezeloNev;
                    const payload = Object.assign(row, { ownerUid: own.uid||'', ownerEmail: own.email||'', ownerName: own.name||own.email||'' });
                    try {
                        const id = await window.sfAddClient(payload);
                        if(id){ ok++; (window.sfAllClients = window.sfAllClients || []).push(Object.assign({ id }, payload)); }
                        else fail++;
                    } catch(err){ fail++; }
                    stat.textContent = `${ok + fail} / ${pending.length}…`;
                }
                stat.textContent = `Kész: ${ok} importálva${fail ? `, ${fail} sikertelen` : ''}.`;
                pending = [];
                if(typeof window.sfShowUgyfelek === 'function') window.sfShowUgyfelek();
            });
        }

        // ---- XLSX: egy másik csapat „Pipeline” táblázata (Google Drive / Excel) ----
        // Egy sor = egy termék (ügylet). Oszlopok: Ügyfél, Munkatárs, Dátum, Termék, Díj, Gyakoriság, EH,
        // (esély 0–1), (súlyozott EH), (befizetve / off), termelési hónap, Megjegyzés. Az ügyfelek
        // ügyfélenként összevonva kerülnek be, az ügyletek az „Ügyletek” fülre; a párok („A és B”) külön ügyfelek, párként összekötve.
        let xlsxP = null;
        const xlsxJs = () => window.XLSX ? Promise.resolve(window.XLSX) : (xlsxP = xlsxP || new Promise((ok, hiba) => {
            const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
            sc.onload = () => ok(window.XLSX); sc.onerror = () => { xlsxP = null; hiba(new Error('Az Excel-olvasó nem töltődött be (nincs internet?).')); };
            document.head.appendChild(sc); }));
        const HO_NEV = ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'];
        const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        function plSorok(XLSX, buf){
            const wb = XLSX.read(buf, { type: 'array', cellDates: true });
            for(const nev of wb.SheetNames){
                const t = XLSX.utils.sheet_to_json(wb.Sheets[nev], { header: 1, raw: true, defval: null });
                const fi = t.findIndex(r => r && r.some(c => /^ügyfél$/i.test(String(c || '').trim())) && r.some(c => /^termék$/i.test(String(c || '').trim())));
                if(fi < 0) continue;
                const fej = t[fi].map(c => String(c || '').trim().toLowerCase()), hol = re => fej.findIndex(c => re.test(c));
                const c = { nev: hol(/^ügyfél$/), mt: hol(/^munkatárs$/), datum: hol(/^dátum$/), termek: hol(/^termék$/), dij: hol(/^díj$/), gyak: hol(/^gyakoriság$/), eh: hol(/^eh$/), ho: hol(/termelési hónap/), megj: hol(/^megjegyzés$/) };
                c.esely = c.eh + 1; c.allapot = c.eh + 3;
                const sorok = [];
                for(const r of t.slice(fi + 1)){
                    const ugyfel = String(r[c.nev] || '').replace(/\s+/g, ' ').trim(); if(!ugyfel) continue;
                    const d = r[c.datum] instanceof Date ? r[c.datum] : null;
                    const es = Number(r[c.esely]), all = String(r[c.allapot] || '').trim().toLowerCase();
                    const allapot = all === 'befizetve' ? 'befizetve' : all === 'off' ? 'nem' : (es === 0 ? 'nem' : 'nyitott');
                    // termelési hónap: év nélkül → az ügylet dátuma utáni első ilyen hónap
                    let ho = ''; const hi = HO_NEV.indexOf(String(r[c.ho] || '').trim().toLowerCase());
                    if(hi >= 0){ const alap = d || new Date(); let ev = alap.getFullYear(); if(hi < alap.getMonth()) ev++; ho = `${ev}-${String(hi + 1).padStart(2, '0')}`; }
                    const m = r[c.megj]; const megj = m instanceof Date ? `${m.getFullYear()}. ${HO_NEV[m.getMonth()]}` : String(m ?? '').trim();
                    const gy = String(r[c.gyak] || '').trim().toLowerCase().replace(/^évi$/, 'éves');
                    sorok.push({ ugyfel, munkatars: String(r[c.mt] || '').replace(/\s+/g, ' ').trim(), datum: d ? ymd(d) : '',
                        u: { termek: String(r[c.termek] || '').trim(), dij: Number(r[c.dij]) || '', gyak: gy, eh: Number(r[c.eh]) || '',
                             esely: isFinite(es) && r[c.esely] !== null ? Math.round(es * 100) : '', allapot, ho, datum: d ? ymd(d) : '', megj } });
                }
                // a munkatárs nevének írásmódja egységes legyen („kun Zoltán” = „Kun Zoltán”): a leggyakoribb alak
                const alak = new Map(); sorok.forEach(x => { const k = nameKey(x.munkatars); const m = alak.get(k) || new Map(); m.set(x.munkatars, (m.get(x.munkatars) || 0) + 1); alak.set(k, m); });
                sorok.forEach(x => { const m = alak.get(nameKey(x.munkatars)); x.munkatars = [...m.entries()].sort((p, q) => q[1] - p[1] || (/^[A-ZÁÉÍÓÖŐÚÜŰ]/.test(q[0]) - /^[A-ZÁÉÍÓÖŐÚÜŰ]/.test(p[0])))[0][0]; });
                return sorok;
            }
            return null;
        }
        // „Varga László és Bóhuczki Viktória” → két név (csak ha mindkét fele legalább két szóból áll)
        const plParBont = n => { const p = n.split(/\s+(?:és|&|\+)\s+/i).map(x => x.trim()).filter(Boolean);
            return p.length === 2 && p.every(x => x.split(' ').length >= 2) ? p : [n]; };
        function plUgyfelek(sorok){
            const m = new Map();
            sorok.forEach(s => { const mtNev = s.munkatars, k = nameKey(s.ugyfel) + '|' + nameKey(mtNev);
                if(!m.has(k)) m.set(k, { nev: s.ugyfel, munkatars: mtNev, ugyletek: [], elso: s.datum });
                const x = m.get(k); x.ugyletek.push(s.u); if(s.datum && (!x.elso || s.datum < x.elso)) x.elso = s.datum; });
            const l = [];
            m.forEach(x => {
                const nevek = plParBont(x.nev);
                const nyitottHo = x.ugyletek.filter(u => u.allapot === 'nyitott' && u.ho).map(u => u.ho).sort()[0] || '';
                const megj = x.ugyletek.filter(u => u.megj).map(u => `${u.termek}: ${u.megj}`).join('\n');
                nevek.forEach((n, j) => l.push({ name: n, munkatars: x.munkatars, elso: x.elso, tervHo: nyitottHo, megj,
                    // a pár ügyletei az első nevű ügyfélhez kerülnek (az EH ne számolódjon kétszer)
                    ugyletek: j === 0 ? x.ugyletek : [], status: ugyStatusz(x.ugyletek), par: nevek.length > 1 ? { nev: nevek[1 - j] } : null, forras: x.nev }));
            });
            return l;
        }
        // munkatárs ↔ fiók: pontos név, vagy a táblázatbeli név minden szava benne van a fiók nevében
        // („Somogyi Mátyás” = „Mátyás András Somogyi”)
        function plEmpKeres(n){
            const k = nameKey(n); if(!k) return null;
            const pontos = emps.find(x => nameKey(x.name) === k); if(pontos) return pontos;
            const sz = k.split(' ').filter(w => w.length > 1); if(sz.length < 2) return null;
            const jo = emps.filter(x => { const t = new Set(nameKey(x.name).split(' ')); return sz.every(w => t.has(w)); });
            return jo.length === 1 ? jo[0] : null;
        }
        function plElonezet(sorok){
            if(!sorok || !sorok.length){ impErr('Ebben az Excelben nem találtam „Ügyfél” és „Termék” fejlécű pipeline-táblát.'); return; }
            const ugyf = plUgyfelek(sorok);
            const meglevo = new Map(); (window.sfAllClients || []).forEach(x => { const k = nameKey(x.name); if(k && !meglevo.has(k)) meglevo.set(k, x); });
            const mtk = [...new Set(ugyf.map(u => u.munkatars || ''))].sort((a, b) => a.localeCompare(b, 'hu'));
            const empOpts = v => `<option value="">— a fent kiválasztott kezelő —</option>` + emps.map(e => `<option value="${escM(e.uid)}"${e.uid === v ? ' selected' : ''}>${escM(e.name || e.email)}</option>`).join('');
            const stDb = {}; ugyf.forEach(u => stDb[u.status] = (stDb[u.status] || 0) + 1);
            const ujDb = ugyf.filter(u => !meglevo.has(nameKey(u.name))).length, parDb = ugyf.filter(u => u.par).length / 2;
            const td = 'style="padding:5px 8px;border-top:1px solid var(--border)"';
            prev.innerHTML = `
                <div style="display:flex;gap:18px;flex-wrap:wrap;font-size:12px;margin-bottom:12px;">
                    <span>Sorok (ügyletek): <b>${sorok.length}</b></span><span>Ügyfél: <b>${ugyf.length}</b></span>
                    <span style="color:var(--green);">Új: <b>${ujDb}</b></span><span style="color:#1f5fd0;">Meglévőhöz ügylet: <b>${ugyf.length - ujDb}</b></span>
                    ${parDb ? `<span>Párok szétbontva: <b>${parDb}</b></span>` : ''}</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:11.5px;margin-bottom:12px;">${Object.entries(stDb).map(([k, n]) => `<span style="background:var(--bg);border-radius:999px;padding:3px 10px;">${escM(k)}: <b>${n}</b></span>`).join('')}</div>
                <div class="adm-section-title" style="margin-top:6px;">Kezelő munkatársanként</div>
                <p style="font-size:12px;color:var(--muted);margin:0 0 8px;">A „Munkatárs” a táblázatból jön. Ha a munkatárs már regisztrált, ő lesz a kezelő; akinek még nincs fiókja, annak ügyfelei a fent kiválasztott kezelőhöz kerülnek (később átadhatók).</p>
                <div style="overflow:auto;max-height:300px;border:1px solid var(--border);border-radius:10px;margin-bottom:14px;"><table style="width:100%;border-collapse:collapse;font-size:12px;">
                    <thead><tr style="background:var(--bg);"><th style="text-align:left;padding:7px 8px;">Munkatárs (táblázat)</th><th style="text-align:left;padding:7px 8px;">Ügyfél</th><th style="text-align:left;padding:7px 8px;">Kezelő</th></tr></thead>
                    <tbody>${mtk.map(n => { const e = plEmpKeres(n);
                        return `<tr><td ${td}>${escM(n || '(nincs megadva)')}</td><td ${td}>${ugyf.filter(u => (u.munkatars || '') === n).length}</td><td ${td}><select data-plmt="${escM(n)}" style="padding:5px 8px;border:1px solid var(--border);border-radius:7px;font:inherit;">${empOpts(e ? e.uid : '')}</select></td></tr>`; }).join('')}</tbody></table></div>
                <button class="btn primary" id="plGo" style="background:var(--blue);color:#fff;border-color:var(--blue);">Mehet: ${ujDb} új ügyfél, ${ugyf.length - ujDb} kiegészítés</button>
                <span id="impStat" style="margin-left:12px;font-size:12px;color:var(--muted);"></span>`;
            document.getElementById('plGo').addEventListener('click', async () => {
                const alap = emps.find(x => x.uid === document.getElementById('impOwner').value) || { uid: me.uid, email: me.email, name: me.name };
                const kez = {}; prev.querySelectorAll('[data-plmt]').forEach(s => { kez[s.dataset.plmt] = emps.find(x => x.uid === s.value) || alap; });
                if(!confirm(`${ugyf.length} ügyfél importálása (${ujDb} új)?`)) return;
                const go = document.getElementById('plGo'); go.disabled = true;
                const stat = document.getElementById('impStat'); let ok = 0, fail = 0, n = 0;
                const ugyK = u => [u.termek, u.datum, u.dij, u.eh].join('|');
                for(const u of ugyf){
                    const own = kez[u.munkatars || ''] || alap, ex = meglevo.get(nameKey(u.name));
                    try {
                        if(ex && ex.id){
                            const regi = ex.ugyletek || [], van = new Set(regi.map(ugyK));
                            const patch = { ugyletek: regi.concat(u.ugyletek.filter(x => !van.has(ugyK(x)))) };
                            if(u.par && !ex.par) patch.par = u.par;
                            if(!ex.tervHo && u.tervHo) patch.tervHo = u.tervHo;
                            await window.sfSaveClientAsync(ex.id, patch); Object.assign(ex, patch); ok++;
                        } else {
                            const payload = { name: u.name, munkatars: u.munkatars, ajanlo: '', phone: '', lakhely: '', status: u.status, tp: false, mt: false,
                                elemzes: true, portal: false, tanacsadas: true, ajanlasok: '', details: u.megj ? { megjegyzes: u.megj } : {}, celok: {},
                                tervHo: u.tervHo, ugyletek: u.ugyletek, ...(u.par ? { par: u.par } : {}), forras: 'Pipeline (Excel)',
                                created: u.elso ? u.elso + 'T12:00:00.000Z' : new Date().toISOString(),
                                ownerUid: own.uid || '', ownerEmail: own.email || '', ownerName: own.name || own.email || '' };
                            const id = await window.sfAddClient(payload);
                            if(id){ ok++; (window.sfAllClients = window.sfAllClients || []).push(Object.assign({ id }, payload)); meglevo.set(nameKey(u.name), Object.assign({ id }, payload)); } else fail++;
                        }
                    } catch(err){ fail++; }
                    stat.textContent = `${++n} / ${ugyf.length}…`;
                }
                stat.textContent = `Kész: ${ok} ügyfél${fail ? `, ${fail} sikertelen` : ''}.`;
                if(typeof window.sfShowUgyfelek === 'function') window.sfShowUgyfelek();
            });
        }
        window.sfPipelineOlvas = async buf => plSorok(await xlsxJs(), buf);   // a teszteknek / máshonnan
        document.getElementById('impFile').addEventListener('change', async e => {
            const f = e.target.files && e.target.files[0];
            if(!f) return;
            if(/\.xlsx?$/i.test(f.name || '')){
                prev.innerHTML = '<div style="color:var(--muted);font-size:12px;">Excel beolvasása…</div>';
                try { plElonezet(plSorok(await xlsxJs(), await f.arrayBuffer())); } catch(err){ impErr('Az Excel nem olvasható: ' + escM(err.message || err)); }
                return;
            }
            if(/\.zip$/i.test(f.name || '')){
                prev.innerHTML = '<div style="color:var(--muted);font-size:12px;">ZIP kibontása…</div>';
                try {
                    if(typeof DecompressionStream === 'undefined') throw new Error('Ez a böngésző nem tud ZIP-et kibontani – próbáld Chrome-ban.');
                    const fajlok = await jgUnzipDeep(await f.arrayBuffer());
                    impZipElonezet(impZipUgyfelek(fajlok));
                } catch(err){ impErr('A ZIP nem olvasható: ' + escM(err.message || err)); }
                return;
            }
            const reader = new FileReader();
            reader.onload = () => {
                const txt = String(reader.result || '');
                const isJson = /\.json$/i.test(f.name || '') || /^\s*[\[{]/.test(txt);
                let all;
                if(isJson){
                    let raw;
                    try { raw = JSON.parse(txt); }
                    catch(err){ impErr(`A JSON nem olvasható: ${escM(err.message||err)}`); return; }
                    const arr = Array.isArray(raw) ? raw : (Array.isArray(raw && raw.clients) ? raw.clients : null);
                    if(!arr){ impErr('A JSON nem ügyféllista – tömböt vagy { "clients": [...] } alakot várok.'); return; }
                    all = arr.map(notionJsonToClient).filter(c => c.name);
                } else {
                    let rows;
                    try { rows = parseCsv(txt); }
                    catch(err){ impErr(`A fájl nem olvasható: ${escM(err.message||err)}`); return; }
                    if(rows.length < 2){ impErr('A CSV üres vagy csak fejlécet tartalmaz.'); return; }
                    const head = rows[0].map(h => String(h).trim());
                    if(!head.includes('Név')){
                        impErr(`Nem találom a „Név” oszlopot – biztosan a megfelelő adatbázis CSV exportja ez?<br>Talált oszlopok: ${escM(head.join(', '))}`);
                        return;
                    }
                    const idx = {}; head.forEach((h,i) => { if(idx[h] === undefined) idx[h] = i; });
                    all = rows.slice(1).map(r => notionRowToClient(k => (idx[k] === undefined ? '' : r[idx[k]])))
                              .filter(c => c.name);
                    // CSV: a meglévőket is kiegészíti / a státuszukat javítja (mint a ZIP)
                    impZipElonezet(all); return;
                }
                impPreviewRows(all);
            };
            reader.readAsText(f, 'utf-8');
        });
    }

    // Naptár megjelenés: az esemény-blokkok stílusa a heti/napi nézetben.
    // Megosztott beállítás (config/app.calendarStyle), hogy a csapat ugyanazt lássa.
    const CAL_STYLES = [
        { key:"apple",    name:"Apple",         desc:"A macOS Naptár mintájára: lapos, halvány rács, az esemény a szín halvány tónusa teli bal csíkkal, Apple-színekkel; hétvége szürkén, piros most-vonal." },
        { key:"solid",    name:"Telt szín",     desc:"Az esemény teljes felülete a típus színe, fehér szöveggel. Erős, messziről is jól elkülönülő blokkok." },
        { key:"light",    name:"Világos",       desc:"Halvány, pasztell háttér színes bal szegéllyel és sötét szöveggel. Visszafogottabb, sűrű naptárnál nyugodtabb kép." },
        { key:"gradient", name:"Gradiens",      desc:"A blokk teli felülete átlós színátmenetet kap, a típus színe köré, lágy izzó árnyékkal. Élénkebb, \"prémiumabb\" hatás, mint a lapos telt szín." },
        { key:"split",    name:"Kétszínű sáv",  desc:"A teljes blokk színes marad: felül a cím az alapszínen, egy határozottan sötétebb alsó sávban az időpont/helyszín. Sehol nincs fehér felület – a legerősebb, legszínesebb stílus." },
    ];
    function calStylePreview(style){
        const demo = [["#33b679","Tanácsadás","10:00"],["#039be5","Vezetőségi","12:30"],["#f4511e","Felvételi 1","15:00"]];
        return demo.map(([hex,title,time]) => {
            if (style === "split"){
                const css = `background:${hex};color:#fff;box-shadow:0 3px 10px ${hexToRgba(hex,.4)};`;
                return `<div class="adm-cal-ev ev-split-prev" style="${css}">
                    <div class="ev-split-prev-top"><b>${title}</b></div>
                    <div class="ev-split-prev-bot" style="background:${splitDeepHex(hex)}"><span>${time}</span></div>
                </div>`;
            }
            const css = style === "apple"
                ? `background:${appleBg(hex)};color:${appleTx(hex)};border-left:3px solid ${appleHex(hex)};border-radius:5px;`
                : style === "light"
                ? `background:${tintHex(hex)};color:${deepHex(hex)};border-left:3px solid ${hex};box-shadow:inset 0 0 0 1px ${hexToRgba(hex,.3)};border-radius:7px;`
                : style === "outline"
                    ? `background:#fff;color:${hex};border:1.5px solid ${hex};box-shadow:0 1px 3px rgba(15,47,95,.08);`
                    : style === "gradient"
                        ? `background:linear-gradient(135deg, ${gradTopHex(hex)} 0%, ${hex} 55%, ${gradBotHex(hex)} 100%);color:#fff;box-shadow:0 4px 14px ${hexToRgba(hex,.45)};`
                        : `background:${hex};color:${contrastTextColor(hex)};box-shadow:0 2px 6px ${hexToRgba(hex,.35)};`;
            const timeCss = style === "outline" ? ` style="color:var(--muted)"` : "";
            return `<div class="adm-cal-ev" style="${css}"><b>${title}</b><span${timeCss}>${time}</span></div>`;
        }).join("");
    }
    // Az admin által felvett közös naptárak. A Google Calendar API-ból a
    // naptárlista lekérése külön jogot kíván (a bejelentkezés csak az
    // esemény-jogot kéri), ezért ha az nem megy, kézzel is megadható az
    // azonosító – a Google Naptárban: adott naptár beállításai → "Naptár
    // integrálása" → Naptár azonosítója.
    async function fetchCalendarList(){
        const token = getCalendarToken();
        if (!token) throw new Error("Nincs Google hozzáférés.");
        const res = await fetch("https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=writer&maxResults=250",
            { headers: { Authorization: "Bearer " + token } });
        if (!res.ok) throw await apiError(res, "Naptárlista hiba");
        const data = await res.json();
        return (data.items || []).filter(c => !c.primary).map(c => ({ id: c.id, name: c.summaryOverride || c.summary || c.id }));
    }
    async function saveSharedCalendars(list){
        await saveAppConfig({ sharedCalendars: list });
        currentConfig = Object.assign({}, currentConfig, { sharedCalendars: list });
        window._admCfg = currentConfig;
        renderCalPicker();
        initCalendar();
    }
    function renderAdmSharedCals(host){
        const list = sharedCalendars();
        host.innerHTML = `
            <div class="adm-section-title">Közös naptárak</div>
            <p style="color:var(--muted);font-size:12px;margin:-4px 0 14px;">
                Az itt felvett naptárak mindenkinél megjelennek a naptár tetején lévő választóban.
                Átváltva onnan olvassa és oda is írja az eseményeket – tehát a közös eseményeket
                itt lehet szerkeszteni és meghívni rájuk másokat.</p>
            <div class="adm-cal-list">${list.length ? list.map((c,i) => `
                <div class="adm-cal-row">
                    <div><div class="adm-cal-row-nm">${escM(c.name)}</div><div class="adm-cal-row-id">${escM(c.id)}</div></div>
                    <button class="btn" data-calrm="${i}">Törlés</button>
                </div>`).join("") : `<div style="color:var(--muted);font-size:12px;">Még nincs közös naptár felvéve.</div>`}</div>
            <div class="adm-add-row" style="margin-top:12px;">
                <input id="admCalName" type="text" placeholder="Megjelenő név (pl. Csapat)" autocomplete="off" style="max-width:200px;">
                <input id="admCalId" type="text" placeholder="Naptár azonosítója (…@group.calendar.google.com)" autocomplete="off">
                <button class="btn primary" id="admCalAdd" style="background:var(--blue);color:#fff;border-color:var(--blue);">Hozzáadás</button>
            </div>
            <button class="btn" id="admCalLoad" style="margin-top:10px;">Naptáraim betöltése a Google-ból</button>
            <div id="admCalPick" style="margin-top:10px;"></div>`;
        host.querySelectorAll("[data-calrm]").forEach(b => b.addEventListener("click", async () => {
            const next = list.slice(); next.splice(+b.dataset.calrm, 1);
            try { await saveSharedCalendars(next); renderAdmSharedCals(host); }
            catch(e){ alert("Nem sikerült menteni: " + (e.message || e)); }
        }));
        const add = async (id, name) => {
            id = String(id || "").trim(); name = String(name || "").trim() || id;
            if (!id) return;
            if (list.some(c => c.id === id)){ alert("Ez a naptár már szerepel a listán."); return; }
            try { await saveSharedCalendars(list.concat([{ id, name }])); renderAdmSharedCals(host); }
            catch(e){ alert("Nem sikerült menteni: " + (e.message || e)); }
        };
        host.querySelector("#admCalAdd").addEventListener("click", () =>
            add(host.querySelector("#admCalId").value, host.querySelector("#admCalName").value));
        const loadBtn = host.querySelector("#admCalLoad");
        loadBtn.addEventListener("click", async () => {
            const pick = host.querySelector("#admCalPick");
            loadBtn.disabled = true; pick.innerHTML = '<span style="color:var(--muted);font-size:12px;">Betöltés…</span>';
            try {
                const cals = await fetchCalendarList();
                pick.innerHTML = cals.length
                    ? `<div class="adm-cal-pick">` + cals.map(c =>
                        `<button class="btn" data-caladd="${escM(c.id)}" data-calnm="${escM(c.name)}">+ ${escM(c.name)}</button>`).join("") + `</div>`
                    : '<span style="color:var(--muted);font-size:12px;">Nincs másik írható naptárad.</span>';
                pick.querySelectorAll("[data-caladd]").forEach(b =>
                    b.addEventListener("click", () => add(b.dataset.caladd, b.dataset.calnm)));
            } catch(e){
                pick.innerHTML = `<span style="color:var(--muted);font-size:12px;">A naptárlista nem kérhető le (${escM(e.message || e)}).
                    Írd be kézzel az azonosítót: Google Naptár → az adott naptár beállításai → „Naptár integrálása" → Naptár azonosítója.</span>`;
            }
            loadBtn.disabled = false;
        });
    }

    function renderAdmCalendar(cont){
        cont.innerHTML = `<div class="card"><div class="card-body" id="admSharedCals"></div></div>
            <div class="card"><div class="card-body">
            <div class="adm-section-title">Naptár megjelenés</div>
            <p style="color:var(--muted);font-size:12px;margin:-4px 0 14px;">Az esemény-blokkok stílusa a heti és napi naptár-nézetben. A beállítás mindenkire érvényes, és azonnal életbe lép.</p>
            <div class="adm-cal-opts">${CAL_STYLES.map(o=>`
                <button class="adm-cal-opt${o.key===calStyle?' active':''}" data-calstyle="${o.key}">
                    <div class="adm-cal-prev">${calStylePreview(o.key)}</div>
                    <div class="adm-cal-name">${o.name}</div>
                    <div class="adm-cal-desc">${o.desc}</div>
                </button>`).join('')}</div>
        </div></div>`;
        renderAdmSharedCals(cont.querySelector("#admSharedCals"));
        cont.querySelectorAll('[data-calstyle]').forEach(b => b.addEventListener('click', async () => {
            const val = b.dataset.calstyle;
            if (val === calStyle) return;
            const prev = calStyle;
            calStyle = val;
            cont.querySelectorAll('.adm-cal-opt').forEach(x => x.classList.toggle('active', x.dataset.calstyle === val));
            try {
                await saveAppConfig({ naptarStilus: val });
                currentConfig = Object.assign({}, currentConfig, { naptarStilus: val });
                window._admCfg = currentConfig;
                initCalendar();
            } catch(e){
                calStyle = prev;
                renderAdmCalendar(cont);
                alert('Nem sikerült menteni: ' + (e.message || e));
            }
        }));
    }

    // ===================== APP-IKON VÁLASZTÓ =====================
    // A két készlet az icons/<kulcs>/ mappákban él; a kulcsokat a fejlécben lévő
    // window.SF_ICONS adja, hogy a választó és a tényleges hivatkozás-csere soha
    // ne csúszhasson szét. Csak a hivatkozásokat cseréljük – a rajzokat nem
    // generáljuk futásidőben, mindkét készlet minden mérete készen áll.
    const ICON_CHOICES = [
        { key:"lepcso",       name:"Lépcső",          desc:"Három emelkedő oszlop acél színben, éjkék alapon – a SZEM Monolit ikonjával egy családban. Ez az alap." },
        { key:"lepcso-feher", name:"Lépcső – fehér",  desc:"Ugyanaz a három oszlop éjkék színben, fehér alapon." },
        
    ];

    function renderAdmIcon(cont){
        const cur = (currentConfig && window.SF_ICONS[currentConfig.appIcon]) ? currentConfig.appIcon : window.SF_ICON_DEFAULT;
        cont.innerHTML = `<div class="card"><div class="card-body">
            <div class="adm-section-title">Alkalmazás ikonja</div>
            <p style="color:var(--muted);font-size:12px;margin:-4px 0 14px;">Melyik ikont viselje a Sikerfüzet. A beállítás mindenkire érvényes. A böngészőfülön azonnal életbe lép; a telefon kezdőképernyőjére vagy a gép dokkjába <b>már kitett</b> alkalmazás viszont a kitételkori ikont őrzi – ott csak újbóli kitétel után változik.</p>
            <div class="adm-icon-opts">${ICON_CHOICES.map(o=>`
                <button class="adm-icon-opt${o.key===cur?' active':''}" data-appicon="${escM(o.key)}">
                    <div class="adm-icon-prev">
                        <img src="icons/${escM(o.key)}/icon.svg?v=17" alt="" width="88" height="88" class="adm-icon-big">
                        <div class="adm-icon-small">
                            <img src="icons/${escM(o.key)}/icon.svg?v=17" alt="" width="32" height="32">
                            <img src="icons/${escM(o.key)}/icon.svg?v=17" alt="" width="16" height="16">
                            <span>böngészőfülön</span>
                        </div>
                    </div>
                    <div class="adm-cal-name">${escM(o.name)}</div>
                    <div class="adm-cal-desc">${escM(o.desc)}</div>
                </button>`).join('')}</div>
        </div></div>`;
        cont.querySelectorAll('[data-appicon]').forEach(b => b.addEventListener('click', async () => {
            const val = b.dataset.appicon;
            if (val === cur) return;
            try {
                await saveAppConfig({ appIcon: val });
                currentConfig = Object.assign({}, currentConfig, { appIcon: val });
                window._admCfg = currentConfig;
                window.sfApplyIconLinks(val);
                renderAdmIcon(cont);
            } catch(e){
                alert('Nem sikerült menteni: ' + (e.message || e));
            }
        }));
    }

    // ===== Felhasználók és hozzáférés: csapatonként fülek, egy sor = egy munkatárs =====
    // Szerep, felettes, szint, hozzáférés és belépés (zárolás) a sorban; a sorra kattintva lenyílnak az
    // oldaljogok, zárolt munkatársnál az átadás. A fő admin minden csapatot lát (fülek, + Csapat);
    // a csapat-admin csak a sajátját.
    function accessWouldCreateCycle(uid, newMgr, map){
        let cur = newMgr, guard = 0;
        while(cur && guard++ < 1000){
            if(cur === uid) return true;
            cur = map[cur];
        }
        return false;
    }
    // Meghíváskor (vagy a még be nem lépett sorában) előre megadott felettes és szint: amint a munkatárs
    // először belépett (van uid-ja), a csapat hozzáférés-térképébe és szintjei közé kerül, majd a függő érték törlődik.
    // A térképet csak az admin / csapat-admin írhatja, ezért az ő belépésükkor és a Felhasználók panelen fut.
    async function fuggoFelettesAlkalmaz(csak){
        const fo = !!window.sfIsAdmin, sajatCs = window.sfTeam || 'alap';
        if(!fo && !window.sfIsTeamAdmin) return false;
        const users = (await listTeamUsers(fo ? null : sajatCs)).filter(u => (u.felettes || u.szint) && (!csak || u.team === csak) && (fo || u.team === sajatCs));
        if(!users.length) return false;
        const emps = fo ? await getAllEmployees() : await getEmployees();
        const par = users.map(u => ({ u, e: (emps || []).find(e => String(e.email || '').toLowerCase() === u.email) })).filter(x => x.e && x.e.uid);
        if(!par.length) return false;
        let valt = false;
        for(const t of [...new Set(par.map(x => x.u.team))]){
            const sajatT = t === sajatCs, l = par.filter(x => x.u.team === t);
            const m = Object.assign({}, await getAccessMap(t)), tc = (sajatT ? currentConfig : await getTeamAppConfig(t)) || {}, sz = Object.assign({}, tc.szintek || {});
            let mv = false, sv = false;
            l.forEach(({ u, e }) => {
                if(u.felettes && !m[e.uid] && u.felettes !== e.uid && !accessWouldCreateCycle(e.uid, u.felettes, m)){ m[e.uid] = u.felettes; mv = true; }
                if(u.szint && !sz[e.uid]){ sz[e.uid] = u.szint; sv = true; }
            });
            if(mv){ await saveAccessMap(m, t); if(sajatT) window.sfAccessMap = m; }
            if(sv){ await saveAppConfig({ szintek: sz }, t); if(sajatT){ currentConfig = Object.assign({}, currentConfig, { szintek: sz }); window._admCfg = currentConfig; } }
            for(const { u } of l) await setAllowedUser(u.email, { team: u.team, szerep: u.szerep, felettes: '', szint: '' });
            valt = valt || mv || sv;
        }
        return valt;
    }
    window.sfFuggoFelettes = fuggoFelettesAlkalmaz;
    let admFhTeam = null, admFhNyit = null, admFhKeres = '', admFhIgazitva = false, admFhFuggoKesz = new Set();
    async function renderAdmFh(cont){
        const fo = !!window.sfIsAdmin, sajatCs = window.sfTeam || 'alap', csT = fo ? (admFhTeam || sajatCs) : sajatCs, sajatT = csT === sajatCs;
        const enUid = (window.sfCurrentUser && window.sfCurrentUser.uid) || '', enEmail = String((window.sfCurrentUser && window.sfCurrentUser.email) || '').toLowerCase();
        if(!cont.querySelector('.adm-fh')) cont.innerHTML = sfVaz();
        if(!admFhFuggoKesz.has(csT)){ admFhFuggoKesz.add(csT); try { await fuggoFelettesAlkalmaz(csT); } catch(e){ console.warn('Függő felettesek:', e); } }
        let users, teams, employees, accessMap, tc;
        try { [users, teams, employees, accessMap, tc] = await Promise.all([listTeamUsers(fo ? null : csT), fo ? getTeams().catch(() => []) : Promise.resolve([]),
                fo ? getAllEmployees() : getEmployees(), getAccessMap(csT), sajatT ? Promise.resolve(currentConfig || {}) : getTeamAppConfig(csT)]); }
        catch(e){ cont.innerHTML = `<div class="card"><div class="card-body" style="color:var(--red)">Nem sikerült betölteni: ${escM(e.message || e)}</div></div>`; return; }
        tc = tc || {};
        if(fo && !admFhIgazitva){
            // a profilok és az ügyfelek csapata a belépési lista szerint (áthelyezett / eltávolított munkatársak)
            admFhIgazitva = true;
            csapatIgazitas().then(r => { if(r && r.iras){ console.info('Csapat-igazítás:', r); if(typeof loadAndDistributeClients === 'function') loadAndDistributeClients().catch(() => {}); } })
                .catch(e => { admFhIgazitva = false; console.warn('Csapat-igazítás sikertelen:', e); });
        }
        if(fo){
            // egyszeri átállás: a régi (csapat nélküli) bejegyzések az alap csapatba
            for(const u of users.filter(x => !x.vanTeam)){ try { await setAllowedUser(u.email, { team: 'alap', szerep: u.szerep }); u.vanTeam = true; } catch(_){} }
            if(!teams.some(t => t.id === 'alap')){ try { await saveTeam('alap', { nev: 'Alap csapat' }); teams.push({ id: 'alap', nev: 'Alap csapat' }); } catch(_){} }
        }
        const tcMent = async x => { await saveAppConfig(x, csT); tc = Object.assign({}, tc, x);
            if(sajatT){ currentConfig = Object.assign({}, currentConfig, x); window._admCfg = currentConfig; } };
        const tNev = id => (teams.find(t => t.id === id) || {}).nev || (id === 'alap' ? 'Alap csapat' : id);
        const csapatok = fo ? [...new Set(['alap', ...teams.map(t => t.id), ...users.map(u => u.team)])] : [csT];
        const csUsers = users.filter(u => u.team === csT);
        const csEmails = new Set(csUsers.map(u => u.email));
        const csEmp = (employees || []).filter(e => e.email && csEmails.has(String(e.email).toLowerCase()));
        // „új munkatársnál alapból minden ki” – egyszeri átállás csapatonként
        if(!(tc.pageAccess || {})._ujAlapTiltva){
            const next = Object.assign({}, tc.pageAccess || {}, { _ujAlapTiltva: true }); csEmp.forEach(e => { if(!next[e.uid]) next[e.uid] = []; });
            try { await tcMent({ pageAccess: next }); } catch(e){ console.warn('Hozzáférés-átállás:', e); }
        }
        let pziLista = [];
        try { if(typeof pziSablonokMind === 'function'){
            let k = (typeof pziKozos !== 'undefined' && pziKozos) || null;
            if(!k){ try { k = typeof window.sfGetConfigDoc === 'function' ? await window.sfGetConfigDoc('prezi_sablonok') : null; } catch(_){} if(!k) k = store.load('sf_kozos_prezi_sablonok', null); }
            pziLista = pziSablonokMind({ sablonok: (k && k.sablonok) || {}, rejtettSablonok: (k && k.rejtettSablonok) || [] }).map(t => ['pzi:' + t.id, String(t.n || 'Névtelen').split(' – ')[0], t.n || '']); } } catch(_){}
        const lapok = window.sfLapLista(), osszesKulcs = [...lapok.map(x => x[0]), '_privkapcs', ...pziLista.map(x => x[0])];
        const tiltott = uid => { const pa = tc.pageAccess || {}; return new Set(pa[uid] ? pa[uid] : (pa._ujAlapTiltva ? osszesKulcs : [])); };
        const lathatoDb = uid => { const b = tiltott(uid); return lapok.filter(x => !b.has(x[0])).length; };
        const mono = n => escM(String(n || '?').split(/[\s@.]+/).filter(Boolean).map(x => x[0]).join('').slice(0, 2).toUpperCase());
        // sorok: a belépett munkatársak és a még be nem lépett meghívottak
        const sorok = csUsers.map(u => ({ u, e: csEmp.find(e => String(e.email).toLowerCase() === u.email) || null }))
            .sort((a, b) => String((a.e && a.e.name) || a.u.email).localeCompare(String((b.e && b.e.name) || b.u.email), 'hu'));
        const q = admFhKeres.trim().toLowerCase();
        const lathato = sorok.filter(x => !q || (String((x.e && x.e.name) || '') + ' ' + x.u.email).toLowerCase().includes(q));
        const SZINT = [['', 'Auto'], ['mt', 'MT'], ['tanacsado', 'Tanácsadó'], ['vezeto', 'Vezető']];
        // felettes-választó: a saját csapat, alatta a többi csapat munkatársai is (a felettes lehet másik csapatban)
        const emailCs = new Map(users.map(x => [x.email, x.team]));
        const masEmp = (employees || []).filter(e => { const t = e.email && emailCs.get(String(e.email).toLowerCase()); return t && t !== csT && !e.torolve; });
        const mgrOpts = (selfUid, sel) => {
            const opt = x => `<option value="${x.uid}"${x.uid === sel ? ' selected' : ''}>${escM(x.name || x.email)}</option>`;
            let h = csEmp.filter(x => x.uid !== selfUid).map(opt).join('');
            const csop = {}; masEmp.forEach(x => { const t = emailCs.get(String(x.email).toLowerCase()); (csop[t] = csop[t] || []).push(x); });
            Object.keys(csop).forEach(t => { h += `<optgroup label="${escM(tNev(t))}">${csop[t].map(opt).join('')}</optgroup>`; });
            // ismeretlen (pl. nem látható csapatbeli) felettes se tűnjön el
            if(sel && !csEmp.some(x => x.uid === sel) && !masEmp.some(x => x.uid === sel)) h += `<option value="${escM(sel)}" selected>Másik csapatból</option>`;
            return h;
        };
        const sor = ({ u, e }) => {
            const uid = e && e.uid, en = u.email === enEmail, foAdm = u.email === 'szecsimark@gmail.com', nyit = admFhNyit === u.email, zar = !!u.zarolva;
            const nev = u.nev || (e && e.name) || '', db = uid ? lathatoDb(uid) : 0, mgr = uid ? (accessMap[uid] || '') : '';
            const auto = uid && Object.values(accessMap).includes(uid) ? 'Vezető' : 'MT', sz = uid ? ((tc.szintek || {})[uid] || '') : '';
            return `<tr class="adm-fh-sor${nyit ? ' nyit' : ''}${zar ? ' zar' : ''}" data-fhsor="${escM(u.email)}">
                <td><div class="adm-fh-nv"><span class="adm-fh-av">${mono(nev || u.email)}</span><div><b>${escM(nev || 'Név nélkül')}${en ? ' <em class="adm-cs-te">te</em>' : ''}<button type="button" class="adm-fh-nevg" data-fhnevszerk="${escM(u.email)}" title="Név szerkesztése" aria-label="Név szerkesztése">✎</button></b><small>${escM(u.email)}${e && e.googleName && nev !== e.googleName ? ` · Google: ${escM(e.googleName)}` : ''}</small></div></div></td>
                <td>${foAdm ? '<span class="adm-fh-pill fo">Fő admin</span>' : `<select class="adm-fh-sel" data-fhszerep="${escM(u.email)}"${en ? ' disabled' : ''}><option value="tag"${u.szerep !== 'admin' ? ' selected' : ''}>Tag</option><option value="admin"${u.szerep === 'admin' ? ' selected' : ''}>Csapat-admin</option></select>`}</td>
                <td>${uid ? `<select class="adm-fh-sel" data-fhmgr="${uid}"><option value="">—</option>${mgrOpts(uid, mgr)}</select>`
                    : `<select class="adm-fh-sel" data-fhmgrv="${escM(u.email)}" title="Az első belépésekor lép életbe"><option value="">—</option>${mgrOpts('', u.felettes)}</select>`}</td>
                <td>${uid ? `<select class="adm-fh-sel kicsi" data-fhszint="${uid}">${SZINT.map(([k, n]) => `<option value="${k}"${sz === k ? ' selected' : ''}>${k ? n : `Auto (${auto})`}</option>`).join('')}</select>`
                    : `<select class="adm-fh-sel kicsi" data-fhszintv="${escM(u.email)}" title="Az első belépésekor lép életbe">${SZINT.map(([k, n]) => `<option value="${k}"${(u.szint || '') === k ? ' selected' : ''}>${n}</option>`).join('')}</select>`}</td>
                <td>${uid ? `<span class="adm-fh-sav"><i style="width:${Math.round(db / Math.max(1, lapok.length) * 100)}%"></i></span><small class="adm-fh-db">${db ? `${db}/${lapok.length}` : 'Nincs'}</small>` : '<span class="adm-fh-pill s">Meghívva</span>'}</td>
                <td>${en || foAdm ? '' : `<button type="button" class="adm-fh-sw${zar ? '' : ' on'}" data-fhzar="${escM(u.email)}" title="${zar ? 'Zárolva (kilépett) – kattints a feloldáshoz' : 'Beléphet – kattints a zároláshoz (kilépés)'}" aria-label="Belépés"></button>`}</td>
                <td class="adm-fh-ny">${fo && !en && !foAdm ? `<button type="button" class="adm-fh-mv" data-fhmv="${escM(u.email)}" title="Áthelyezés másik csapatba" aria-label="Áthelyezés másik csapatba">⇄</button>` : ''}${nyit ? '⌃' : '⌄'}</td></tr>`
                + (nyit ? `<tr class="adm-fh-reszl"><td colspan="7">${reszl(u, e)}</td></tr>` : '');
        };
        const reszl = (u, e) => {
            const uid = e && e.uid, en = u.email === enEmail, foAdm = u.email === 'szecsimark@gmail.com';
            let h = '';
            if(uid){ const b = tiltott(uid), chip = ([key, label, teljes]) => `<button type="button" class="adm-page-chip${b.has(key) ? '' : ' on'}" data-pgkey="${escM(key)}" data-pguid="${uid}" title="${escM(teljes || label)}">${escM(label)}</button>`;
                h += `<div class="adm-fh-hf"><b>Hozzáférések</b><span class="adm-fh-hdb">${lathatoDb(uid)} / ${lapok.length} oldal</span><button type="button" class="btn" data-fhmind="be" data-pguid="${uid}">Mind be</button><button type="button" class="btn" data-fhmind="ki" data-pguid="${uid}">Mind ki</button>
</div>
                    ${[['ovb', 'Sikerfüzet'], ['mind', 'Közös'], ['priv', 'Magán']].map(([t, cim]) => { const l = lapok.filter(x => x[2] === t && !String(x[0]).startsWith('lk_')); return l.length ? `<div class="adm-page-csop"><span>${cim}</span><div class="adm-page-chips">${l.map(chip).join('')}</div></div>` : ''; }).join('')}
                    ${lapok.some(x => String(x[0]).startsWith('lk_')) ? `<div class="adm-page-csop"><span>Linkek</span><div class="adm-page-chips">${lapok.filter(x => String(x[0]).startsWith('lk_')).map(chip).join('')}</div></div>` : ''}
                    ${pziLista.length ? `<div class="adm-page-csop"><span>Prezentációk</span><div class="adm-page-chips">${pziLista.map(chip).join('')}</div></div>` : ''}`; }
            if(uid && fo) h += `<div class="adm-fh-lat" data-fhlat="${uid}" data-fhlatcs="${escM(u.team || 'alap')}"><b>Ránézés – kiket lát</b><span>Ellenőrzés…</span></div>`;
            if(!uid) h += `<p class="adm-fh-mh">Meghívva, még nem lépett be. A felettesét és a szintjét már most beállíthatod a sorában – az első belépésekor életbe lép; a hozzáféréseit a belépése után.</p>`;
            if(uid && u.zarolva) h += `<div class="adm-fh-kilep"><b>🔒 Zárolva</b><span>Kilépett – az adatai megmaradtak. <em data-fhatadinfo>Bejegyzések betöltése…</em></span>
                <select class="adm-fh-sel" data-fhatadcel>${csEmp.filter(x => x.uid !== uid && !csUsers.some(y => y.zarolva && y.email === String(x.email).toLowerCase())).map(x => `<option value="${x.uid}"${x.uid === (accessMap[uid] || enUid) ? ' selected' : ''}>${escM(x.name || x.email)}${x.uid === accessMap[uid] ? ' (felettese)' : ''}</option>`).join('')}</select>
                <select class="adm-fh-sel" data-fhataddtip><option value="mind">10 perces és 2 órás</option><option value="10p">Csak 10 perces</option><option value="2o">Csak 2 órás</option></select>
                <button type="button" class="btn primary" data-fhatad="${uid}" disabled>Átadás</button></div>`;
            if(!en && !foAdm) h += `<div class="adm-fh-also">${fo ? `<button type="button" class="btn" data-fhmv="${escM(u.email)}">⇄ Áthelyezés másik csapatba…</button>` : ''}
                <button type="button" class="btn adm-fh-tor" data-fhdel="${escM(u.email)}">Eltávolítás a listáról</button></div>`;
            return h;
        };
        cont.innerHTML = `<div class="card adm-fh"><div class="card-body">
            <div class="adm-fh-fej">${fo ? `<div class="adm-fh-tabs" role="tablist">${csapatok.map(id => `<button type="button" data-fhtab="${escM(id)}" class="${id === csT ? 'on' : ''}" title="${id === csT ? 'Dupla kattintás: átnevezés' : ''}">${escM(tNev(id))} · ${users.filter(u => u.team === id).length}</button>`).join('')}<button type="button" class="uj" data-fhujcs>+ Csapat</button></div>
                <button type="button" class="btn adm-fh-csg" data-fhcsnev title="A kiválasztott csapat átnevezése">✎ Átnevezés</button>${csT !== 'alap' ? `<button type="button" class="btn adm-fh-csg tor" data-fhcstor title="${csUsers.length ? 'Előbb helyezd át a felhasználóit (a sor lenyitásával → Csapat)' : 'A csapat törlése'}">Csapat törlése</button>` : ''}` : `<b class="adm-fh-cim">${escM(tNev(csT))}</b>`}
                <input class="adm-fh-keres" data-fhkeres placeholder="Keresés név vagy e-mail…" value="${escM(admFhKeres)}"></div>
            <div class="adm-fh-wrap"><table class="adm-fh-t"><thead><tr><th>Munkatárs</th><th>Szerep</th><th>Felettes</th><th>Szint</th><th>Hozzáférés</th><th>Belépés</th><th></th></tr></thead>
            <tbody>${lathato.map(sor).join('') || `<tr><td colspan="7" class="adm-fh-mh" style="padding:14px">${q ? 'Nincs találat.' : 'Ebben a csapatban még nincs felhasználó.'}</td></tr>`}</tbody></table></div>
            <div class="adm-fh-uj"><input data-fhujnev placeholder="Név (pl. Kiss Anna)" class="nev"><input type="email" data-fhujemail placeholder="+ e-mail-cím (Google-fiók) – meghívás ide: ${escM(tNev(csT))}"><select class="adm-fh-sel" data-fhujszerep><option value="tag">Tag</option><option value="admin">Csapat-admin</option></select><select class="adm-fh-sel" data-fhujmgr aria-label="Felettes" title="Felettes – az első belépésekor lép életbe"><option value="">Felettes: —</option>${mgrOpts('', '')}</select><button type="button" class="btn primary" data-fhujgo>Meghívás</button></div>
            <p class="adm-fh-megj">A <b>Belépés</b> kapcsoló a zárolás: kikapcsolva a munkatárs nem léphet be (kilépett), de az adatai megmaradnak – a lenyitott sorában adhatod át az ügyfeleit. Új munkatársnál alapból minden oldal ki van kapcsolva.</p>
        </div></div>`;
        const ujra = () => renderAdmFh(cont);
        const hiba = e => alert('Nem sikerült: ' + (e.message || e));
        // Ránézés-ellenőrző (fő admin): ugyanazzal a számítással, mint a munkatárs gépe, kiket lát ránézésben, és mi akadályozza
        const latEl = cont.querySelector('[data-fhlat]');
        if(latEl) (async () => {
            const luid = latEl.dataset.fhlat, t = latEl.dataset.fhlatcs, o = await getOsszesAccess(), maps = o.maps || {};
            const emB = new Map((employees || []).map(e => [e.uid, e]));
            const nev = x => { const e = x && emB.get(x); return e ? (e.name || e.email || '?') : (x ? 'ismeretlen munkatárs' : '—'); };
            const sajatEm = new Set((employees || []).filter(e => (e.team || 'alap') === t && !e.torolve).map(e => e.uid));
            const sz = lathatoSzamol(luid, t, maps[t] || {}, sajatEm, maps);
            const kulcsT = u => Object.entries(maps).filter(([, m]) => u in m).map(([tt]) => tt);
            const gond = [], en = emB.get(luid);
            if(tiltott(luid).has('telefonparty')) gond.push('A Telefonparty oldal ki van kapcsolva neki a Hozzáférésekben (fent, a chipek között).');
            if(en && (en.team || 'alap') !== t) gond.push(`A profiljában más csapat áll (${tNev(en.team || 'alap')}), mint a belépési listán (${tNev(t)}) – lépjen ki és be újra.`);
            const sorok = [...sz.beosztottak].map(b => { const e = emB.get(b), p = [];
                if(!e) p.push('nincs profilja – még nem lépett be'); else { if(e.torolve) p.push('„eltávolított” jelölésű'); if(!e.email) p.push('a profiljában nincs e-mail'); }
                const kt = kulcsT(b); if(kt.length > 1) p.push(`több csapat felettes-listájában is szerepel: ${kt.map(tNev).join(', ')}`);
                return `<li><b>${escM(nev(b))}</b> <small>${escM(tNev(sz.valodiT[b] || t))} · felettese: ${escM(nev(sz.lathatoMap[b]))}</small>${p.length ? ` <em>⚠ ${escM(p.join('; '))}</em>` : ''}</li>`; });
            const lathato = [...sz.beosztottak].filter(b => { const e = emB.get(b); return e && e.email && !e.torolve; }).length;
            latEl.innerHTML = `<b>Ránézés – kiket lát</b>
                <span>${lathato ? `A szem ikon megjelenik nála; ${lathato} munkatársra nézhet rá.` : '<em>⚠ Nála nem jelenik meg a szem ikon: senki sincs alatta, akire ránézhet.</em>'}${gond.length ? ` <em>⚠ ${escM(gond.join(' '))}</em>` : ''}</span>
                ${sorok.length ? `<ul>${sorok.join('')}</ul>` : `<small>Senkinek sem ő a felettese (közvetlenül vagy közvetve). Állítsd be a beosztottjainál a Felettes oszlopban – akár másik csapatban is.</small>`}`;
        })().catch(e => { latEl.querySelector('span').textContent = 'Az ellenőrzés nem sikerült: ' + (e.message || e); });
        const $ = s => cont.querySelector(s), $$ = s => cont.querySelectorAll(s);
        // sor lenyitása (a vezérlőkre kattintás nem nyit)
        $$('[data-fhsor]').forEach(tr => tr.addEventListener('click', ev => { if(ev.target.closest('select, button, input, a')) return; admFhNyit = admFhNyit === tr.dataset.fhsor ? null : tr.dataset.fhsor; ujra(); }));
        $$('[data-fhtab]').forEach(b => { b.addEventListener('click', () => { if(admFhTeam === b.dataset.fhtab || (!admFhTeam && b.dataset.fhtab === sajatCs)) return; admFhTeam = b.dataset.fhtab; admFhNyit = null; ujra(); });
            b.addEventListener('dblclick', () => csAtnevez(b.dataset.fhtab)); });
        const csAtnevez = async id => { const v = prompt('A csapat neve:', tNev(id)); if(!v || !v.trim() || v.trim() === tNev(id)) return; try { await saveTeam(id, { nev: v.trim() }); ujra(); } catch(e){ hiba(e); } };
        const csNevB = $('[data-fhcsnev]'); if(csNevB) csNevB.addEventListener('click', () => csAtnevez(csT));
        const csTorB = $('[data-fhcstor]'); if(csTorB) csTorB.addEventListener('click', async () => {
            if(csUsers.length){ alert(`A(z) „${tNev(csT)}” csapatban még ${csUsers.length} felhasználó van. Előbb helyezd át őket egy másik csapatba (a sor lenyitásával → Csapat), vagy távolítsd el őket.`); return; }
            if(!confirm(`Törlöd a(z) „${tNev(csT)}” csapatot? A beállításai is törlődnek.`)) return;
            try { await deleteTeam(csT); admFhTeam = null; ujra(); } catch(e){ hiba(e); } });
        const ujCs = $('[data-fhujcs]'); if(ujCs) ujCs.addEventListener('click', async () => { const nev = (prompt('Az új csapat neve (pl. Kovács csapat):') || '').trim(); if(!nev) return;
            const id = nev.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) + '-' + Math.random().toString(36).slice(2, 6);
            try { await saveTeam(id, { nev }); admFhTeam = id; ujra(); } catch(e){ hiba(e); } });
        const ker = $('[data-fhkeres]'); let kerT = null;
        ker.addEventListener('input', () => { clearTimeout(kerT); kerT = setTimeout(async () => { admFhKeres = ker.value; await ujra(); const k2 = cont.querySelector('[data-fhkeres]'); if(k2){ k2.focus(); k2.setSelectionRange(k2.value.length, k2.value.length); } }, 250); });
        $$('[data-fhszerep]').forEach(s => s.addEventListener('change', async () => { const u = csUsers.find(x => x.email === s.dataset.fhszerep);
            try { await setAllowedUser(u.email, { team: u.team, szerep: s.value }); } catch(e){ hiba(e); ujra(); } }));
        $$('[data-fhmgr]').forEach(s => s.addEventListener('change', async () => { const uid = s.dataset.fhmgr, v = s.value;
            if(v && accessWouldCreateCycle(uid, v, accessMap)){ alert('Ez körkörös hozzárendelést hozna létre (pl. A felettese B, B pedig A alá tartozna).'); s.value = accessMap[uid] || ''; return; }
            const m = Object.assign({}, accessMap); if(v) m[uid] = v; else delete m[uid];
            try { await saveAccessMap(m, csT); accessMap = m; if(sajatT) window.sfAccessMap = m; } catch(e){ hiba(e); ujra(); } }));
        // még be nem lépett meghívott: a felettes és a szint függőben, az allowlist-bejegyzésében
        $$('[data-fhmgrv], [data-fhszintv]').forEach(s => s.addEventListener('change', async () => { const email = s.dataset.fhmgrv || s.dataset.fhszintv, u = csUsers.find(x => x.email === email); if(!u) return;
            try { await setAllowedUser(u.email, Object.assign({ team: u.team, szerep: u.szerep }, s.dataset.fhmgrv ? { felettes: s.value } : { szint: s.value }));
                if(s.dataset.fhmgrv) u.felettes = s.value; else u.szint = s.value; } catch(e){ hiba(e); ujra(); } }));
        $$('[data-fhszint]').forEach(s => s.addEventListener('change', async () => { const next = Object.assign({}, tc.szintek || {});
            if(s.value) next[s.dataset.fhszint] = s.value; else delete next[s.dataset.fhszint];
            try { await tcMent({ szintek: next }); } catch(e){ hiba(e); } }));
        $$('[data-fhzar]').forEach(b => b.addEventListener('click', async () => { const u = csUsers.find(x => x.email === b.dataset.fhzar), e = csEmp.find(x => String(x.email).toLowerCase() === u.email), nev = (e && e.name) || u.email;
            if(!confirm(u.zarolva ? `Feloldod ${nev} belépését?` : `Zárolod ${nev} belépését (kilépett)? Nem tud többé belépni, de az adatai megmaradnak.`)) return;
            b.disabled = true;
            try { await setAllowedZarolas(u.email, !u.zarolva);
                if(e){ const zl = Object.assign({}, tc.zaroltak || {}); if(u.zarolva) delete zl[e.uid]; else zl[e.uid] = Date.now(); await tcMent({ zaroltak: zl }); }
                if(!u.zarolva) admFhNyit = u.email;   // zároláskor lenyílik az átadáshoz
                ujra(); } catch(err){ hiba(err); b.disabled = false; } }));
        // oldaljogok
        const pgMent = async (uid, b) => { const next = Object.assign({}, tc.pageAccess || {}, { [uid]: [...b] }); await tcMent({ pageAccess: next }); if(sajatT && typeof window.sfApplyPageAccess === 'function') window.sfApplyPageAccess(next); };
        $$('[data-pgkey]').forEach(ch => ch.addEventListener('click', async () => { const uid = ch.dataset.pguid, b = tiltott(uid), ki = ch.classList.contains('on');
            if(ki) b.add(ch.dataset.pgkey); else b.delete(ch.dataset.pgkey); ch.disabled = true;
            try { await pgMent(uid, b); ch.classList.toggle('on', !ki); const n = lathatoDb(uid), d = $('.adm-fh-hdb'); if(d) d.textContent = `${n} / ${lapok.length} oldal`;
                const tr = cont.querySelector(`[data-fhsor] [data-fhmgr="${uid}"]`)?.closest('tr'); if(tr){ const i = tr.querySelector('.adm-fh-sav i'), sm = tr.querySelector('.adm-fh-db'); if(i) i.style.width = Math.round(n / lapok.length * 100) + '%'; if(sm) sm.textContent = n ? `${n}/${lapok.length}` : 'Nincs'; } }
            catch(e){ hiba(e); } ch.disabled = false; }));
        $$('[data-fhmind]').forEach(b => b.addEventListener('click', async () => { b.disabled = true; try { await pgMent(b.dataset.pguid, b.dataset.fhmind === 'be' ? [] : osszesKulcs); ujra(); } catch(e){ hiba(e); b.disabled = false; } }));
        // név szerkesztése: az allowlistába (meghívottnál is) és – ha már belépett – a profiljába (nevKezi)
        $$('[data-fhnevszerk]').forEach(b => b.addEventListener('click', async ev => { ev.stopPropagation();
            const u = csUsers.find(x => x.email === b.dataset.fhnevszerk), e = csEmp.find(x => String(x.email).toLowerCase() === u.email);
            const v = prompt(`${u.email} neve${e && e.googleName ? ` (üresen: a Google-név – ${e.googleName})` : ''}:`, u.nev || (e && e.name) || ''); if(v === null) return;
            const uj = v.trim();
            try { await setAllowedUser(u.email, { team: u.team, szerep: u.szerep, nev: uj });
                if(e){ const kezi = uj && uj !== (e.googleName || '') ? uj : ''; await saveEmployeeName(e.uid, kezi);
                    const l = window.sfEmployeesList || [], e2 = l.find(x => x.uid === e.uid);
                    if(e2){ if(kezi){ e2.googleName = e2.googleName || e.googleName || e.name; e2.name = kezi; } else if(e2.googleName){ e2.name = e2.googleName; delete e2.googleName; } } }
                ujra(); } catch(err){ hiba(err); } }));
        // áthelyezés másik csapatba – igény szerint a teljes ágával (beosztottak, azok beosztottjai) együtt
        const uidOf = u => { const e = csEmp.find(x => String(x.email).toLowerCase() === u.email); return e ? e.uid : ''; };
        const agUserek = u => {   // u alatti munkatársak (belépettek az accessMap, meghívottak a függő felettes szerint)
            const uids = new Set(), ki = []; const gy = uidOf(u); if(!gy) return ki; uids.add(gy);
            let valt = true; while(valt){ valt = false;
                csUsers.forEach(x => { if(x === u || ki.includes(x)) return; const xu = uidOf(x), f = xu ? accessMap[xu] : x.felettes;
                    if(f && uids.has(f)){ ki.push(x); if(xu) uids.add(xu); valt = true; } }); }
            return ki;
        };
        const athelyez = async (u, cel, aggal) => {
            const lista = [u, ...(aggal ? agUserek(u) : [])], movUids = new Set(lista.map(uidOf).filter(Boolean)), topUid = uidOf(u);
            for(const x of lista){ await setAllowedUser(x.email, { team: cel, szerep: x.szerep }); }
            if(movUids.size){
                // régi csapat: a költözők bejegyzése átkerül; akinek költöző a felettese, az megmarad (a felettes lehet másik csapatban)
                const regi = {}; Object.entries(accessMap).forEach(([k, v]) => { if(!movUids.has(k)) regi[k] = v; });
                const celCfg = cel === sajatCs ? (currentConfig || {}) : (await getTeamAppConfig(cel).catch(() => null) || {});
                const ujMap = Object.assign({}, await getAccessMap(cel).catch(() => ({})) || {});
                movUids.forEach(k => { if(accessMap[k]) ujMap[k] = accessMap[k]; else delete ujMap[k]; });
                const atvisz = (kulcs, alap) => { const reg = Object.assign({}, tc[kulcs] || {}), uj = Object.assign({}, celCfg[kulcs] || {}, alap || {});
                    movUids.forEach(k => { if(k in reg){ uj[k] = reg[k]; delete reg[k]; } }); return [reg, uj]; };
                const [szR, szU] = atvisz('szintek'), [paR, paU] = atvisz('pageAccess'), [zlR, zlU] = atvisz('zaroltak');
                await saveAccessMap(regi, csT); if(sajatT) window.sfAccessMap = regi;
                await saveAccessMap(ujMap, cel); if(cel === sajatCs) window.sfAccessMap = ujMap;
                await tcMent({ szintek: szR, pageAccess: paR, zaroltak: zlR });
                const celX = { szintek: szU, pageAccess: paU, zaroltak: zlU }; await saveAppConfig(celX, cel);
                if(cel === sajatCs){ currentConfig = Object.assign({}, currentConfig, celX); window._admCfg = currentConfig; }
            }
            // a profilok és az ügyfelek is az új csapatba kerülnek
            try { await csapatIgazitas(); } catch(err){ console.warn('Csapat-igazítás:', err); }
            if(typeof loadAndDistributeClients === 'function') loadAndDistributeClients().catch(() => {});
            return lista.length;
        };
        $$('[data-fhmv]').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation();
            const u = csUsers.find(x => x.email === b.dataset.fhmv); if(!u) return;
            const celok = csapatok.filter(id => id !== csT), ag = agUserek(u), e = csEmp.find(x => String(x.email).toLowerCase() === u.email), nev = u.nev || (e && e.name) || u.email;
            if(!celok.length){ alert('Nincs másik csapat. Előbb hozz létre egyet a „+ Csapat” gombbal.'); return; }
            const agNev = x => { const ex = csEmp.find(y => String(y.email).toLowerCase() === x.email); return x.nev || (ex && ex.name) || x.email; };
            const ov = document.createElement('div'); ov.className = 'adm-mv-ov';
            ov.innerHTML = `<div class="adm-mv" role="dialog" aria-label="Áthelyezés másik csapatba"><h3>Áthelyezés másik csapatba</h3>
                <p><b>${escM(nev)}</b> · jelenleg: ${escM(tNev(csT))}</p>
                <label class="adm-mv-l">Új csapat<select class="adm-fh-sel" data-mvcel>${celok.map(id => `<option value="${escM(id)}">${escM(tNev(id))} · ${users.filter(x => x.team === id).length} fő</option>`).join('')}</select></label>
                ${ag.length ? `<label class="adm-mv-ch"><input type="checkbox" data-mvag checked> A beosztottjaival együtt (${ag.length} fő)<small>${ag.map(x => escM(agNev(x))).join(', ')}</small></label>` : ''}
                <p class="adm-mv-megj">A profilja és az ügyfelei is átkerülnek; a hozzáférései és a szintje megmaradnak. A felettesi kapcsolatai csapatokon át is megmaradnak${ag.length ? ' (ha a beosztottjait itt hagyod, továbbra is ő a felettesük)' : ''}.</p>
                <div class="adm-mv-g"><span class="adm-mv-all" data-mvall></span><button type="button" class="btn" data-mvmegse>Mégse</button><button type="button" class="btn primary" data-mvok>Áthelyezés</button></div></div>`;
            document.body.appendChild(ov);
            const zar = () => ov.remove();
            ov.addEventListener('click', x => { if(x.target === ov) zar(); });
            ov.querySelector('[data-mvmegse]').addEventListener('click', zar);
            ov.querySelector('[data-mvok]').addEventListener('click', async () => {
                const ok = ov.querySelector('[data-mvok]'), all = ov.querySelector('[data-mvall]'), aggal = !!ov.querySelector('[data-mvag]:checked');
                ok.disabled = true; all.textContent = 'Áthelyezés…';
                try { const n = await athelyez(u, ov.querySelector('[data-mvcel]').value, aggal); zar(); admFhNyit = null; admFhTeam = ov.querySelector('[data-mvcel]').value; ujra(); console.info(`${n} fő áthelyezve`); }
                catch(err){ ok.disabled = false; all.textContent = ''; hiba(err); ujra(); }
            });
        }));
        $$('[data-fhdel]').forEach(b => b.addEventListener('click', async () => { if(!confirm('Eltávolítod: ' + b.dataset.fhdel + '? Ezután nem tud belépni, és a listáról is eltűnik. (Kilépésnél inkább a Belépés kapcsolóval zárold.)')) return;
            const e = csEmp.find(x => String(x.email).toLowerCase() === b.dataset.fhdel);
            try { await removeAllowedUser(b.dataset.fhdel); gcalTorolEmail(b.dataset.fhdel);
                if(e){ try { await setEmployeeTorolve(e.uid, true); } catch(err){ console.warn('Profil jelölése:', err); }
                    window.sfEmployeesList = (window.sfEmployeesList || []).filter(x => x.uid !== e.uid);
                    if(window.sfAdminMindenki) window.sfAdminMindenki = window.sfAdminMindenki.filter(x => x.uid !== e.uid);
                    if(typeof setupViewAsSwitcher === 'function') setupViewAsSwitcher(); }
                admFhNyit = null; ujra(); } catch(err){ hiba(err); } }));
        // átadás (zárolt munkatárs)
        const atadGo = $('[data-fhatad]');
        if(atadGo){ const uid = atadGo.dataset.fhatad, info = $('[data-fhatadinfo]'), e = csEmp.find(x => x.uid === uid); let bej = [];
            const frissit = () => { const tip = $('[data-fhataddtip]').value, l = bej.filter(r => tip === 'mind' || (tip === '2o') === !!r.mt);
                atadGo.disabled = !l.length || !$('[data-fhatadcel]').value; atadGo.textContent = l.length ? `Átadás (${l.length})` : 'Átadás';
                info.textContent = `${bej.filter(r => !r.mt).length} ügyfél · ${bej.filter(r => r.mt).length} jelölt`; return l; };
            getClientsOf(uid, csT).then(l => { bej = l; frissit(); }).catch(err => { info.textContent = 'Nem sikerült betölteni: ' + (err.message || err); });
            $$('[data-fhataddtip], [data-fhatadcel]').forEach(x => x.addEventListener('change', frissit));
            atadGo.addEventListener('click', async () => { const l = frissit(), cel = csEmp.find(x => x.uid === $('[data-fhatadcel]').value); if(!l.length || !cel) return;
                if(!confirm(`${l.length} bejegyzés átkerül ${cel.name || cel.email} kezelésébe. Mehet?`)) return;
                atadGo.disabled = true; atadGo.textContent = 'Átadás…';
                try { await atadUgyfelek(l.map(r => r.id), { uid: cel.uid, name: cel.name || '', email: cel.email || '' }, { uid, name: (e && e.name) || '' });
                    if(sajatT && typeof loadAndDistributeClients === 'function') loadAndDistributeClients().catch(() => {});
                    bej = bej.filter(r => !l.includes(r)); frissit(); info.textContent = `✓ ${l.length} átadva: ${cel.name || cel.email} · ` + info.textContent; }
                catch(err){ hiba(err); frissit(); } }); }
        // meghívás
        const ujE = $('[data-fhujemail]'), ujGo = $('[data-fhujgo]');
        const meghiv = async () => { const email = ujE.value.trim().toLowerCase(); if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ ujE.focus(); return; }
            if(users.some(u => u.email === email)){ alert('Ez a cím már a listán van.'); return; }
            ujGo.disabled = true; try { await setAllowedUser(email, { team: csT, szerep: $('[data-fhujszerep]').value, nev: ($('[data-fhujnev]').value || '').trim(), felettes: $('[data-fhujmgr]').value || '', uj: true }); ujra(); } catch(e){ hiba(e); ujGo.disabled = false; } };
        ujGo.addEventListener('click', meghiv); ujE.addEventListener('keydown', ev => { if(ev.key === 'Enter'){ ev.preventDefault(); meghiv(); } });
    }


    function renderAdmDates(cont){
        const cfg = window._admCfg || {};
        const dates = (cfg.infoDates || []).slice();
        const rowsHtml = () => dates.map((d,i)=>`<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;"><input type="date" data-aidx="${i}" value="${escM(String(d).slice(0,10))}" style="flex:1;padding:8px 10px;border:1px solid var(--border);border-radius:8px;font-family:inherit;"><button data-adel="${i}" class="row-del" title="Törlés"><svg class="del-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/><path d="M10 11v6M14 11v6"/></svg></button></div>`).join('') || `<div style="color:var(--muted);font-size:12px;margin-bottom:8px;">Nincs időpont.</div>`;
        // INFO időtartama és a Starter szemináriumok (dátum + kezdés–vége) – a Felvételi prezentáció ezekből dolgozik
        const ido = Object.assign({ tol: '19:00', ig: '21:00' }, cfg.infoIdo || {});
        const starter = (Array.isArray(cfg.starterDatumok) ? cfg.starterDatumok : []).map(x => Object.assign({ d: '', tol: '14:00', ig: '15:30' }, x));
        const inpSt = 'padding:8px 10px;border:1px solid var(--border);border-radius:8px;font-family:inherit;';
        const starterHtml = () => starter.map((x, i) => `<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap"><input type="date" data-sd="${i}" value="${escM(x.d)}" style="flex:1 1 150px;${inpSt}"><input type="time" data-stol="${i}" value="${escM(x.tol)}" style="width:110px;${inpSt}"><span>–</span><input type="time" data-sig="${i}" value="${escM(x.ig)}" style="width:110px;${inpSt}"><button data-sdel="${i}" class="row-del" title="Törlés">✕</button></div>`).join('') || `<div style="color:var(--muted);font-size:12px;margin-bottom:8px;">Nincs Starter időpont.</div>`;
        cont.innerHTML = `<div class="card"><div class="card-body"><div class="adm-section-title">INFO (cégbemutató) időpontok</div><div id="adDateList">${rowsHtml()}</div><button class="add-row" id="adDateAdd">+ Új időpont</button>
            <div style="display:flex;gap:8px;align-items:center;margin:12px 0 0;flex-wrap:wrap"><span style="font-size:13px;color:var(--muted)">Időtartam:</span><input type="time" id="adInfoTol" value="${escM(ido.tol)}" style="width:110px;${inpSt}"><span>–</span><input type="time" id="adInfoIg" value="${escM(ido.ig)}" style="width:110px;${inpSt}"></div>
            <div class="adm-section-title" style="margin-top:22px">Starter szeminárium időpontok</div><div id="adStarterList">${starterHtml()}</div><button class="add-row" id="adStarterAdd">+ Új Starter időpont</button>
            <p style="font-size:12px;color:var(--muted);margin:10px 0 0">A Felvételi prezentáció „Mi a következő lépés?” diája mindig a következő esedékes INFO és Starter időpontot mutatja.</p>
            <div style="margin-top:16px;text-align:right;"><button class="btn primary" id="adDateSave" style="background:var(--blue);color:#fff;border-color:var(--blue);">Mentés</button></div></div></div>`;
        const sl = document.getElementById('adStarterList');
        sl.addEventListener('input', e => { const t = e.target; if(t.dataset.sd !== undefined) starter[+t.dataset.sd].d = t.value; if(t.dataset.stol !== undefined) starter[+t.dataset.stol].tol = t.value; if(t.dataset.sig !== undefined) starter[+t.dataset.sig].ig = t.value; });
        sl.addEventListener('click', e => { const d = e.target.closest('[data-sdel]'); if(d){ starter.splice(+d.dataset.sdel, 1); sl.innerHTML = starterHtml(); } });
        document.getElementById('adStarterAdd').addEventListener('click', () => { starter.push({ d: '', tol: '14:00', ig: '15:30' }); sl.innerHTML = starterHtml(); });
        const list=document.getElementById("adDateList");
        list.addEventListener('input', e=>{ if(e.target.dataset.aidx!==undefined) dates[+e.target.dataset.aidx]=e.target.value; });
        list.addEventListener('click', e=>{ const d=e.target.closest('[data-adel]'); if(d){ dates.splice(+d.dataset.adel,1); list.innerHTML=rowsHtml(); wireAdDateDel(); } });
        const wireAdDateDel=()=>{}; // handled by delegation
        document.getElementById("adDateAdd").addEventListener('click', ()=>{ dates.push(""); list.innerHTML=rowsHtml(); });
        document.getElementById("adDateSave").addEventListener('click', async e=>{
            const clean=dates.map(x=>String(x||"").slice(0,10)).filter(Boolean).sort();
            e.currentTarget.disabled=true;
            const infoIdo = { tol: document.getElementById('adInfoTol').value || '19:00', ig: document.getElementById('adInfoIg').value || '21:00' };
            const starterDatumok = starter.filter(x => x.d).map(x => ({ d: x.d.slice(0, 10), tol: x.tol || '', ig: x.ig || '' })).sort((a, b) => a.d.localeCompare(b.d));
            try { await saveAppConfig({infoDates:clean, infoIdo, starterDatumok}); window._admCfg=Object.assign({},window._admCfg,{infoDates:clean, infoIdo, starterDatumok}); window.sfInfoIdo = infoIdo; window.sfStarterDatumok = starterDatumok; if(typeof updateInfoCard==='function') updateInfoCard(clean); alert('Mentve!'); }
            catch(err){ alert('Hiba: '+(err.message||err)); e.currentTarget.disabled=false; }
        });
    }

    // Szeminárium időpontja/helyszíne negyedévenként – a "Ki lesz a következő"
    // oldalon csak megjelenik, itt szerkeszthető. Saját (a főoldaltól független)
    // negyedév-lapozóval, hogy admin közben ne zavarja a fő nézetet.
    let admKovAnchor = { year:new Date().getFullYear(), q:Math.floor(new Date().getMonth()/3)+1 };
    async function renderAdmSeminar(cont){
        cont.innerHTML = sfVaz();
        const key = `sf_kov_${admKovAnchor.year}_Q${admKovAnchor.q}`;
        let raw = null;
        if(window.sfIsConfigured && typeof window.sfGetKovQuarter==='function'){
            try { raw = await window.sfGetKovQuarter(key); } catch(e){ console.warn(e); }
        }
        if(!raw) raw = store.load(key, null) || {};
        const kozos = ((currentConfig && currentConfig.szeminarium) || {})[key] || {};
        const idopont = kozos.idopont || raw.idopont || '', helyszin = kozos.helyszin || raw.helyszin || '';
        cont.innerHTML = `<div class="card"><div class="card-body">
            <div class="adm-section-title">Szeminárium időpontja és helyszíne</div>
            <p style="color:var(--muted);font-size:12px;margin:-4px 0 14px;">A "Ki lesz a következő" oldalon a munkatársak csak megtekintik – itt, negyedévenként te szerkesztheted.</p>
            <div class="adm-seminar-nav">
                <button class="str-zoom-btn" id="admKovPrev" title="Előző negyedév">‹</button>
                <span class="adm-seminar-q">${admKovAnchor.year}. ${ROMAN[admKovAnchor.q-1]}. negyedév</span>
                <button class="str-zoom-btn" id="admKovNext" title="Következő negyedév">›</button>
            </div>
            <div class="adm-seminar-grid">
                <label>Szeminárium időpontja<input id="admKovIdopont" value="${escM(idopont)}" placeholder="pl. 2022.04.23 – 24"></label>
                <label>Helyszín<input id="admKovHelyszin" value="${escM(helyszin)}" placeholder="pl. Budapest, OVB Központ"></label>
            </div>
            <div style="margin-top:16px;text-align:right;"><button class="btn primary" id="admKovSave" style="background:var(--blue);color:#fff;border-color:var(--blue);">Mentés</button></div>
        </div></div>`;
        const shiftAndReload = d => {
            let q=admKovAnchor.q+d, y=admKovAnchor.year;
            while(q<1){q+=4;y--;} while(q>4){q-=4;y++;}
            admKovAnchor={year:y,q};
            renderAdmSeminar(cont);
        };
        document.getElementById('admKovPrev').addEventListener('click', ()=>shiftAndReload(-1));
        document.getElementById('admKovNext').addEventListener('click', ()=>shiftAndReload(1));
        document.getElementById('admKovSave').addEventListener('click', async e=>{
            const newIdopont = document.getElementById('admKovIdopont').value.trim();
            const newHelyszin = document.getElementById('admKovHelyszin').value.trim();
            e.currentTarget.disabled = true;
            try {
                store.save(key, Object.assign({}, raw, { idopont:newIdopont, helyszin:newHelyszin }));
                if(window.sfIsConfigured && typeof window.sfSaveKovQuarter==='function'){
                    await window.sfSaveKovQuarter(key, { idopont:newIdopont, helyszin:newHelyszin });
                    // közös: minden csapat ugyanazt az időpontot látja
                    const szem = Object.assign({}, (currentConfig && currentConfig.szeminarium) || {}, { [key]: { idopont:newIdopont, helyszin:newHelyszin } });
                    await saveAppConfig({ szeminarium: szem });
                    currentConfig = Object.assign({}, currentConfig, { szeminarium: szem }); window._admCfg = currentConfig;
                }
                // Ha épp ez a negyedév van nyitva a "Ki lesz a következő" oldalon, frissítjük ott is élőben.
                if(typeof kovAnchor!=='undefined' && kovAnchor.year===admKovAnchor.year && kovAnchor.q===admKovAnchor.q && kovData){
                    kovData.idopont = newIdopont; kovData.helyszin = newHelyszin;
                    if(typeof renderKovBody==='function') renderKovBody();
                }
                alert('Mentve!');
            } catch(err){ alert('Hiba: '+(err.message||err)); }
            finally { e.currentTarget.disabled = false; }
        });
    }

    function renderAdmRanks(cont){
        const cfg = window._admCfg || {};
        const ranks = Object.assign({}, typeof DEFAULT_RANKS!=='undefined'?DEFAULT_RANKS:{}, cfg.ranks||{});
        const rankOrder = typeof RANK_ORDER!=='undefined' ? RANK_ORDER : Object.keys(ranks);
        cont.innerHTML = `<div class="card"><div class="card-body"><div class="adm-section-title">Rangok (Ft / 1 EH)</div><div>${rankOrder.map(r=>`<div style="display:flex;gap:10px;align-items:center;margin-bottom:10px;"><span style="width:52px;font-weight:700;color:var(--navy);">${r}</span><input type="number" data-rank="${r}" value="${escM(ranks[r])}" style="flex:1;padding:8px 10px;border:1px solid var(--border);border-radius:8px;font-family:inherit;"><span style="color:var(--muted);font-size:12px;">Ft / EH</span></div>`).join('')}</div><div style="margin-top:8px;text-align:right;"><button class="btn primary" id="adRankSave" style="background:var(--blue);color:#fff;border-color:var(--blue);">Mentés</button></div></div></div>`;
        cont.querySelector('div').addEventListener('input', e=>{ const r=e.target.dataset.rank; if(r) ranks[r]=e.target.value; });
        document.getElementById("adRankSave").addEventListener('click', async e=>{
            const clean={}; rankOrder.forEach(r=>{ const n=parseFloat(ranks[r]); clean[r]=isNaN(n)?(typeof DEFAULT_RANKS!=='undefined'?DEFAULT_RANKS[r]:0):n; });
            e.currentTarget.disabled=true;
            try { await saveAppConfig({ranks:clean}); window._admCfg=Object.assign({},window._admCfg,{ranks:clean}); window.sfRankRates=clean; if(typeof window.sfOnConfig==='function') window.sfOnConfig(); alert('Mentve!'); }
            catch(err){ alert('Hiba: '+(err.message||err)); e.currentTarget.disabled=false; }
        });
    }

    function renderAdmInfos(cont){
        const cfg = window._admCfg || {};
        const infos = ((cfg.importantInfos)||[]).map(x=>({label:(x&&x.label)||'',from:(x&&x.from)||'',to:(x&&x.to)||''}));
        const rowsHtml=()=>infos.map((it,i)=>`<div style="border:1px solid var(--border);border-radius:8px;padding:8px;margin-bottom:8px;"><div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;"><input data-if="label" data-ii="${i}" value="${escM(it.label)}" placeholder="Megnevezés" style="flex:1;padding:7px 9px;border:1px solid var(--border);border-radius:7px;font-family:inherit;"><button class="row-del" data-idel="${i}" title="Törlés"><svg class="del-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/><path d="M10 11v6M14 11v6"/></svg></button></div><div style="display:flex;gap:8px;align-items:center;"><input type="date" data-if="from" data-ii="${i}" value="${escM(it.from)}" style="flex:1;padding:7px 9px;border:1px solid var(--border);border-radius:7px;font-family:inherit;"><span style="color:var(--muted);">–</span><input type="date" data-if="to" data-ii="${i}" value="${escM(it.to)}" style="flex:1;padding:7px 9px;border:1px solid var(--border);border-radius:7px;font-family:inherit;"></div></div>`).join('')||`<div style="color:var(--muted);font-size:12px;margin-bottom:8px;">Nincs fontos infó.</div>`;
        cont.innerHTML=`<div class="card"><div class="card-body"><div class="adm-section-title">Fontos infók</div><div id="adInfoList">${rowsHtml()}</div><button class="add-row" id="adInfoAdd">+ Új fontos infó</button><div style="margin-top:16px;text-align:right;"><button class="btn primary" id="adInfoSave" style="background:var(--blue);color:#fff;border-color:var(--blue);">Mentés</button></div></div></div>`;
        const list=document.getElementById("adInfoList");
        list.addEventListener('input', e=>{ const t=e.target; if(t.dataset.ii!==undefined&&t.dataset.if) infos[+t.dataset.ii][t.dataset.if]=t.value; });
        list.addEventListener('click', e=>{ const d=e.target.closest('[data-idel]'); if(d){ infos.splice(+d.dataset.idel,1); list.innerHTML=rowsHtml(); } });
        document.getElementById("adInfoAdd").addEventListener('click', ()=>{ infos.push({label:'',from:'',to:''}); list.innerHTML=rowsHtml(); });
        document.getElementById("adInfoSave").addEventListener('click', async e=>{
            const clean=infos.filter(x=>x.label&&x.label.trim()).map(x=>({label:x.label.trim(),from:String(x.from||'').slice(0,10),to:String(x.to||'').slice(0,10)}));
            e.currentTarget.disabled=true;
            try { await saveAppConfig({importantInfos:clean}); window._admCfg=Object.assign({},window._admCfg,{importantInfos:clean}); if(typeof updateImportantInfos==='function') updateImportantInfos(clean); alert('Mentve!'); }
            catch(err){ alert('Hiba: '+(err.message||err)); e.currentTarget.disabled=false; }
        });
    }

    // ===================== STRUKTÚRA OLDAL =====================
    // Személyes (nem megosztott) struktúra-rajz: structures/{uid} (Firestore),
    // localStorage csak offline/nincs-Firebase esetén tartalék, illetve gyors
    // induláshoz cache-ként. Vezetői "ránézés" esetén a megtekintett munkatárs
    // saját rajza jelenik meg, ugyanúgy mint a Havi/Éves tervnél.
    let strTree = null, strBusy = false;
    // Igaz, ha a felhőből NEM sikerült beolvasni a rajzot. Ilyenkor tilos
    // menteni: amit a képernyőn látunk, az nem a valódi adat, és a mentés
    // (teljes dokumentum-írás) felülírná a felhőben lévőt.
    let strLoadFailed = false;

    function strUid(){ return window.sfViewedUid || (window.sfCurrentUser && window.sfCurrentUser.uid) || 'local'; }
    function strKey(){ return 'sf_struktura_' + strUid(); }

    function strId(){ return Math.random().toString(36).slice(2,9); }

    const strBlank = () => ({ id:'root', name:'', role:'leader', children:[] });
    async function loadStrTree(){
        strLoadFailed = false;
        if(isConfigured){
            try {
                const remote = await getStructure(strUid());
                if(remote){ store.save(strKey(), remote); return remote; }
                // Nincs felhő-dokumentum: még sosem mentett – a helyi cache jöhet.
            } catch(e){
                // Jogosultsági vagy hálózati hiba: NEM tudjuk, mi van a felhőben.
                console.warn("Struktúra betöltése sikertelen:", e);
                strLoadFailed = true;
                return store.load(strKey(), null) || strBlank();
            }
        }
        return store.load(strKey(), null) || strBlank();
    }
    async function saveStrTree(t){
        if(strLoadFailed){
            alert('A struktúrát nem sikerült betölteni a felhőből, ezért a mentés le van tiltva – különben felülírná a felhőben tárolt rajzot.\n\nTöltsd újra az oldalt, és ha a hiba megmarad, szólj.');
            return;
        }
        store.save(strKey(), t);
        if(isConfigured){
            try { await saveStructure(strUid(), t); }
            catch(e){
                console.warn("Struktúra mentése a felhőbe sikertelen:", e);
                alert('A struktúra mentése a felhőbe nem sikerült: ' + (e && e.message || e));
                return;
            }
        }
        strHonapMent(t);
    }
    // ===== Havi állapotok: minden hónap utolsó ismert struktúrája megmarad, visszanézhető =====
    let strHonapok = {}, strMult = "";
    const strYm = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
    const strHonapKey = () => "sf_str_honapok_" + strUid();
    const STR_HO = ["január", "február", "március", "április", "május", "június", "július", "augusztus", "szeptember", "október", "november", "december"];
    const strHoNev = ym => ym.slice(0, 4) + ". " + STR_HO[+ym.slice(5, 7) - 1];
    async function strHonapokBetolt(){
        strHonapok = store.load(strHonapKey(), {}) || {};
        if(isConfigured && !strLoadFailed){
            try { strHonapok = await getStructureHonapok(strUid()) || {}; store.save(strHonapKey(), strHonapok); }
            catch(e){ console.warn("Havi struktúrák betöltése sikertelen:", e); }
        }
        if(strMult && !strHonapok[strMult]) strMult = "";
    }
    // a mostani állapot a folyó hónap mentése (csak ha változott)
    async function strHonapMent(t){
        if(strLoadFailed || !t) return;
        const ym = strYm(), most = JSON.stringify(t);
        if(strHonapok[ym] && JSON.stringify(strHonapok[ym].tree) === most) return;
        if(!(t.children || []).length && !strHonapok[ym]) return;   // üres rajzot nem mentünk
        strHonapok[ym] = { tree: JSON.parse(most), datum: new Date().toISOString() };
        store.save(strHonapKey(), strHonapok);
        if(isConfigured){
            try { await saveStructureHonap(strUid(), ym, strHonapok[ym].tree); }
            catch(e){ console.warn("Havi struktúra mentése sikertelen:", e); }
        }
    }
    function strLapos(node, out = []){ (node.children || []).forEach(c => { out.push(c); strLapos(c, out); }); return out; }
    function strMultSavHtml(){
        if(!strMult || !strHonapok[strMult]) return "";
        const regi = strLapos(strHonapok[strMult].tree), most = strLapos(strTree || strBlank());
        const nev = n => String(n.name || "").trim().toLowerCase();
        const regiN = new Set(regi.map(nev).filter(Boolean)), mostN = new Set(most.map(nev).filter(Boolean));
        const uj = most.filter(n => nev(n) && !regiN.has(nev(n))).map(n => n.name);
        const ki = regi.filter(n => nev(n) && !mostN.has(nev(n))).map(n => n.name);
        const db = (l, r) => l.filter(n => n.role === r).length;
        const ptRegi = strPoints(strHonapok[strMult].tree), ptMost = strPoints(strTree || strBlank()), dp = ptMost - ptRegi;
        const lista = l => l.slice(0, 6).map(escM).join(", ") + (l.length > 6 ? ` +${l.length - 6}` : "");
        return `<div class="str-mult-sav">
            <div class="str-mult-c"><b>${strHoNev(strMult)} – a hónap végi állapot</b><span>Csak megtekintés · ${regi.length} fő: ${db(regi, "leader")} vezető, ${db(regi, "member")} munkatárs, ${db(regi, "new")} új MT, ${db(regi, "pot")} potenciális · ${ptRegi} struktúra pont</span></div>
            <div class="str-mult-v">Azóta: <b class="${dp > 0 ? "fel" : dp < 0 ? "le" : ""}">${dp > 0 ? "+" : ""}${dp} pont</b>${uj.length ? ` · <span class="fel">+${uj.length} új:</span> ${lista(uj)}` : ""}${ki.length ? ` · <span class="le">−${ki.length} kikerült:</span> ${lista(ki)}` : ""}</div>
            <button type="button" class="btn" data-strmult="">Vissza a mostanihoz</button></div>`;
    }
    function strHonapSelHtml(){
        const most = strYm(), honapok = Object.keys(strHonapok).filter(k => k !== most && strHonapok[k] && strHonapok[k].tree).sort().reverse();
        if(!honapok.length) return `<span class="str-honap-ures" title="Minden hónap végi állapota automatikusan elmentődik, és itt visszanézhető lesz.">Havi mentés: ${strHoNev(most)} óta</span>`;
        return `<label class="str-honap" title="Korábbi hónapok végi állapota"><span>Állapot</span><select id="strHonapSel"><option value="">Most</option>${honapok.map(k => `<option value="${k}"${strMult === k ? " selected" : ""}>${strHoNev(k)}</option>`).join("")}</select></label>`;
    }

    const STR_ROLE_LABELS = { leader:'Vezető', member:'Munkatárs', new:'Új MT', pot:'Potenciális MT' };
    // Struktúra-pont szerepkörönként: vezető 2, munkatárs 1, új munkatárs még 0.
    const STR_ROLE_POINTS = { leader:2, member:1, new:0 };
    // Csak az első szint számít: a struktúra tetején álló (te) nem, és a
    // közvetlen beosztottak alatti mélyebb szintek sem.
    function strPoints(node){
        return (node.children||[]).reduce((s,c) => s + (STR_ROLE_POINTS[c.role]||0), 0);
    }

    // ===== Két megjelenítési variáns: "a" = Csendes hierarchia, "b" = Réteges mélység =====
    let strVariant = store.load('sf_str_variant', 'a');
    let strEdges = [];

    function strInitials(label){
        const n = String(label||'').trim();
        if(!n) return '?';
        const parts = n.split(/\s+/);
        if(parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
        return n.slice(0,2).toUpperCase();
    }

    function strNodeHtml(node, isRoot, depth){
        const roleClass = node.role || 'member';
        const label = node.name || STR_ROLE_LABELS[node.role] || 'Névtelen';
        const av = escM(strInitials(label));
        const pts = STR_ROLE_POINTS[node.role] || 0;
        const ptBadge = pts ? `<span class="str-pt" title="Struktúra pont">${pts} pont</span>` : '';
        const nodeHtml = strVariant === 'b'
            ? `<div class="str-node strB role-${roleClass}" data-nid="${node.id}" data-depth="${Math.min(depth,2)}">
                <span class="str-avatar">${av}</span>
                <span class="str-meta"><span class="str-name">${escM(label)}</span><span class="str-role">${STR_ROLE_LABELS[node.role]||''}</span></span>
                ${ptBadge}
            </div>`
            : `<div class="str-node strA role-${roleClass}${isRoot?' root':''}" data-nid="${node.id}">
                <span class="str-avatar">${av}</span>
                <span class="str-meta"><span class="str-name">${escM(label)}</span><span class="str-role"><span class="str-dot"></span>${STR_ROLE_LABELS[node.role]||''}</span></span>
                ${ptBadge}
            </div>`;
        const inner = `<div class="node-wrap">
            ${nodeHtml}
            <div class="str-node-btns">
                <button class="str-node-btn" data-str-edit="${node.id}" title="Szerkesztés">${sfIkon('ceruza')}</button>
                ${isRoot ? '' : `<button class="str-node-btn del" data-str-del="${node.id}" title="Törlés"><svg class="del-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/><path d="M10 11v6M14 11v6"/></svg></button>`}
            </div>
        </div>`;
        (node.children||[]).forEach(c => strEdges.push([node.id, c.id]));
        if(!node.children || node.children.length === 0){
            return `<div class="node-block">${inner}</div>`;
        }
        return `<div class="node-block">${inner}<div class="children">${node.children.map(c=>strNodeHtml(c,false,depth+1)).join('')}</div></div>`;
    }

    // A gyökér-csomópont körüli natúr (nagyítás előtti) méret alapján állítjuk be a
    // görgethető "sizer" elem méretét, hogy a nagyított fa is teljesen görgethető legyen.
    let strZoom = store.load('sf_str_zoom', 1);
    function strApplyZoom(){
        const canvas = document.getElementById('strCanvas');
        const sizer = document.getElementById('strZoomSizer');
        const label = document.getElementById('strZoomLabel');
        if(!canvas || !sizer) return;
        canvas.style.transform = `scale(${strZoom})`;
        const w = canvas.offsetWidth, h = canvas.offsetHeight;
        sizer.style.width = (w*strZoom) + 'px';
        sizer.style.height = (h*strZoom) + 'px';
        if(label) label.textContent = Math.round(strZoom*100) + '%';
        strDrawConnectors();
    }

    function strDrawConnectors(){
        const canvas = document.getElementById('strCanvas');
        const svg = document.getElementById('strSvg');
        if(!canvas || !svg) return;
        const z = strZoom || 1;
        const cRect = canvas.getBoundingClientRect();
        const w = canvas.offsetWidth, h = canvas.offsetHeight;
        svg.setAttribute('width', w);
        svg.setAttribute('height', h);
        const curved = strVariant === 'b';
        svg.innerHTML = curved ? `<defs><linearGradient id="strGradB" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${h}"><stop offset="0" stop-color="var(--navy)"/><stop offset="1" stop-color="var(--blue)"/></linearGradient></defs>` : '';
        strEdges.forEach(([pid,cid])=>{
            const p = canvas.querySelector(`.str-node[data-nid="${pid}"]`), c = canvas.querySelector(`.str-node[data-nid="${cid}"]`);
            if(!p || !c) return;
            const pr=p.getBoundingClientRect(), cr=c.getBoundingClientRect();
            // A getBoundingClientRect már a zoom-transzformált (megjelenített) pixelben ad
            // eredményt, ezért osztunk vissza z-vel, hogy az SVG saját (nem-skálázott)
            // koordinátarendszerében legyenek a pontok – a transform majd újra felskálázza.
            const px=(pr.left+pr.width/2-cRect.left)/z, py=(pr.bottom-cRect.top)/z;
            const cx=(cr.left+cr.width/2-cRect.left)/z, cy=(cr.top-cRect.top)/z;
            const midY=py+(cy-py)/2;
            const d = curved
                ? `M ${px} ${py} C ${px} ${midY} ${cx} ${midY} ${cx} ${cy}`
                : `M ${px} ${py} L ${px} ${midY} L ${cx} ${midY} L ${cx} ${cy}`;
            const path=document.createElementNS('http://www.w3.org/2000/svg','path');
            path.setAttribute('d', d);
            path.setAttribute('class', curved ? 'str-connectorB' : 'str-connectorA');
            if(curved) path.setAttribute('stroke','url(#strGradB)');
            svg.appendChild(path);
        });
    }

    // Fa → lapos lista a "Vezető" választóhoz. excludeId esetén az adott
    // csomópont és a leszármazottai kimaradnak (szerkesztésnél: ne lehessen
    // önmaga vagy saját beosztottja alá helyezni valakit).
    function strFlatten(node, excludeId, depth, out){
        out = out || [];
        if(excludeId && node.id === excludeId) return out;
        out.push({ id: node.id, name: node.name || STR_ROLE_LABELS[node.role] || 'Névtelen', depth: depth||0 });
        (node.children||[]).forEach(c => strFlatten(c, excludeId, (depth||0)+1, out));
        return out;
    }

    function strFindParent(tree, id){
        for(const c of (tree.children||[])){
            if(c.id === id) return tree;
            const f = strFindParent(c, id); if(f) return f;
        }
        return null;
    }

    // Az Admin "Csapat szerepkörök" fülének segédfüggvényei: egy csomópont
    // megkeresése email alapján, illetve a lehetséges "Vezető" választás
    // (a gyökér + minden 'leader' szerepkörű csomópont).

    // Tiszta render a memóriában lévő strTree-ből – nem tölt be semmit a hálózatról,
    // így egy szerkesztés után azonnal (optimistán) frissülhet a nézet.
    function renderStrukturaBody(){
        const body = document.getElementById("strukturaBody"); if(!body) return;
        strEdges = [];
        const mult = strMult && strHonapok[strMult] ? strHonapok[strMult].tree : null, fa = mult || strTree;
        body.classList.toggle("str-mult-mod", !!mult);
        const treeHtml = strNodeHtml(fa, true, 0);
        // Ha az olvasás elhasalt, ezt látnia kell: amit lát, az nem a valódi adat.
        const warn = strLoadFailed ? `<div class="str-warn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>
            <div><b>A struktúrát nem sikerült betölteni a felhőből.</b> Amit itt látsz, az csak ennek a böngészőnek a helyi másolata – lehet, hogy hiányos. A szerkesztés és a mentés le van tiltva, hogy ne írja felül a felhőben tárolt rajzot. Töltsd újra az oldalt.</div>
        </div>` : '';
        body.innerHTML = warn + `<div class="str-hero">
            <div class="str-hero-f"><div><h2>Struktúra</h2><p>A csapat felépítése – add hozzá a tagokat, és lásd a hierarchiát.</p></div>${strFulHtml()}</div>
            <div class="str-hero-e">
            <div class="str-pt-total" title="A közvetlen beosztottak pontjai – vezető 2, munkatárs 1 pont. A struktúra tetején álló és a mélyebb szintek nem számítanak bele.">
                <span class="lab">Struktúra pont</span><span class="val">${strPoints(fa)}</span>
            </div>
            ${strHonapSelHtml()}
            <div class="str-switch" id="strSwitch">
                <button class="str-switch-btn${strVariant==='a'?' active':''}" data-str-variant="a">Csendes</button>
                <button class="str-switch-btn${strVariant==='b'?' active':''}" data-str-variant="b">Réteges</button>
            </div>
            <div class="str-zoom" id="strZoomCtrl">
                <button class="str-zoom-btn" data-str-zoom="out" title="Kicsinyítés">−</button>
                <span class="str-zoom-label" id="strZoomLabel">${Math.round(strZoom*100)}%</span>
                <button class="str-zoom-btn" data-str-zoom="in" title="Nagyítás">+</button>
                <button class="str-zoom-btn str-zoom-reset" data-str-zoom="reset" title="Alaphelyzet (100%)">↺</button>
            </div>
            <button class="btn primary" id="strAddBtn" style="background:var(--blue);color:#fff;border-color:var(--blue);white-space:nowrap;">+ Új munkatárs</button>
            </div>
        </div>
        ${strMultSavHtml()}
        <div class="card"><div class="card-body" style="padding:0;"><div class="org-wrap"><div class="str-zoom-sizer" id="strZoomSizer"><div class="str-canvas" id="strCanvas"><svg class="str-connectors" id="strSvg"></svg><div class="str-tree">${treeHtml}</div></div></div></div></div></div>`;
        requestAnimationFrame(() => {
            strApplyZoom();
            // A fa szélesebb lehet a képernyőnél – a gyökér csomópontra görgetünk
            const wrap = body.querySelector('.org-wrap');
            if(wrap) wrap.scrollLeft = (wrap.scrollWidth - wrap.clientWidth) / 2;
        });
        wireStruktura();
    }

    async function loadAndRenderStruktura(){
        const body = document.getElementById("strukturaBody"); if(!body) return;
        body.innerHTML = '<div class="card pg-loading">Struktúra betöltése…</div>';
        strTree = await loadStrTree();
        await strHonapokBetolt();
        renderStrukturaBody();
        // a saját struktúra megnyitásakor a folyó hónap állapota is rögzül (ha még nincs, vagy változott)
        const sajat = window.sfCurrentUser && window.sfCurrentUser.uid;
        if(sajat && strUid() === sajat) strHonapMent(strTree);
    }

    let strWired = false;
    function wireStruktura(){
        const body = document.getElementById("strukturaBody"); if(!body || strWired) return;
        strWired = true;
        body.addEventListener('click', e=>{
            const swBtn = e.target.closest('[data-str-variant]');
            if(swBtn){
                strVariant = swBtn.dataset.strVariant;
                store.save('sf_str_variant', strVariant);
                renderStrukturaBody();
                return;
            }
            const zoomBtn = e.target.closest('[data-str-zoom]');
            if(zoomBtn){
                const act = zoomBtn.dataset.strZoom;
                strZoom = act === 'in' ? Math.min(1.6, +(strZoom+0.1).toFixed(2))
                    : act === 'out' ? Math.max(0.5, +(strZoom-0.1).toFixed(2))
                    : 1;
                store.save('sf_str_zoom', strZoom);
                strApplyZoom();
                return;
            }
            const multBtn = e.target.closest('[data-strmult]');
            if(multBtn){ strMult = multBtn.dataset.strmult; renderStrukturaBody(); return; }
            // korábbi hónap nézése közben nem lehet szerkeszteni
            if(strMult && e.target.closest('#strAddBtn, [data-str-edit], [data-str-del]')) return;
            const addBtn = e.target.closest('#strAddBtn');
            if(addBtn){ strOpenModal(null, null); return; }
            const editBtn = e.target.closest('[data-str-edit]');
            if(editBtn){ strOpenModal(editBtn.dataset.strEdit, null); return; }
            const delBtn = e.target.closest('[data-str-del]');
            if(delBtn){ strDeleteNode(delBtn.dataset.strDel); return; }
        });
        body.addEventListener('change', e => { if(e.target.id === 'strHonapSel'){ strMult = e.target.value; renderStrukturaBody(); } });
        window.addEventListener('resize', () => requestAnimationFrame(strDrawConnectors));
    }

    function strFindNode(tree, id){
        if(tree.id===id) return tree;
        for(const c of (tree.children||[])){
            const f=strFindNode(c,id); if(f) return f;
        }
        return null;
    }

    function strDeleteNode(id){
        function del(node){ node.children=(node.children||[]).filter(c=>c.id!==id).map(c=>{del(c);return c;}); }
        del(strTree);
        renderStrukturaBody();
        saveStrTree(strTree);
    }

    function strOpenModal(editId, parentId){
        const existing = editId ? strFindNode(strTree, editId) : null;
        const isRootEdit = existing && existing.id === strTree.id;
        const currentParent = existing ? strFindParent(strTree, existing.id) : null;
        const defaultParentId = currentParent ? currentParent.id : (parentId || strTree.id);
        // Ha nincs valódi választás (csak egyetlen lehetséges "Vezető" van – pl. az
        // első csapattag felvételekor, amikor még csak a gyökér létezik), nincs
        // értelme megjeleníteni a választót; mentéskor úgyis erre az egyre esik.
        const flatParents = isRootEdit ? [] : strFlatten(strTree, existing ? existing.id : null);
        const showParentSelect = !isRootEdit && flatParents.length > 1;
        const parentOptions = flatParents
            .map(n => `<option value="${n.id}"${n.id===defaultParentId?' selected':''}>${'&nbsp;&nbsp;'.repeat(n.depth)}${escM(n.name)}</option>`)
            .join('');
        const ov = document.createElement('div');
        ov.className = 'org-modal-ov';
        ov.innerHTML = `<div class="org-modal">
            <div class="org-modal-head">${existing ? 'Szerkesztés' : 'Új csapattag felvétele'}</div>
            <div class="org-modal-body">
                <div><label>Név</label><input id="strNameInp" value="${existing ? escM(existing.name) : ''}" placeholder="Teljes név" autofocus></div>
                <div><label>Szerepkör</label><select id="strRoleInp">
                    <option value="leader"${(!existing||existing.role==='leader')?' selected':''}>Vezető</option>
                    <option value="member"${(existing&&existing.role==='member')?' selected':''}>Munkatárs</option>
                    <option value="new"${(existing&&existing.role==='new')?' selected':''}>Új MT</option>
                    <option value="pot"${(existing&&existing.role==='pot')?' selected':''}>Potenciális MT</option>
                </select></div>
                ${showParentSelect ? `<div><label>Vezető</label><select id="strParentInp">${parentOptions}</select></div>` : ''}
            </div>
            <div class="org-modal-foot">
                <button class="btn" id="strCancel">Mégse</button>
                <button class="btn primary" id="strSave" style="background:var(--blue);color:#fff;border-color:var(--blue);">${existing ? 'Mentés' : 'Hozzáadás'}</button>
            </div>
        </div>`;
        document.body.appendChild(ov);
        const close = () => ov.remove();
        ov.addEventListener('click', e=>{ if(e.target===ov) close(); });
        ov.querySelector('#strCancel').addEventListener('click', close);
        ov.querySelector('#strNameInp').focus();
        ov.querySelector('#strSave').addEventListener('click', ()=>{
            const name = ov.querySelector('#strNameInp').value.trim();
            const role = ov.querySelector('#strRoleInp').value;
            const parentInp = ov.querySelector('#strParentInp');
            const newParentId = parentInp ? parentInp.value : null;
            if(existing){
                existing.name = name; existing.role = role;
                if(newParentId && (!currentParent || currentParent.id !== newParentId)){
                    if(currentParent) currentParent.children = currentParent.children.filter(c=>c.id!==existing.id);
                    const newParent = strFindNode(strTree, newParentId);
                    if(newParent){ if(!newParent.children) newParent.children=[]; newParent.children.push(existing); }
                }
            } else {
                const parent = strFindNode(strTree, newParentId || strTree.id);
                if(parent){ if(!parent.children) parent.children=[]; parent.children.push({id:strId(),name,role,children:[]}); }
            }
            close(); renderStrukturaBody();
            saveStrTree(strTree);
        });
        ov.querySelector('#strNameInp').addEventListener('keydown', e=>{ if(e.key==='Enter') ov.querySelector('#strSave').click(); });
    }

    // A Karrier-létra (pipák, a váltások dátuma, „Miért akarom?”) a Karrierterv oldalon szerkeszthető (kt*), karrier_letra/{uid}.

    // A Struktúra és a Karrierterv egy oldal két füle; a Struktúra az alap.
    let strFul = localStorage.getItem('sf_str_ful') === 'kt' ? 'kt' : 'str';
    const strKtTiltva = () => !!(window.sfBlockedPages && window.sfBlockedPages.has('karrierterv'));
    function strFulAllit(){
        if(strFul === 'kt' && strKtTiltva()) strFul = 'str';
        const kt = document.getElementById('karriertervBody'), st = document.getElementById('strFulStr');
        document.querySelectorAll('.str-ful-m').forEach(f => { f.hidden = strKtTiltva(); });
        document.querySelectorAll('[data-strful]').forEach(b => b.classList.toggle('on', b.dataset.strful === strFul));
        if(kt) kt.hidden = strFul !== 'kt';
        if(st) st.hidden = strFul === 'kt';
    }
    // a Struktúra / Karrierterv váltó: mindkét fül fejlécének jobb szélén (mint a többi oldalon)
    function strFulHtml(){
        return `<div class="sf-seg str-ful-m" role="tablist"${strKtTiltva() ? ' hidden' : ''}><button type="button" class="${strFul === 'str' ? 'on' : ''}" data-strful="str">Struktúra</button><button type="button" class="${strFul === 'kt' ? 'on' : ''}" data-strful="kt">Karrierterv</button></div>`;
    }
    window.sfStrKtLathato = () => { const p = document.getElementById('page-struktura'); return !!(p && !p.hidden && strFul === 'kt'); };
    window.sfShowStruktura = function(){
        strFulAllit();
        if(strFul === 'kt'){ if(typeof window.sfShowKarrierterv === 'function') window.sfShowKarrierterv(); }
        else loadAndRenderStruktura();
    };
    // Bárhonnan a Struktúra oldal adott fülére (pl. „Karrierterv megnyitása →” linkek).
    window.sfStrFulNyit = function(ful){
        strFul = ful === 'kt' ? 'kt' : 'str'; try { localStorage.setItem('sf_str_ful', strFul); } catch(_){}
        const l = document.querySelector('.nav a[data-page="struktura"]'), p = document.getElementById('page-struktura');
        if(p && !p.hidden) window.sfShowStruktura(); else if(l) l.click();
    };
    document.addEventListener('click', e => {
        const b = e.target.closest('[data-strful]'); if(!b) return;
        if(b.dataset.strful === strFul) return;
        window.sfStrFulNyit(b.dataset.strful);
    });

    // ===================== KARRIERTERV =====================
    // Hol tartasz, mikor éred el a következő szintet, és mi kell hozzá. A PG-ken közösen állítják be
    // a célpozíciót, a dátumot és a mérföldköveket (karrier_letra/{uid}.terv); a saját termelés az
    // Éves tervből jön, de a hivatalos portál szerinti értékkel felülírható (korrekció).
    const KT_LETRA = [
        { k:'rep1', n:'Reprezentáns 1', r:'R1', es:0 },
        { k:'rep2', n:'Reprezentáns 2', r:'R2', es:500 },
        { k:'rep3', n:'Reprezentáns 3', r:'R3', es:2000 },
        { k:'r4',   n:'Senior tanácsadó 1', r:'R4', es:8000, senior:true },
        { k:'r5',   n:'Senior tanácsadó 2', r:'R5', es:16000, senior:true },
        { k:'fiok', n:'Fiókvezető', r:'GST', es:1600, csapat:3000, vedes:3000, r2:3, vez:true },
        { k:'bl',   n:'Területi vezető', r:'BL', es:2400, csapat:5000, negyed:2, str:'1 GST + 4 R2, vagy 2 GST + 2 R2, vagy 3 GST', strOpc:[[1, 4], [2, 2], [3, 0]], vez:true },
        { k:'bd',   n:'Területi igazgató', r:'BD', es:3600, csapat:10000, negyed:2, str:'GST-kből és R2-kből álló struktúra (a karriertervi táblázat szerint)', vez:true },
        { k:'rd',   n:'Régióigazgató', r:'RD', es:3600, csapat:36000, negyed:2, str:'BL-ekből / GST-kből álló struktúra (a karriertervi táblázat szerint)', vez:true },
        { k:'ld',   n:'Országos igazgató', r:'LD', es:3600, csapat:84400, negyed:2, str:'BD-kből / BL-ekből álló struktúra (a karriertervi táblázat szerint)', vez:true },
    ];
    const KT_HO = ['Jan.','Febr.','Márc.','Ápr.','Máj.','Jún.','Júl.','Aug.','Szept.','Okt.','Nov.','Dec.'];
    const KT_HO_HOSSZU = ['január','február','március','április','május','június','július','augusztus','szeptember','október','november','december'];
    const ktTervCache = {};            // uid → terv (a Karrier-létra panel mentése is ezt viszi tovább)
    window.sfKtTerv = uid => ktTervCache[uid] || null;
    let ktAdat = null, ktTempoMod = 'most', ktCsapat = null;
    const ktUid = () => window.sfViewedUid || (window.sfCurrentUser && window.sfCurrentUser.uid) || '';
    const ktMas = () => !!(window.sfCurrentUser && ktUid() !== window.sfCurrentUser.uid);
    const ktSzerk = () => ktMas() || !!window.sfIsAdmin || !!window.sfIsLeader;
    const ktNum = v => { const n = parseFloat(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')); return isNaN(n) ? 0 : n; };
    const ktFt = n => new Intl.NumberFormat('hu-HU').format(Math.round(n));
    const ktHoK = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;          // „2027-01”
    const ktHoIdx = k => { const [y, m] = String(k).split('-').map(Number); return y * 12 + (m - 1); };
    const ktIdxHo = i => `${Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`;
    const ktHoNev = k => { const i = ktHoIdx(k); return `${Math.floor(i / 12)}. ${KT_HO_HOSSZU[i % 12]}`; };
    const ktSzint = k => KT_LETRA.find(x => x.k === k);
    const ktRang = k => KT_LETRA.findIndex(x => x.k === k);
    const ktNevSzerint = (a, b) => String(a.name || a.email || '').localeCompare(String(b.name || b.email || ''), 'hu');

    async function ktBetolt(uid){
        const most = new Date(), ev = most.getFullYear();
        const evek = [ev - 4, ev - 3, ev - 2, ev - 1, ev];
        const [doc, tree, ...eves] = await Promise.all([
            isConfigured ? getKarrierLetra(uid).catch(() => null) : Promise.resolve(store.load('sf_karrier_letra_' + uid, {})),
            isConfigured ? getStructure(uid).catch(() => null) : Promise.resolve(null),
            ...evek.map(y => isConfigured ? getEvesTerv(`${uid}_${y}`).catch(() => null) : Promise.resolve(null))]);
        // havi saját / csapat ES (tény és terv) hónap-kulcs szerint
        const ho = {};
        evek.forEach((y, i) => ((eves[i] && eves[i].months) || []).forEach((m, mi) => {
            const g = k => (m && m[k]) || {};
            ho[`${y}-${String(mi + 1).padStart(2, '0')}`] = { se: ktNum(g('sajat').e), st: ktNum(g('sajat').t), ce: ktNum(g('csapat').e), ct: ktNum(g('csapat').t) };
        }));
        const d = doc || {}, terv = Object.assign({ esemenyek: [], lepesek: [] }, d.terv || {});
        ktTervCache[uid] = terv;
        return { uid, doc: d, terv, tree, ho };
    }
    // a portál szerinti egyéni ES (ha be van írva), és utána az Éves terv elért értékei
    function ktSajatES(a){
        const t = a.terv, mostK = ktHoK(new Date());
        const korrHo = t.esKorrHo && /^\d{4}-\d{2}$/.test(t.esKorrHo) ? t.esKorrHo : '';
        const alap = korrHo ? ktNum(t.esKorr) : 0;
        const sum = Object.entries(a.ho).filter(([k]) => k <= mostK && (!korrHo || k > korrHo)).reduce((s, [, v]) => s + v.se, 0);
        return { es: alap + sum, korr: !!korrHo, korrHo };
    }
    // tempó: az utolsó 3 lezárt hónap átlaga; ha nincs adat, az éves terv következő 3 hónapja
    function ktTempok(a){
        const i0 = ktHoIdx(ktHoK(new Date()));
        const mult = [1, 2, 3].map(x => (a.ho[ktIdxHo(i0 - x)] || {}).se || 0);
        const jovo = [0, 1, 2].map(x => (a.ho[ktIdxHo(i0 + x)] || {}).st || 0);
        return { most: mult.reduce((s, x) => s + x, 0) / 3, terv: jovo.reduce((s, x) => s + x, 0) / 3, sajat: ktNum(a.terv.tempo) };
    }
    function ktTempo(a){ const t = ktTempok(a);
        if(ktTempoMod === 'sajat' && t.sajat > 0) return { v: t.sajat, mod: 'sajat' };
        if(ktTempoMod === 'terv' && t.terv > 0) return { v: t.terv, mod: 'terv' };
        if(t.most > 0) return { v: t.most, mod: 'most' };
        if(t.terv > 0) return { v: t.terv, mod: 'terv' };
        return { v: t.sajat, mod: t.sajat > 0 ? 'sajat' : 'nincs' }; }
    // aktuális negyedév csapat ES (mérés)
    function ktNegyedCsapat(a){ const d = new Date(), q0 = Math.floor(d.getMonth() / 3) * 3;
        return [0, 1, 2].reduce((s, x) => s + ((a.ho[`${d.getFullYear()}-${String(q0 + x + 1).padStart(2, '0')}`] || {}).ce || 0), 0); }
    // a jelenlegi szint: a pipált (elért) szintek közül a legmagasabb, vagy a termelésből adódó R-szint
    function ktJelenlegi(a, es){
        const d = a.doc || {};
        const pipalt = KT_LETRA.filter(x => d['done_' + x.k] || (x.k === 'rep1' && d.done_base)).map(x => x.k);
        const vez = pipalt.filter(k => ktSzint(k).vez).sort((x, y) => ktRang(y) - ktRang(x))[0];
        if(vez) return vez;
        const esbol = KT_LETRA.filter(x => !x.vez && x.es <= es).map(x => x.k).pop() || 'rep1';
        const pip = pipalt.filter(k => !ktSzint(k).vez).sort((x, y) => ktRang(y) - ktRang(x))[0];
        return pip && ktRang(pip) > ktRang(esbol) ? pip : esbol;
    }
    // út a célig: a hátralévő szintek sorban (vezetői célnál a senior szintek kimaradnak)
    function ktUt(jel, cel){
        const c = ktSzint(cel); if(!c) return [];
        return KT_LETRA.filter(x => ktRang(x.k) > ktRang(jel) && ktRang(x.k) <= ktRang(cel) && !(c.vez && x.senior) && !(ktSzint(jel).vez && !x.vez));
    }
    function ktAlapCel(jel){ const s = ktSzint(jel); return s.vez ? (KT_LETRA[ktRang(jel) + 1] || s).k : ktRang(jel) < ktRang('fiok') ? 'fiok' : jel; }
    // egy szint feltételei: [név, jelenlegi, kell, egység, megjegyzés]
    // m: a mérési időszak (ktMeres) – a többi feltételnek a mérés kezdetéig kell meglennie
    function ktFeltetelek(a, sz, es, r2db, m){
        const l = [], ma = ktHoIdx(ktHoK(new Date())), hatSzo = m ? `${ktDatumSzo(m.kezd)}-ig` : '';
        if(sz.es){ let al = '';
            if(m && es >= sz.es) al = `${hatSzo} kell – megvan`;
            else if(m){ const tv = ktTempo(a).v, varh = es + tv * Math.max(0, m.kezd - ma);
                al = `${hatSzo} kell` + (tv > 0 ? (varh >= sz.es ? ' · a tempóddal meglesz' : ` · a tempóddal ${ktFt(sz.es - varh)} ES hiányozna`) : ''); }
            l.push({ ik:'📈', n:`${ktFt(sz.es)} ES saját termelés`, v:es, kell:sz.es, u:'ES', al }); }
        if(sz.r2) l.push({ ik:'👥', n:`${sz.r2} direkt Reprezentáns 2 (negyedéven át aktív)`, v:r2db.db, kell:sz.r2, u:'fő', r2:true, al: m ? `${hatSzo} kell` : '' });
        if(sz.csapat){ const h = ktMeresHo(sz);
            const al = !m ? 'ez a negyedév (csapat)' : ma < m.kezd ? `ez a negyedév · a mérés ${ktIdoszakSzo(m)}` : ma <= m.veg ? 'ez a negyedév (a mérés alatt)' : 'ez a negyedév';
            l.push({ ik:'📊', n:`Mérés: ${ktFt(sz.csapat)} ES / negyedév${sz.negyed ? `, ${sz.negyed} negyedéven át` : ''} – a kinevezés előtti ${h} hónap`, v:ktNegyedCsapat(a), kell:sz.csapat, u:'ES', al }); }
        if(sz.vedes) l.push({ ik:'🛡️', n:`Védés: ${ktFt(sz.vedes)} ES / negyedév`, v:null, kell:sz.vedes, u:'ES', al:'a kinevezés után' });
        // a Struktúra első szintjéből: a vezetők (GST) és a Reprezentáns 2-k száma, és melyik összetételhez van a legközelebb
        if(sz.str){ const g = r2db.gst || 0, r = r2db.r2str || 0, alap = { ik:'🧩', n:`Struktúra: ${sz.str}`, str:true, gst:g, r2s:r };
            if(sz.strOpc){
                const legj = sz.strOpc.map(([gk, rk]) => ({ gk, rk, hg: Math.max(0, gk - g), hr: Math.max(0, rk - r) })).sort((x, y) => (x.hg + x.hr) - (y.hg + y.hr))[0];
                const kesz = !legj.hg && !legj.hr;
                l.push(Object.assign(alap, { ok: kesz, al: kesz ? `teljesül: ${legj.gk} GST${legj.rk ? ` + ${legj.rk} R2` : ''}` : `még ${[legj.hg ? `${legj.hg} GST` : '', legj.hr ? `${legj.hr} R2` : ''].filter(Boolean).join(' + ')} (${legj.gk} GST${legj.rk ? ` + ${legj.rk} R2` : ''} felé)` }));
            } else l.push(Object.assign(alap, { al: 'a karriertervi táblázat szerint' }));
            if(m) l[l.length - 1].al += ` · ${hatSzo} kell`;
        }
        return l;
    }
    // a direkt munkatársak (a Struktúra első szintje) és az ő szintjük (ha van fiókjuk az appban)
    async function ktDirektek(a){
        const gy = ((a.tree && a.tree.children) || []).filter(c => c && c.role !== 'pot');
        const emp = window.sfViewAsMind || window.sfViewAsEmployees || [];
        const nev = s => String(s || '').trim().toLowerCase();
        return Promise.all(gy.map(async c => { const e = emp.find(x => nev(x.name) && nev(x.name) === nev(c.name));
            let doc = null; if(e && isConfigured){ try { doc = await getKarrierLetra(e.uid); } catch(_){} }
            const d = doc || {}, pip = KT_LETRA.filter(x => d['done_' + x.k]).map(x => x.k).sort((x, y) => ktRang(y) - ktRang(x))[0];
            return { id: c.id, nev: c.name || 'Névtelen', uid: e ? e.uid : '', szint: pip || '', role: c.role || '', terv: (d.terv || {}), doc: d }; }));
    }
    // GST: a Struktúrában „Vezető” szerepű direkt (vagy a Karrier-létrán Fiókvezetőt pipált); R2: a többi, legalább Reprezentáns 2
    const ktGst = x => x.role === 'leader' || !!(x.szint && ktRang(x.szint) >= ktRang('fiok'));
    const ktR2db = l => { const ok = l.filter(x => x.szint && ktRang(x.szint) >= ktRang('rep2')), gst = l.filter(ktGst);
        return { db: ok.length, l, gst: gst.length, r2str: ok.filter(x => !ktGst(x)).length }; };

    window.sfShowKarrierterv = async function(){
        const body = document.getElementById('karriertervBody'); if(!body) return;
        const uid = ktUid(); if(!uid) return;
        if(!ktAdat || ktAdat.uid !== uid){ body.innerHTML = '<div class="card pg-loading">Karrierterv betöltése…</div>'; ktCsapat = null; }
        try { const a = await ktBetolt(uid); if(ktUid() !== uid) return; ktAdat = a; ktAdat.direkt = await ktDirektek(a); }
        catch(e){ body.innerHTML = `<div class="card"><div class="card-body" style="color:var(--red)">Nem sikerült betölteni a karriertervet: ${escM(e.message || e)}</div></div>`; return; }
        if(ktUid() !== uid) return;
        ktRajz();
    };
    function ktRajz(){
        const body = document.getElementById('karriertervBody'); if(!body || !ktAdat) return;
        // csak a saját (vagy a megnézett munkatárs) terve: a csapattagok adatai az ő saját karriertervükben vannak
        const a = ktAdat;
        const emp = (window.sfViewAsMind || window.sfViewAsEmployees || []).find(e => e.uid === a.uid);
        const fej = sfLapFej('Karrierterv', ktMas() ? `${escM(emp ? (emp.name || emp.email) : 'A munkatárs')} – hol tart, mikor éri el a következő szintet, és mi kell hozzá` : 'Hol tartasz, mikor éred el a következő szintet – és mi kell hozzá',
            strFulHtml());
        body.innerHTML = `<div class="kt2">${fej}${ktSajatHtml(a)}</div>`;
        ktBekot(body);
    }
    function ktSajatHtml(a){
        const t = a.terv, { es, korr, korrHo } = ktSajatES(a), jel = ktJelenlegi(a, es), cel = ktSzint(t.cel) && ktRang(t.cel) > ktRang(jel) ? t.cel : ktAlapCel(jel);
        const celSz = ktSzint(cel), ut = ktUt(jel, cel), kov = ut[0] || celSz, tempo = ktTempo(a), tok = ktTempok(a), r2 = ktR2db(a.direkt || []);
        const elerve = ktRang(jel) >= ktRang(cel), celDatum = ktCelDatum(a, cel);
        // a következő szint haladása és a becsült elérése
        const felt = ktFeltetelek(a, kov, es, r2), mert = felt.filter(f => f.v != null && f.kell);
        const pct = mert.length ? Math.round(mert.reduce((s, f) => s + Math.min(1, f.v / f.kell), 0) / mert.length * 100) : 100;
        const esHiany = Math.max(0, (kov.es || 0) - es);
        const honap = esHiany > 0 ? (tempo.v > 0 ? Math.ceil(esHiany / tempo.v) : null) : 0;
        // vezetői szintnél a termelés teljesülése után indulhat a mérés (a következő hónap elejétől), a kinevezés a mérés végén
        const meresKov = ktMeresHo(kov), m = ktMeres(celSz, celDatum);
        const becsK = honap == null ? '' : ktIdxHo(ktHoIdx(ktHoK(new Date())) + honap + (meresKov ? meresKov + 1 : 0));
        const fo = kov.vez ? `${pct}%` : `${Math.min(100, Math.round(es / (kov.es || 1) * 100))}%`;
        const foAl = kov.vez ? 'a feltételekből' : `${ktFt(Math.min(es, kov.es))} / ${ktFt(kov.es)} ES`;
        const szog = parseFloat(fo);
        const tempoSzo = { most: 'az elmúlt 3 hónap átlaga', terv: 'az éves terv következő 3 hónapja', sajat: 'a vezetőddel megbeszélt tempó', nincs: '' }[tempo.mod];
        const cim = elerve ? `Elérted a célpozíciót: ${escM(celSz.n)} 🎉` : esHiany > 0 ? `Még ${ktFt(esHiany)} ES a ${escM(kov.n)} szintig` : kov.vez ? `A ${escM(kov.n)} szinthez a termelés megvan` : `${escM(kov.n)}: a termelés megvan`;
        const hero = `<section class="card kt2-kart kt2-hero">
            <div class="kt2-gyuru" style="--p:${szog}"><div><b>${fo}</b><small>${escM(foAl)}</small></div></div>
            <div><div class="kt2-szint"><span class="chip">${escM(ktSzint(jel).n)} · ${ktSzint(jel).r}</span>${elerve ? '' : `→<span class="chip kov">${escM(kov.n)} · ${kov.r}</span>`}</div>
                <h2>${cim}</h2>
                <p>Egyéni termelés összesen: <b>${ktFt(es)} ES</b>${korr ? ` <span class="kt2-korr" title="A hivatalos portál szerinti érték (${escM(ktHoNev(korrHo))}), utána az Éves terv elért adatai">· portál szerint korrigálva</span>` : ' <span class="kt2-korr">· az Éves terv elért adataiból</span>'}${tempo.v > 0 ? `. Tempó: <b>${ktFt(tempo.v)} ES/hó</b> (${tempoSzo})` : '. Még nincs havi termelési adat az Éves tervben'}${esHiany > 0 && honap ? ` – ezzel kb. <b>${honap} hónap</b>` : ''}.${kov.vez && esHiany <= 0 && !elerve ? ' A többi feltétel lent látszik.' : ''}</p></div>
            <div class="kt2-becs"><small>${elerve ? 'Célpozíció' : meresKov ? 'Legkorábbi kinevezés' : 'Becsült elérés'}</small><b>${elerve ? escM(celSz.r) : esHiany <= 0 ? (meresKov ? escM(ktHoNev(ktIdxHo(ktHoIdx(ktHoK(new Date())) + 1 + meresKov))) : 'Most') : becsK ? escM(ktHoNev(becsK)) : '—'}</b>
                <span>${celDatum ? `célod: ${escM(celSz.n)} – ${escM(String(celDatum).replace(/-/g, '.'))}.` : 'a célnap lent, a Karrierlétrán adható meg'}${!elerve && meresKov ? `<br>${m && kov === celSz ? `mérés: ${escM(ktIdoszakSzo(m))}` : `${meresKov} hónap mérés után, ha a többi feltétel is megvan`}` : ''}</span>
                <div class="kt2-tempo">${[['most', 'Mostani tempó', tok.most], ['terv', 'Éves terv szerint', tok.terv], ['sajat', 'Megbeszélt', tok.sajat]].filter(x => x[2] > 0).map(([k, n]) => `<button type="button" class="${tempo.mod === k ? 'on' : ''}" data-kttempo="${k}">${n}</button>`).join('')}</div></div>
        </section>`;
        // idővonal
        const ma = ktHoIdx(ktHoK(new Date()));
        const celI = celDatum ? ktHoIdx(String(celDatum).slice(0, 7)) : null;
        const tetelek = [];
        (t.esemenyek || []).forEach(x => { if(!/^\d{4}-\d{2}$/.test(x.ho || '')) return; tetelek.push({ i: ktHoIdx(x.ho), sav: x.tip === 'merfoldko' ? 'le' : 'fel', cls: x.tip === 'merfoldko' ? 'es' : 'esem', ok: !!x.kesz, cim: x.cim || '' }); });
        // a hátralévő szintek ES-küszöbe a tempó szerint becsülve; az elért szintek a váltás dátumán
        let kum = es; ut.forEach(sz => { if(!sz.es || sz.es <= es) return; const h = tempo.v > 0 ? Math.ceil((sz.es - es) / tempo.v) : null; if(h != null) tetelek.push({ i: ma + h, sav: 'le', cls: 'es becs', cim: `${sz.r} · ${ktFt(sz.es)} ES` }); });
        KT_LETRA.forEach(sz => { const d = a.doc[sz.k]; if(typeof d === 'string' && /^\d{4}-\d{2}/.test(d) && a.doc['done_' + sz.k]) tetelek.push({ i: ktHoIdx(d.slice(0, 7)), sav: 'le', cls: 'es ok', cim: `${sz.r} ✓` }); });
        if(celI != null) tetelek.push({ i: celI, sav: 'fel', cls: 'cel', cim: `${celSz.n}<br>${escM(String(celDatum).replace(/-/g, '.'))}.`, html: true });
        if(m) tetelek.push({ i: m.kezd, sav: 'fel', cls: 'meres', cim: `Mérés kezdete<br>${escM(ktDatumSzo(m.kezd))} – a feltételek határideje`, html: true });
        const tol = Math.min(ma - 2, ...tetelek.filter(x => x.i >= ma - 6).map(x => x.i)), ig = Math.min(tol + 20, Math.max(ma + 8, ...tetelek.map(x => x.i).filter(i => i <= ma + 24)));
        const n = Math.max(1, ig - tol), poz = i => ((i - tol) / n * 100);
        const latszik = tetelek.filter(x => x.i >= tol && x.i <= ig).sort((x, y) => x.i - y.i);
        const szint = { fel: [], le: [] };
        latszik.forEach(x => { const l = szint[x.sav]; let lv = 0; while(l.some(y => y.lv === lv && Math.abs(y.i - x.i) < n / 7)) lv++; x.lv = Math.min(lv, 2); l.push(x); });
        const honapok = []; for(let i = tol; i <= ig; i++) honapok.push(`<div class="ho${i === ma ? ' ma' : ''}${i < ma ? ' mult' : ''}" style="left:${poz(i)}%"><i></i><span>${KT_HO[i % 12]}${i === ma ? ' · ma' : ''}</span></div>`);
        const evek = []; for(let i = tol; i <= ig; i++) if(i === tol || i % 12 === 0) evek.push(`<span class="kt2-ev" style="left:${poz(i)}%">${Math.floor(i / 12)}</span>`);
        const idovonal = `<section class="card kt2-kart">
            <div class="kt2-fej2"><h3>Az út a célig – ${escM(celSz.n)}</h3><span class="al">· minden PG-n közösen átbeszélve${ktMas() ? ' a munkatárssal' : ' a vezetőddel'}</span>${ktSzerk() ? '<button type="button" class="kt2-gomb kis" data-ktszerk>Terv szerkesztése</button>' : ''}</div>
            <div class="kt2-tlw"><div class="kt2-tl" style="--n:${n}">
                <div class="vonal"></div><div class="kesz" style="width:${Math.max(0, Math.min(100, poz(ma)))}%"></div>
                ${evek.join('')}${honapok.join('')}
                ${latszik.map(x => `<div class="kt2-m ${x.cls}${x.ok ? ' ok' : ''} ${x.sav} lv${x.lv}" style="left:${poz(x.i)}%"><div class="dob">${x.html ? x.cim : escM(x.cim)}</div><div class="sz"></div></div>`).join('')}
            </div></div>
            <div class="kt2-leg"><span><i style="background:#14a38b"></i>Képzés, szeminárium</span><span><i style="background:#fff;border:2px solid #e8892a"></i>Mérföldkő</span><span><i style="background:#fff;border:2px dashed #e8892a"></i>Becslés a tempó alapján</span><span><i style="background:#e8892a"></i>Célpozíció</span></div>
            ${!(t.esemenyek || []).length && !celDatum ? `<p class="kt2-ures">Még nincs beállítva célnap és mérföldkő. ${ktSzerk() ? 'A „Terv szerkesztése” gombbal add meg (pl. MNB vizsga, Előkészítő szeminárium, 500 ES).' : 'A PG-n a vezetőddel közösen állítjátok be.'}</p>` : ''}
        </section>`;
        // a célszint feltételei
        const cf = ktFeltetelek(a, celSz, es, r2, m);
        const celMeres = ktMeresHo(celSz);
        const meresSor = !celMeres || elerve ? '' : m
            ? `<p class="kt2-meres">Kinevezés: <b>${escM(String(celDatum).replace(/-/g, '.'))}.</b> · Mérési időszak: <b>${escM(ktIdoszakSzo(m))}</b> (${m.h} hónap) · A többi feltételnek <b>${escM(ktDatumSzo(m.kezd))}-ig</b> meg kell lennie.</p>`
            : `<p class="kt2-meres">A mérési időszak a kinevezéstől visszaszámolva ${celMeres} hónap, és a többi feltételnek a mérés kezdetéig meg kell lennie. Add meg a célnapot a Karrierlétrán, és kiszámoljuk a határidőket.</p>`;
        const kritHtml = cf.map(f => { const ok = f.ok != null ? f.ok : f.v != null && f.kell && f.v >= f.kell, p = f.v != null && f.kell ? Math.min(100, f.v / f.kell * 100) : 0;
            if(f.str) return `<div class="kt2-k${ok ? ' ok' : ''}"><span class="ik">${ok ? '✓' : f.ik}</span><div><b>${escM(f.n)}</b>
                <div class="kt2-avs">${r2.l.length ? r2.l.map(x => { const t = ktGst(x) ? 'GST' : x.szint ? ktSzint(x.szint).r : '?';
                    return `<span title="${escM(ktGst(x) ? 'Vezető a Struktúrában' : x.szint ? ktSzint(x.szint).n : 'Nincs megadva a szintje (nincs fiókja vagy nem pipálta a Karrier-létrán)')}"><i>${escM(strInitials(x.nev))}</i>${escM(x.nev)} · ${t}</span>`; }).join('') : '<span class="ures">Még nincs direkt munkatárs a Struktúrában</span>'}</div></div>
                <em>${f.gst} GST + ${f.r2s} R2<small>${escM(f.al || '')}</small></em></div>`;
            return `<div class="kt2-k${ok ? ' ok' : ''}"><span class="ik">${ok ? '✓' : f.ik}</span><div><b>${escM(f.n)}</b>
                ${f.r2 ? `<div class="kt2-avs">${r2.l.map(x => `<span title="${escM(x.szint ? ktSzint(x.szint).n : 'Nincs megadva a szintje (nincs fiókja vagy nem pipálta a Karrier-létrán)')}"><i>${escM(strInitials(x.nev))}</i>${escM(x.nev)} · ${x.szint ? ktSzint(x.szint).r : '?'}</span>`).join('')}${r2.db < (f.kell || 0) ? `<span class="ures">+ ${f.kell - r2.db} hely</span>` : ''}</div>`
                    : f.v != null ? `<div class="sav"><i style="width:${p.toFixed(1)}%"></i></div>` : ''}</div>
                <em>${f.v != null ? `${ktFt(f.v)}<small>/ ${ktFt(f.kell)} ${f.u}${f.al ? ' · ' + escM(f.al) : ''}</small>` : `—<small>${escM(f.al || '')}</small>`}</em></div>`; }).join('');
        const kepz = (t.esemenyek || []).filter(x => x.tip !== 'merfoldko');
        const krit = `<section class="card kt2-kart">
            <div class="kt2-fej2"><h3>Mi kell a ${escM(celSz.n)} szinthez?</h3><span class="al">· a feltételek és ahol most tartasz</span></div>${meresSor}
            <div class="kt2-krit">${kritHtml}${kepz.map(x => `<div class="kt2-k${x.kesz ? ' ok' : ''}"><span class="ik">${x.kesz ? '✓' : '🎓'}</span><div><b>${escM(x.cim)}</b></div><em>${x.kesz ? 'Kész' : '—'}<small>${escM(ktHoNev(x.ho))}</small></em></div>`).join('')}</div>
        </section>`;
        // karrier-beszélgetés (minden PG-n átbeszélik)
        const miert = (a.doc && a.doc.miert) || {}, mv = PG_MIERT_FIELDS.map(([k, l]) => [l, String(miert[k] || '').trim()]).filter(x => x[1]);
        const lep = (t.lepesek || []).filter(Boolean);
        const pg2 = `<section class="card kt2-kart kt2-pg">
            <div class="kt2-fej2"><h3>Karrier-beszélgetés</h3><span class="al">· minden PG-n, ${ktMas() ? 'a munkatárssal' : 'a vezetőddel'}</span></div>
            ${mv.length ? `<div class="kt2-miert"><b>Miért akarom?</b> ${mv.slice(0, 2).map(([l, v]) => `<span title="${escM(l)}">„${escM(v)}”</span>`).join(' ')}</div>` : `<div class="kt2-miert ures">A „Miért akarom a következő pozíciót?” válaszok a Csendes PG oldalsávjában írhatók meg.</div>`}
            ${lep.length ? `<ul>${lep.map(x => `<li>${escM(x)}</li>`).join('')}</ul>` : `<p class="kt2-ures">Még nincsenek megbeszélt következő lépések.</p>`}
            <div class="kt2-gombok">${ktSzerk() ? '<button type="button" class="kt2-gomb" data-ktszerk>Célpozíció, dátum, lépések</button>' : ''}<button type="button" class="kt2-gomb" data-ktkorr>Portál szerinti ES megadása</button>${!ktMas() && lep.length ? '<button type="button" class="kt2-gomb fo" data-ktfeladat>Feladat a lépésekből</button>' : ''}</div>
        </section>`;
        // létra: a pipával jelölöd, amit elértél, a dátum a váltás napja (a célszintnél a célnap)
        const letra = [{ k:'base', n:'Indulás', r:'Indulás', es:0, base:true }, ...KT_LETRA.filter(x => !(celSz.vez && x.senior) || ktRang(x.k) <= ktRang(jel))];
        const letraHtml = `<section class="card kt2-kart"><div class="kt2-fej2"><h3>Karrierlétra</h3><span class="al">· pipáld ki, amit elértél, és add meg a váltás dátumát – a célszintnél a célnapot</span></div>
            <div class="kt2-letra">${letra.map((x, i) => {
                const kesz = !!a.doc['done_' + x.k], celFok = x.k === cel && !kesz;
                const cls = x.base ? (kesz ? 'volt' : '') : x.k === jel ? 'most' : ktRang(x.k) < ktRang(jel) && !(ktSzint(jel).vez && x.senior) ? 'volt' : x.k === cel ? 'cel' : x.k === kov.k ? 'kov' : '';
                const datum = celFok ? celDatum : (typeof a.doc[x.k] === 'string' ? a.doc[x.k] : '');
                const kfelt = (KARRIER_TIERS.find(z => z.tier === x.k) || {}).reqs;
                const sz = x.base ? 'Alapfeltételek' : `${x.es ? ktFt(x.es) + ' ES' : 'Kezdés'}${x.r2 ? ` + ${x.r2} × R2` : ''}${x.csapat ? `<br>${ktFt(x.csapat)} ES/negyedév` : ''}`;
                return `<div class="kt2-fok ${cls}${kesz ? ' kesz' : ''}" style="height:${112 + i * 9}px"${kfelt ? ` title="${escM(kfelt.join('\n'))}"` : ''}>
                    <button type="button" class="kt2-lpipa${kesz ? ' on' : ''}" data-ktpipa="${x.k}" aria-pressed="${kesz}" title="${kesz ? 'Elértem – kattints a visszavonáshoz' : 'Elértem ezt a szintet'}">✓</button>
                    <b>${escM(x.base ? x.n : x.vez ? x.n : x.r + (x.senior ? ' · ' + x.n.replace('Senior tanácsadó', 'Senior') : ''))}</b><small>${sz}</small>
                    ${x.base ? '' : `<input type="date" class="kt2-fdatum" data-ktfdatum="${x.k}"${celFok ? ' data-ktcelnap="1"' : ''} value="${escM(datum)}" title="${kesz ? 'Váltásom időpontja' : celFok ? 'Célnap' : 'Tervezett időpont'}" aria-label="${escM(x.n)} – ${kesz ? 'váltásom időpontja' : celFok ? 'célnap' : 'tervezett időpont'}">`}</div>`; }).join('')}</div></section>`;
        return `${hero}${idovonal}<div class="kt2-racs">${krit}${pg2}</div>${letraHtml}`;
    }
    // Mérési időszak: a kinevezéstől (a célnap hónapja) visszaszámolva – GST: 3 hónap, BL és felette: 6 hónap.
    // A többi feltételnek (saját termelés, struktúra) a mérés kezdetéig kell meglennie.
    const ktMeresHo = sz => sz && sz.vez && sz.csapat ? (sz.negyed || 1) * 3 : 0;
    function ktMeres(sz, celDatum){
        const h = ktMeresHo(sz); if(!h || !/^\d{4}-\d{2}/.test(celDatum || '')) return null;
        const kin = ktHoIdx(String(celDatum).slice(0, 7)); return { h, kezd: kin - h, veg: kin - 1, kin };
    }
    const ktDatumSzo = i => `${Math.floor(i / 12)}.${String(i % 12 + 1).padStart(2, '0')}.01.`;
    const ktIdoszakSzo = m => { const ev = i => Math.floor(i / 12);
        return `${ev(m.kezd)}. ${KT_HO_HOSSZU[m.kezd % 12]} – ${ev(m.veg) !== ev(m.kezd) ? ev(m.veg) + '. ' : ''}${KT_HO_HOSSZU[m.veg % 12]}`; };
    // a célszint dátuma: a terv célnapja, ha nincs, a létrán a szinthez írt (még el nem ért) dátum – egy dátum, két helyen látszik
    function ktCelDatum(a, cel){
        const t = a.terv || {}, d = a.doc || {};
        return t.celDatum || (typeof d[cel] === 'string' && !d['done_' + cel] ? d[cel] : '');
    }
    // a létra mezői (done_*, a szint dátuma, miert.*) – csak a megadott kulcsok íródnak (merge)
    async function ktLetraMent(uid, mezok){
        const bele = (d, k, v) => { if(k === 'miert') d.miert = Object.assign({}, d.miert || {}, v); else d[k] = v; };
        if(ktAdat && ktAdat.uid === uid) Object.entries(mezok).forEach(([k, v]) => bele(ktAdat.doc, k, v));
        const l = store.load('sf_karrier_letra_' + uid, {}); Object.entries(mezok).forEach(([k, v]) => bele(l, k, v)); store.save('sf_karrier_letra_' + uid, l);
        if(isConfigured) await saveKarrierLetraMezok(uid, mezok);
    }
    async function ktTervMent(uid, terv){
        ktTervCache[uid] = terv;
        if(!isConfigured){ const d = store.load('sf_karrier_letra_' + uid, {}); d.terv = terv; store.save('sf_karrier_letra_' + uid, d); return; }
        await saveKarrierTerv(uid, terv);
    }
    function ktBekot(body){
        body.querySelectorAll('[data-kttempo]').forEach(b => b.addEventListener('click', () => { ktTempoMod = b.dataset.kttempo; ktRajz(); }));
        body.querySelectorAll('[data-ktszerk]').forEach(b => b.addEventListener('click', () => ktSzerkAblak()));
        body.querySelector('[data-ktkorr]')?.addEventListener('click', () => ktKorrAblak());
        // létra: pipa (elértem) – ha még nincs dátuma, a mai nap lesz a váltás dátuma (átírható)
        body.querySelectorAll('[data-ktpipa]').forEach(b => b.addEventListener('click', async () => {
            const k = b.dataset.ktpipa, uid = ktAdat.uid, uj = !ktAdat.doc['done_' + k], mezok = { ['done_' + k]: uj };
            if(uj && k !== 'base' && !ktAdat.doc[k]) mezok[k] = new Date().toISOString().slice(0, 10);
            b.disabled = true;
            let ok = true;
            try { await ktLetraMent(uid, mezok); } catch(err){ ok = false; alert('Nem sikerült menteni: ' + (err.message || err)); }
            if(ktAdat && ktAdat.uid === uid) ktRajz();
            if(ok && uj && k !== 'base') ktUnnep(k, uid);
        }));
        // létra: dátum – a célszintnél ez a célnap is
        body.querySelectorAll('[data-ktfdatum]').forEach(inp => inp.addEventListener('change', async () => {
            const k = inp.dataset.ktfdatum, uid = ktAdat.uid, v = inp.value || '';
            try {
                await ktLetraMent(uid, { [k]: v });
                if(inp.dataset.ktcelnap){ const terv = Object.assign({}, ktAdat.terv, { celDatum: v }); if(!ktSzint(terv.cel)) terv.cel = k; await ktTervMent(uid, terv); ktAdat.terv = terv; }
            } catch(err){ alert('Nem sikerült menteni: ' + (err.message || err)); }
            if(ktAdat && ktAdat.uid === uid) ktRajz();
        }));
        body.querySelector('[data-ktfeladat]')?.addEventListener('click', async e => { const b = e.currentTarget, lep = (ktAdat.terv.lepesek || []).filter(Boolean);
            if(typeof window.sfCreateTask !== 'function' || !confirm(`${lep.length} feladat jön létre a Google Tasksban a megbeszélt lépésekből. Mehet?`)) return;
            b.disabled = true; b.textContent = 'Létrehozás…';
            try { for(const x of lep) await window.sfCreateTask(x, 'Karrierterv', '', ''); b.textContent = 'Kész ✓'; }
            catch(err){ alert('Nem sikerült létrehozni: ' + (err.message || err)); b.disabled = false; b.textContent = 'Feladat a lépésekből'; } });
    }
    // Karrierszint-lépés: ha magadnak pipálod, rögtön egész képernyős ünneplés; ha a vezető pipálja a munkatársnak,
    // a munkatárs a következő belépéskor kapja meg (Sikerek), a vezető ott üzenetet is írhat hozzá.
    function ktUnnep(k, uid){
        const sz = ktSzint(k); if(!sz) return;
        const kovK = ktAlapCel(k), kov = kovK !== k ? ktSzint(kovK) : null;
        const kovSzo = kov ? `Következő cél: ${kov.n}${kov.es ? ` – ${ktFt(kov.es)} ES` : ''}` : '';
        const ut = KT_LETRA.filter(x => !x.senior || x.k === k), i = ut.findIndex(x => x.k === k);
        const letra = ut.slice(Math.max(0, i - 1), i + 3).map(x => ({ r: x.vez ? x.n : x.r, a: x.k === k ? 'uj' : ktRang(x.k) < ktRang(k) ? 'ok' : '' }));
        const adat = { tipus: 'karrier', cim: `${sz.n} lettél!`, szint: k, kov: kovSzo, letra, al: sz.es ? `${ktFt(sz.es)} ES saját termelés – megvan` : '' };
        if(ktMas()){
            const me = window.sfCurrentUser || {}, emp = (window.sfViewAsMind || window.sfViewAsEmployees || []).find(e => e.uid === uid) || {};
            const nev = emp.name || emp.email || 'A munkatárs';
            if(typeof window.sfAddSiker === 'function') window.sfAddSiker(Object.assign(adat, { mtUid: uid, mtNev: nev, vezUid: me.uid || '', vezNev: me.name || '', uzenet: '', datum: new Date().toISOString().slice(0, 10) }))
                .then(() => { if(typeof sfToast === 'function') sfToast(`${nev} a következő belépéskor ünneplést kap. Üzenetet a Beállítások → Vezetői → Sikerek alatt írhatsz hozzá.`); })
                .catch(e => console.warn('A siker felvitele nem sikerült:', e));
        } else if(typeof window.sfUnnepel === 'function') window.sfUnnepel(Object.assign(adat, { nev: (window.sfCurrentUser || {}).name || '' }));
    }
    // a hivatalos portál szerinti egyéni ES (a portál a mérvadó) – ettől a hónaptól az Éves terv adatai adódnak hozzá
    function ktKorrAblak(){
        const t = ktAdat.terv, { es } = ktSajatES(ktAdat);
        const ov = document.createElement('div'); ov.className = 'modal-overlay';
        ov.innerHTML = `<div class="modal kt2-modal" role="dialog" aria-modal="true"><div class="modal-head">Egyéni ES a portál szerint</div>
            <div class="modal-body"><p class="kt2-ures" style="margin:0 0 10px">A hivatalos portál a mérvadó. Írd be az ott látható teljes (történelmi) egyéni ES-t és a hónapot, ameddig benne van – az utána következő hónapokat az Éves terv elért értékeiből adjuk hozzá. Most: <b>${ktFt(es)} ES</b>.</p>
                <label>Egyéni ES összesen<input type="number" min="0" step="1" id="ktKorrEs" value="${escM(t.esKorr != null ? t.esKorr : '')}" placeholder="pl. 1240"></label>
                <label>Ameddig benne van (hónap)<input type="month" id="ktKorrHo" value="${escM(t.esKorrHo || ktIdxHo(ktHoIdx(ktHoK(new Date())) - 1))}"></label></div>
            <div class="modal-foot">${t.esKorrHo ? '<button class="btn" data-ktkorrtor style="margin-right:auto">Korrekció törlése</button>' : ''}<button class="btn" data-ktzar>Mégse</button><button class="btn primary" data-ktment>Mentés</button></div></div>`;
        document.body.appendChild(ov);
        const zar = () => ov.remove();
        ov.addEventListener('click', async e => {
            if(e.target === ov || e.target.closest('[data-ktzar]')) return zar();
            const tor = e.target.closest('[data-ktkorrtor]'), ment = e.target.closest('[data-ktment]'); if(!tor && !ment) return;
            const terv = Object.assign({}, ktAdat.terv);
            if(tor){ terv.esKorr = null; terv.esKorrHo = ''; }
            else { const v = ov.querySelector('#ktKorrEs').value, h = ov.querySelector('#ktKorrHo').value; if(v === '' || !h){ alert('Add meg az ES-t és a hónapot.'); return; } terv.esKorr = ktNum(v); terv.esKorrHo = h; }
            try { await ktTervMent(ktAdat.uid, terv); ktAdat.terv = terv; zar(); ktRajz(); } catch(err){ alert('Nem sikerült menteni: ' + (err.message || err)); }
        });
        ov.querySelector('#ktKorrEs').focus();
    }
    // célpozíció, célnap, megbeszélt tempó, mérföldkövek és következő lépések (minden PG-n átbeszélve)
    function ktSzerkAblak(){
        const t = JSON.parse(JSON.stringify(ktAdat.terv || {})); t.esemenyek = t.esemenyek || []; t.lepesek = t.lepesek || [];
        const { es } = ktSajatES(ktAdat), jel = ktJelenlegi(ktAdat, es);
        const cel0 = ktSzint(t.cel) && ktRang(t.cel) > ktRang(jel) ? t.cel : ktAlapCel(jel), celNap0 = ktCelDatum(ktAdat, cel0);
        const ov = document.createElement('div'); ov.className = 'modal-overlay';
        const sor = (x, i) => `<div class="kt2-esor" data-i="${i}"><input type="month" class="kt-eho" value="${escM(x.ho || '')}" aria-label="Hónap"><input type="text" class="kt-ecim" value="${escM(x.cim || '')}" placeholder="pl. Előkészítő szeminárium / 500 ES" aria-label="Megnevezés">
            <select class="kt-etip" aria-label="Típus"><option value="kepzes"${x.tip !== 'merfoldko' ? ' selected' : ''}>Képzés</option><option value="merfoldko"${x.tip === 'merfoldko' ? ' selected' : ''}>Mérföldkő</option></select>
            <label class="kt2-pipa" title="Teljesítve"><input type="checkbox" class="kt-ekesz"${x.kesz ? ' checked' : ''}> kész</label><button type="button" class="kt2-x" data-ktetor="${i}" aria-label="Törlés">×</button></div>`;
        const rajz = () => { ov.querySelector('.kt2-elista').innerHTML = t.esemenyek.map(sor).join('') || '<p class="kt2-ures">Még nincs mérföldkő.</p>'; };
        const olvas = () => { ov.querySelectorAll('.kt2-esor').forEach(r => { const x = t.esemenyek[+r.dataset.i]; x.ho = r.querySelector('.kt-eho').value; x.cim = r.querySelector('.kt-ecim').value.trim(); x.tip = r.querySelector('.kt-etip').value; x.kesz = r.querySelector('.kt-ekesz').checked; }); };
        ov.innerHTML = `<div class="modal kt2-modal szeles" role="dialog" aria-modal="true"><div class="modal-head">Karrierterv – a megbeszélt terv</div>
            <div class="modal-body">
                <div class="kt2-mezok"><label>Célpozíció<select id="ktCel">${KT_LETRA.filter(x => ktRang(x.k) > ktRang(jel)).map(x => `<option value="${x.k}"${x.k === cel0 ? ' selected' : ''}>${escM(x.n)} (${x.r})</option>`).join('')}</select></label>
                    <label>Célnap<input type="date" id="ktCelDatum" value="${escM(celNap0)}"></label>
                    <label>Megbeszélt tempó (ES/hó)<input type="number" min="0" id="ktTempoBe" value="${escM(t.tempo || '')}" placeholder="pl. 250"></label></div>
                <div class="kt2-mcim">Mérföldkövek és képzések <button type="button" class="btn" data-ktuj>+ Új</button></div>
                <div class="kt2-elista"></div>
                <div class="kt2-mcim">Következő lépések <small>(soronként egy)</small></div>
                <textarea id="ktLep" rows="4" placeholder="pl. havi 250 ES saját termelés januártól&#10;2 új munkatárs-jelölt márciusig">${escM(t.lepesek.join('\n'))}</textarea>
            </div>
            <div class="modal-foot"><span class="kt2-hiba"></span><button class="btn" data-ktzar>Mégse</button><button class="btn primary" data-ktment>Mentés</button></div></div>`;
        document.body.appendChild(ov); rajz();
        const zar = () => ov.remove();
        ov.addEventListener('click', async e => {
            if(e.target === ov || e.target.closest('[data-ktzar]')) return zar();
            if(e.target.closest('[data-ktuj]')){ olvas(); t.esemenyek.push({ id: Date.now().toString(36), ho: ktHoK(new Date()), cim: '', tip: 'kepzes', kesz: false }); rajz(); const c = ov.querySelectorAll('.kt-ecim'); c[c.length - 1]?.focus(); return; }
            const tr = e.target.closest('[data-ktetor]'); if(tr){ olvas(); t.esemenyek.splice(+tr.dataset.ktetor, 1); rajz(); return; }
            if(e.target.closest('[data-ktment]')){
                olvas();
                t.esemenyek = t.esemenyek.filter(x => x.cim && /^\d{4}-\d{2}$/.test(x.ho || '')).sort((x, y) => x.ho.localeCompare(y.ho));
                t.cel = ov.querySelector('#ktCel').value; t.celDatum = ov.querySelector('#ktCelDatum').value;
                t.tempo = ov.querySelector('#ktTempoBe').value ? ktNum(ov.querySelector('#ktTempoBe').value) : '';
                t.lepesek = ov.querySelector('#ktLep').value.split('\n').map(x => x.trim()).filter(Boolean);
                const b = e.target.closest('[data-ktment]'); b.disabled = true;
                try { await ktTervMent(ktAdat.uid, t); ktAdat.terv = t;
                    // a célnap a létrán is a célszint dátuma (ha az még nincs elérve)
                    if(t.cel && !ktAdat.doc['done_' + t.cel] && (ktAdat.doc[t.cel] || '') !== t.celDatum) await ktLetraMent(ktAdat.uid, { [t.cel]: t.celDatum });
                    if(t.tempo) ktTempoMod = 'sajat'; zar(); ktRajz(); }
                catch(err){ b.disabled = false; ov.querySelector('.kt2-hiba').textContent = 'Nem sikerült menteni: ' + (err.message || err); }
            }
        });
    }


    // Első festés: a naptár kerete (hónap, hét, mai nap, dátumsor) azonnal a valódi
    // dátumokkal, az események helyén váz – a bejelentkezés és a Google-adatok
    // megérkezéséig sem üres a kezdőlap.
    (() => { try {
        const grid = document.getElementById("calGrid"); if (!grid || grid.firstChild) return;
        const seg = document.getElementById("calSeg");
        if (seg && window.matchMedia && matchMedia("(max-width:1000px)").matches && viewMode === "week"){
            viewMode = "day";
            seg.querySelectorAll("button[data-view]").forEach(x => x.classList.toggle("active", x.dataset.view === "day"));
        }
        calMobWire(); calMobFej();
        const dl = document.querySelector(".cal-date");
        if (dl) dl.textContent = viewMode === "day" ? fmtDay(startOfDay(viewAnchor)) : fmtRange(startOfWeek(viewAnchor));
        grid.innerHTML = calVazHtml(); grid.closest(".card")?.classList.add("cal-tolt");
    } catch(_){} })();
