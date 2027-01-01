// ============================================================================
//  AUTH MODUL – Google-belépés + email-allowlist (Firebase)
//  Közös modul a login.html és az index.html számára.
// ============================================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
    getAuth, GoogleAuthProvider, signInWithPopup, signInWithCredential, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
    initializeFirestore, doc, getDoc, getDocs, setDoc, deleteDoc, addDoc, collection, query, where, serverTimestamp, increment, writeBatch, runTransaction
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import {
    getStorage, ref as storageRef, uploadBytes, getDownloadURL, deleteObject
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-storage.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-functions.js";
// A ?v= a böngésző-gyorsítótár miatt kell: enélkül egy config-változás
// (pl. a googleClientId ki-/bekapcsolása) nem ér el a már betöltött
// gépekre. Az index.html/login.html auth.js?v= értékével EGYÜTT léptesd.
import { firebaseConfig, isConfigured, googleClientId } from "./firebase-config.js?v=34";

export { isConfigured };

// A naptárhoz szükséges jogosultság: események olvasása ÉS létrehozása.
const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events";
// A PG modulhoz: Google Tasks (feladatlisták olvasása/írása).
const TASKS_SCOPE = "https://www.googleapis.com/auth/tasks";
// A naptár-átfedéshez: a fiók naptárainak listája (csak olvasás). Külön,
// gombnyomásra kérjük (connectCalendarList), és csak utána kerül be a néma
// token-kérésekbe – különben a még meg nem adott jog miatt elbukna.
const CALLIST_SCOPE = "https://www.googleapis.com/auth/calendar.calendarlist.readonly";
function hasCalListGrant() { try { return localStorage.getItem("sf_gcal_lista") === "1"; } catch (e) { return false; } }
// Az Iroda beosztáshoz: a közös Google-táblázat olvasása/írása. Ezt is külön, gombnyomásra kérjük (connectSheets).
const SHEETS_SCOPE = "https://www.googleapis.com/auth/spreadsheets";
function hasSheetsGrant() { try { return localStorage.getItem("sf_gcal_sheets") === "1"; } catch (e) { return false; } }
// A Quick Drive-keresőjéhez: a teljes Drive olvasása (csak olvasás). Külön, gombnyomásra kérjük (connectDrive).
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.readonly";
function hasDriveGrant() { try { return localStorage.getItem("sf_gcal_drive") === "1"; } catch (e) { return false; } }
// a már megadott külön jogok is maradjanak a néma és a kódos kérésekben
const extraScopes = () => (hasCalListGrant() ? [CALLIST_SCOPE] : []).concat(hasSheetsGrant() ? [SHEETS_SCOPE] : []).concat(hasDriveGrant() ? [DRIVE_SCOPE] : []);
// Ebbe a kollekcióba kerülnek a belépni jogosult emailek (doc-id = email).
const ALLOWLIST = "allowed_users";
// Admin (info-időpontok beállítása)
const ADMIN_EMAIL = "szecsimark@gmail.com";
export function isAdmin(user){ return !!user && String(user.email||"").toLowerCase() === ADMIN_EMAIL; }

// Megosztott app-konfiguráció (config/app dokumentum) + a csapat saját beállításai.
// Csapatonként külön (team_config/{csapat}): oldaljogok, szintek, Fontos infók, INFO-résztvevők, közös naptárak.
// Közös marad (config/app): rangok/ráták, INFO-időpontok, app-ikon, naptárstílus.
// Az alap csapat – amíg nincs saját dokumentuma, illetve kulcsonként – a régi config/app értékeit örökli.
export const CSAPAT_KULCSOK = ["pageAccess", "szintek", "importantInfos", "infoParticipants", "sharedCalendars", "zaroltak"];
// csapatonkénti config-dokumentumok (team_config/{csapat}~{id}); a többi config/{id} közös marad
export const CSAPAT_DOKOK = ["linkek", "szem", "sablonok_kozos"];
const myTeamId = () => (myAllowData && myAllowData.team) || ALAP_CSAPAT;
async function appConfigCsapatra(team){
    const [aS, tS] = await Promise.all([getDoc(doc(db, "config", "app")), getDoc(doc(db, "team_config", team)).catch(() => null)]);
    const app = aS.exists() ? (aS.data() || {}) : {}, t = tS && tS.exists() ? (tS.data() || {}) : {};
    const ki = Object.assign({}, app);
    CSAPAT_KULCSOK.forEach(k => { if(k in t) ki[k] = t[k]; else if(team !== ALAP_CSAPAT) delete ki[k]; });
    return ki;
}
export async function getAppConfig(){
    if(!isConfigured || !db) return {};
    try { return await appConfigCsapatra(myTeamId()); }
    catch(e){ console.warn("config olvasás sikertelen:", e); return {}; }
}
// a fő admin egy másik csapat beállításait is olvashatja
export async function getTeamAppConfig(team){
    if(!isConfigured || !db) return {};
    return appConfigCsapatra(team || myTeamId());
}
// Közös (csapatszintű) dokumentumok a config gyűjteményben – pl. a Tudásbázis és a
// prezentáció-sablonok: mindenki olvassa, csak az admin írja (lásd firestore.rules).
// Hiba esetén dob – a hívó dönti el, hogy a helyi másolattal megy-e tovább.
export async function getConfigDoc(id){
    if(!isConfigured || !db) return null;
    if(CSAPAT_DOKOK.includes(id)){
        const team = myTeamId(), t = await getDoc(doc(db, "team_config", team + "~" + id));
        if(t.exists()) return t.data() || null;
        if(team !== ALAP_CSAPAT) return null;   // az alap csapat a régi közös dokumentumot örökli
    }
    const snap = await getDoc(doc(db, "config", id));
    return snap.exists() ? (snap.data() || null) : null;
}
export async function saveConfigDoc(id, data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    if(CSAPAT_DOKOK.includes(id)){ await setDoc(doc(db, "team_config", myTeamId() + "~" + id), data); return; }
    await setDoc(doc(db, "config", id), data);
}
// A régi (csapatonkénti) Stoa-hozzáférési listák uid-jai együtt – a Személyes rész
// hozzáférésének átállásához (csak a fő admin olvashat minden csapatot).
export async function getRegiSzemUidok(){
    if(!isConfigured || !db) return [];
    const ki = new Set();
    const ad = s => { if(s && s.exists()) ((s.data() || {}).uids || []).forEach(u => ki.add(u)); };
    try { ad(await getDoc(doc(db, "config", "szem"))); } catch(_){}
    let csapatok = [ALAP_CSAPAT];
    try { (await getTeams()).forEach(t => { if(!csapatok.includes(t.id)) csapatok.push(t.id); }); } catch(_){}
    await Promise.all(csapatok.map(t => getDoc(doc(db, "team_config", t + "~szem")).then(ad).catch(() => {})));
    return [...ki];
}
export async function saveInfoDates(dates){
    return saveAppConfig({ infoDates: dates });
}
// A csapatkulcsok a csapat dokumentumába (team: a fő admin más csapatét is írhatja), a többi a közösbe.
export async function saveAppConfig(obj, team){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    const cs = {}, koz = {};
    Object.entries(obj || {}).forEach(([k, v]) => { (CSAPAT_KULCSOK.includes(k) ? cs : koz)[k] = v; });
    if(Object.keys(cs).length) await setDoc(doc(db, "team_config", team || myTeamId()), cs, { merge: true });
    if(Object.keys(koz).length) await setDoc(doc(db, "config", "app"), koz, { merge: true });
}

export async function getAllowedUsers(){
    if(!isConfigured || !db) return [];
    try {
        const snap = await getDocs(collection(db, ALLOWLIST));
        return snap.docs.map(d => d.id);
    } catch(e){ console.error("Felhasználók olvasása sikertelen:", e); return []; }
}
export async function addAllowedUser(email){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, ALLOWLIST, email.toLowerCase().trim()), { added: serverTimestamp() });
}
// ---- Csapatok ----
// Minden felhasználó egy csapathoz tartozik (allowed_users/{email}.team, hiánya = 'alap').
// szerep: 'admin' = csapat-admin (a saját csapatába hívhat meg, kinevezhet csapat-admint).
export const ALAP_CSAPAT = "alap";
let myAllowData = null;   // a belépett felhasználó allowlist-bejegyzése (isEmailAllowed tölti)
export function getMyTeamInfo(){ const d = myAllowData || {}; return { team: d.team || ALAP_CSAPAT, szerep: d.szerep || "tag" }; }
// A csapat felhasználói { email, team, szerep }. team nélkül (fő admin) mindenki.
export async function listTeamUsers(team){
    if(!isConfigured || !db) return [];
    const q = team ? query(collection(db, ALLOWLIST), where("team", "==", team)) : collection(db, ALLOWLIST);
    const snap = await getDocs(q);
    return snap.docs.map(d => { const x = d.data() || {}; return { email: d.id, team: x.team || ALAP_CSAPAT, szerep: x.szerep || "tag", vanTeam: !!x.team, zarolva: !!x.zarolva, nev: x.nev || "",
        felettes: x.felettes || "", szint: x.szint || "" }; });
}
// Felvétel / módosítás (merge): { team, szerep }
export async function setAllowedUser(email, adat){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    const id = String(email || "").toLowerCase().trim(); if(!id) throw new Error("Hiányzó e-mail-cím.");
    const ref = doc(db, ALLOWLIST, id);
    const ki = { team: adat.team || ALAP_CSAPAT, szerep: adat.szerep === "admin" ? "admin" : "tag" };
    if(adat.nev !== undefined) ki.nev = String(adat.nev || "").trim();   // a vezető által megadott név (pl. meghíváskor)
    // meghívottnál előre megadott felettes (uid) és szint – az első belépése után a hozzáférés-térképbe kerül
    if(adat.felettes !== undefined) ki.felettes = String(adat.felettes || "");
    if(adat.szint !== undefined) ki.szint = String(adat.szint || "");
    if(adat.uj) ki.added = serverTimestamp();
    await setDoc(ref, ki, { merge: true });
}
// Kilépett munkatárs: a belépése zárolva (az allowlist-bejegyzés megmarad, így az adatai is).
export async function setAllowedZarolas(email, zarolva){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, ALLOWLIST, String(email).toLowerCase().trim()), zarolva ? { zarolva: true, zarolvaAt: serverTimestamp() } : { zarolva: false }, { merge: true });
}
// Egy munkatárs ügyfelei (10 perces) és jelöltjei (2 órás, mt) – az átadáshoz
export async function getClientsOf(uid, team){
    if(!isConfigured || !db) return [];
    const snap = await getDocs(query(collection(db, "clients"), where("team", "==", team || myTeamId()), where("ownerUid", "==", uid)));
    return snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
}
// Átadás: a megadott bejegyzések új kezelőt kapnak (a korábbi kezelő megjegyezve)
export async function atadUgyfelek(ids, cel, tol){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    for(let i = 0; i < ids.length; i += 400){
        const b = writeBatch(db);
        ids.slice(i, i + 400).forEach(id => b.set(doc(db, "clients", id), { ownerUid: cel.uid, ownerName: cel.name || "", ownerEmail: cel.email || "",
            atadva: { tolUid: tol.uid, tolNev: tol.name || "", at: Date.now() } }, { merge: true }));
        await b.commit();
    }
}
export async function getTeams(){
    if(!isConfigured || !db) return [];
    const snap = await getDocs(collection(db, "teams"));
    return snap.docs.map(d => ({ id: d.id, ...(d.data() || {}) }));
}
// Csapat törlése (csak üres csapat): a csapat, a hozzáférés-térképe és az alapbeállításai
export async function deleteTeam(id){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    if(id === ALAP_CSAPAT) throw new Error("Az alap csapat nem törölhető.");
    const b = writeBatch(db);
    b.delete(doc(db, "teams", id)); b.delete(doc(db, "team_access", id)); b.delete(doc(db, "team_config", id));
    await b.commit();
}
export async function saveTeam(id, data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "teams", id), data, { merge: true });
}
export async function removeAllowedUser(email){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await deleteDoc(doc(db, ALLOWLIST, email.toLowerCase().trim()));
}

// Személyes (nem megosztott) struktúra-rajz – structures/{uid} dokumentum.
// Mindenkinek a saját fiókjához tartozik; vezetői "ránézés" esetén a
// megtekintett munkatárs uid-jával dolgozik az index.html.
// FONTOS: olvasási hiba esetén DOBUNK, nem null-t adunk vissza. A null itt azt
// jelenti, hogy tényleg nincs még rajz. Ha a jogosultsági/hálózati hibát is
// null-ra fordítanánk, a hívó üres fával indulna, és az első szerkesztés
// felülírná a felhőben lévő valódi struktúrát (a saveStructure teljes
// dokumentumot ír, nem merge-el).
export async function getStructure(uid){
    if(!isConfigured || !db || !uid) return null;
    const snap = await getDoc(doc(db, "structures", uid));
    return snap.exists() ? (snap.data().tree || null) : null;
}
export async function saveStructure(uid, tree){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    // csak a "tree" mező cserélődik – a havi mentések (honapok) megmaradnak
    await setDoc(doc(db, "structures", uid), { tree }, { mergeFields: ["tree"] });
}
// Havi állapotok: structures/{uid}.honapok["ÉÉÉÉ-HH"] = { tree, datum } – a hónap utolsó ismert állapota.
export async function getStructureHonapok(uid){
    if(!isConfigured || !db || !uid) return {};
    const snap = await getDoc(doc(db, "structures", uid));
    return snap.exists() ? (snap.data().honapok || {}) : {};
}
export async function saveStructureHonap(uid, ym, tree){
    if(!isConfigured || !db || !uid || !/^\d{4}-\d{2}$/.test(ym)) return;
    await setDoc(doc(db, "structures", uid), { honapok: { [ym]: { tree, datum: new Date().toISOString() } } }, { mergeFields: ["honapok." + ym] });
}

// Személyes "Karrier-létra" adatok (dátumok + teljesített szintek) –
// karrier_letra/{uid} dokumentum. Ugyanúgy személyes, mint a Struktúra-rajz,
// és korábban CSAK localStorage-ban élt egy közös (nem munkatárs-specifikus)
// kulcs alatt, ami megosztott gépen/böngészőben munkatársak között összekeveredett.
// Ugyanaz a szabály, mint a getStructure()-nél: hiba esetén dobunk, mert a
// saveKarrierLetra is teljes dokumentumot ír.
export async function getKarrierLetra(uid){
    if(!isConfigured || !db || !uid) return null;
    const snap = await getDoc(doc(db, "karrier_letra", uid));
    return snap.exists() ? (snap.data() || null) : null;
}
export async function saveKarrierLetra(uid, data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "karrier_letra", uid), data);
}
// A létra egyes mezői (done_*, a szintek dátuma, miert.*) a Karrierterv oldalról: csak a megadott kulcsokat írja (merge),
// így egy sikertelen betöltés után sem írja felül a dokumentum többi részét.
export async function saveKarrierLetraMezok(uid, mezok){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "karrier_letra", uid), mezok, { merge: true });
}
// A Karrierterv (célpozíció, dátumok, mérföldkövek, PG2-lépések) ugyanebben a dokumentumban, a „terv” kulcson.
// Csak ezt a kulcsot írja (merge), a létra többi adatához nem nyúl.
export async function saveKarrierTerv(uid, terv){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "karrier_letra", uid), { terv }, { merge: true });
}

// Megosztott "Ki lesz a következő" adatok, negyedévenként – kov_quarters/{year}_Q{q}
// Negyedéves / Incentive: az alap csapat a régi kulcsokon, a többi csapat „{csapat}~{kulcs}” alatt.
const kovKulcs = k => myTeamId() === ALAP_CSAPAT ? k : myTeamId() + "~" + k;
export async function getKovQuarter(key){
    if(!isConfigured || !db) return null;
    try { const snap = await getDoc(doc(db, "kov_quarters", kovKulcs(key))); return snap.exists() ? (snap.data() || null) : null; }
    catch(e){ console.warn("Ki lesz következő olvasás sikertelen:", e); return null; }
}
export async function saveKovQuarter(key, data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "kov_quarters", kovKulcs(key)), data, { merge: true });
}

// Munkatársak napi/heti tevékenység-számlálói (pl. "10 perces füzet", "2 órás füzet")
// – így a vezető is láthatja, ki mennyi időt töltött el ténylegesen a füzettel.
export async function saveActivityTimer(key, data, csere){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    // csere: a dokumentum teljes felülírása (merge nélkül a beágyazott mezők régi kulcsai nem maradnak benne)
    const ref = doc(db, "activity_timers", key), d = Object.assign({}, data, { team: myTeamId() });
    if(csere) await setDoc(ref, d); else await setDoc(ref, d, { merge: true });
}

// Napi aktivitás (Tudásbázis és Control → Control): havonta egy dokumentum
// activity_timers/{uid}_nap_{YYYY-MM} = { napok: { 'YYYY-MM-DD': { p10, p2, ossz } } } (másodperc).
// Növeléssel írjuk, így több eszköz egyszerre is számolhat, nem írják felül egymást.
export async function addActivityNap(uid, name, ho, nap, d){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    const n = {}; for(const k of ["p10", "p2", "ossz", "tp"]) if(d[k] > 0) n[k] = increment(Math.round(d[k]));
    if(!Object.keys(n).length) return;
    await setDoc(doc(db, "activity_timers", `${uid}_nap_${ho}`), { uid, name: name || "", team: myTeamId(), col: "nap", period: ho, napok: { [nap]: n }, updatedAt: Date.now() }, { merge: true });
}
// Prezentáció-vetítések (Control): activity_timers/{uid}_prezi_{YYYY-MM} =
// { nevek: { kulcs: név }, napok: { 'YYYY-MM-DD': { kulcs: { db, sec } } } } – növeléssel.
export async function addPreziNap(uid, name, ho, nap, kulcs, nev, darab, sec){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    const x = {}; if(darab > 0) x.db = increment(Math.round(darab)); if(sec > 0) x.sec = increment(Math.round(sec));
    if(!Object.keys(x).length) return;
    await setDoc(doc(db, "activity_timers", `${uid}_prezi_${ho}`), { uid, name: name || "", team: myTeamId(), col: "prezi", period: ho, nevek: { [kulcs]: nev || "" }, napok: { [nap]: { [kulcs]: x } }, updatedAt: Date.now() }, { merge: true });
}
// Oldalhasználat (Control): activity_timers/{uid}_lap_{YYYY-MM} = { napok: { 'YYYY-MM-DD': { lap: db } } } – növeléssel
export async function addLapNap(uid, name, ho, nap, d){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    const n = {}; for(const [k, v] of Object.entries(d || {})) if(v > 0 && /^[a-z0-9]+$/.test(k)) n[k] = increment(Math.round(v));
    if(!Object.keys(n).length) return;
    await setDoc(doc(db, "activity_timers", `${uid}_lap_${ho}`), { uid, name: name || "", team: myTeamId(), col: "lap", period: ho, napok: { [nap]: n }, updatedAt: Date.now() }, { merge: true });
}
// Tervezet-jóváhagyás (és más) bejegyzések listája típus szerint (activity_timers, col mező)
export async function listActivityByCol(col){
    if(!isConfigured || !db) return [];
    // a fő admin mindet listázhatja, a többiek csak a saját csapatukét (a szabály is ezt követeli)
    const q = isAdmin(auth && auth.currentUser) ? query(collection(db, "activity_timers"), where("col", "==", col)) : query(collection(db, "activity_timers"), where("col", "==", col), where("team", "==", myTeamId()));
    const [snap, emps] = await Promise.all([getDocs(q), getEmployees()]);
    // csak a saját csapat munkatársaié (a dokumentum-azonosító eleje a gazda uid-ja)
    const csap = new Set(emps.map(e => e.uid));
    const ki = snap.docs.filter(d => !emps.length || csap.has(d.id.split("_")[0])).map(d => Object.assign({ _id: d.id }, d.data()));
    // a más csapatban lévő beosztottaké (a csapaton kívüli felettesnek)
    if(kulsoTagok.size && !isAdmin(auth && auth.currentUser)){
        const van = new Set(ki.map(x => x._id));
        const kl = await Promise.all([...kulsoTagok.keys()].map(u => getDocs(query(collection(db, "activity_timers"), where("col", "==", col), where("uid", "==", u)))
            .then(s => s.docs).catch(() => [])));
        kl.flat().forEach(d => { if(!van.has(d.id)) ki.push(Object.assign({ _id: d.id }, d.data())); });
    }
    return ki;
}
export async function getActivityTimer(key){
    if(!isConfigured || !db) return null;
    try { const snap = await getDoc(doc(db, "activity_timers", key)); return snap.exists() ? (snap.data() || null) : null; }
    catch(e){ console.warn("Aktivitás olvasása sikertelen:", e); return null; }
}

// Megosztott csapat-ügyféllista – collection "clients". Minden dokumentum egy
// ügyfél; a munkatárs csak a saját (ownerUid) ügyfeleit látja, a vezető/admin
// mindet – ezt a szűrést az index.html végzi a lekért teljes listán.
// ---- Csapatonkénti adatok (3. lépés) ----
// Az ügyfelek és a munkatársak „team” mezőt kapnak; az app csak a saját csapatáét kéri le.
// Az átköltöztetést (a régi, csapat nélküli dokumentumok → 'alap') a fő admin első belépése végzi;
// amíg ez nincs kész (config/app.csapatMigr3), az alap csapat szűretlenül olvas, hogy semmi ne tűnjön el.
let migr3 = null;
async function migr3Kesz(){
    if(migr3 === null){ try { const s = await getDoc(doc(db, "config", "app")); migr3 = !!(s.exists() && (s.data() || {}).csapatMigr3); } catch(e){ migr3 = false; } }
    return migr3;
}
async function csapatLekerdezes(gyujt){
    const t = myTeamId();
    return (t !== ALAP_CSAPAT || await migr3Kesz()) ? query(collection(db, gyujt), where("team", "==", t)) : collection(db, gyujt);
}
// A fő admin egyszeri átköltöztetése. Visszaadja, hány dokumentum kapott csapatjelölést.
export async function migralCsapat3(){
    if(!isConfigured || !db) return null;
    if(await migr3Kesz()) return { kesz: true };
    const ki = { ugyfel: 0, munkatars: 0 };
    for(const [gyujt, kulcs] of [["clients", "ugyfel"], ["employees", "munkatars"]]){
        const snap = await getDocs(collection(db, gyujt)), hiany = snap.docs.filter(d => !(d.data() || {}).team);
        for(let i = 0; i < hiany.length; i += 400){
            const b = writeBatch(db); hiany.slice(i, i + 400).forEach(d => b.set(d.ref, { team: ALAP_CSAPAT }, { merge: true })); await b.commit();
        }
        ki[kulcs] = hiany.length;
    }
    await setDoc(doc(db, "config", "app"), { csapatMigr3: true }, { merge: true });
    migr3 = true;
    return ki;
}
// Csapat-igazítás (fő admin): a munkatárs-profilok és az ügyfelek csapata a belépési lista szerint.
// – a profil csapata = a gazdája allowlist-csapata; aki már nincs a listán, „törölt” jelölést kap
// – az ügyfél csapata = a kezelője (ownerUid) csapata (pl. ha valakit áthelyeztek egy másik csapatba)
export async function csapatIgazitas(){
    if(!isConfigured || !db) return null;
    const [alS, emS, clS] = await Promise.all([getDocs(collection(db, ALLOWLIST)), getDocs(collection(db, "employees")), getDocs(collection(db, "clients"))]);
    const emailTeam = new Map(alS.docs.map(d => [d.id, (d.data() || {}).team || ALAP_CSAPAT]));
    const uidTeam = new Map(), irasok = [];
    emS.docs.forEach(d => { const x = d.data() || {}, em = String(x.email || "").toLowerCase(); if(!em) return;
        if(!emailTeam.has(em)){ if(!x.torolve) irasok.push([d.ref, { torolve: true }]); return; }
        const t = emailTeam.get(em); uidTeam.set(d.id, t);
        if((x.team || ALAP_CSAPAT) !== t || x.torolve) irasok.push([d.ref, { team: t, torolve: false }]); });
    let ugyfel = 0;
    clS.docs.forEach(d => { const x = d.data() || {}, t = uidTeam.get(x.ownerUid);
        if(t && (x.team || ALAP_CSAPAT) !== t){ irasok.push([d.ref, { team: t }]); ugyfel++; } });
    // a tevékenység-számlálók (Control) csapatjelölése a gazdájuk csapata szerint – a régiek még jelölés nélküliek
    try { const atS = await getDocs(collection(db, "activity_timers"));
        atS.docs.forEach(d => { const x = d.data() || {}, t = uidTeam.get(d.id.split("_")[0]); if(t && x.team !== t) irasok.push([d.ref, { team: t }]); }); }
    catch(e){ console.warn("A számlálók csapatjelölése kimaradt:", e); }
    for(let i = 0; i < irasok.length; i += 400){ const b = writeBatch(db); irasok.slice(i, i + 400).forEach(([r, v]) => b.set(r, v, { merge: true })); await b.commit(); }
    // Hozzáférés-térképek: minden uid csak a saját csapata térképében lehet kulcs. Áthelyezés után a régi
    // csapat térképében bent maradt bejegyzés a felettesnél összekeveri a láncot (nem látja a beosztottját).
    // A bejegyzés átkerül a valódi csapat térképébe (ha ott még nincs), a régiből törlődik.
    let terkep = 0;
    try {
        const taS = await getDocs(collection(db, "team_access")), maps = {};
        taS.docs.forEach(d => { maps[d.id] = Object.assign({}, d.data() || {}); });
        const valt = new Set();
        Object.entries(maps).forEach(([t, m]) => Object.keys(m).forEach(u => {
            const igazi = uidTeam.get(u); if(!igazi || igazi === t || !maps[igazi]) return;
            if(!(u in maps[igazi]) && m[u] && m[u] !== u){ maps[igazi][u] = m[u]; valt.add(igazi); }
            delete m[u]; valt.add(t); terkep++; }));
        for(const t of valt) await setDoc(doc(db, "team_access", t), maps[t]);
    } catch(e){ console.warn("A hozzáférés-térképek igazítása kimaradt:", e); }
    return { iras: irasok.length + terkep, ugyfel, terkep };
}
export async function getClients(){
    if(!isConfigured || !db) return [];
    try {
        const snap = await getDocs(await csapatLekerdezes("clients"));
        window.sfClientsError = "";
        // a Kukába tett ügyfelek (torolve) kimaradnak a listákból – a vezető a Kuka nézetben látja őket
        const mind = snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
        const van = new Set(mind.map(c => c.id));
        (await kulsoUgyfelek()).forEach(c => { if(!van.has(c.id)) mind.push(c); });
        window.sfKukaLista = mind.filter(c => c.torolve);
        return mind.filter(c => !c.torolve);
    } catch(e){
        // A hibát ki is írjuk a felületre: enélkül a sikertelen olvasás pont
        // úgy néz ki, mintha nem lenne egy ügyfél sem.
        window.sfClientsError = String((e && e.message) || e);
        console.warn("Ügyféllista olvasása sikertelen:", e);
        return [];
    }
}
export async function addClient(data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    const ref = await addDoc(collection(db, "clients"), Object.assign({}, data, { team: (data && data.team) || myTeamId() }));
    return ref.id;
}
export async function saveClient(id, data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "clients", id), data, { merge: true });
}
export async function deleteClient(id){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await deleteDoc(doc(db, "clients", id));
}
// ===== Ügyféladat-védelem: verziók és napló =====
// client_verziok: egy ügyfél korábbi állapotai (csak hozzáírható; a vezető/admin olvassa).
// naplo: a fontos műveletek (Kukába tétel, visszaállítás, átadás, státusz, mezők ürítése) – szintén csak hozzáírható.
export async function addClientVerzio(d){
    if(!isConfigured || !db) return null;
    const ref = await addDoc(collection(db, "client_verziok"), Object.assign({ team: myTeamId() }, d));
    return ref.id;
}
export async function getClientVerziok(clientId, team){
    if(!isConfigured || !db) return [];
    const snap = await getDocs(query(collection(db, "client_verziok"), where("team", "==", team || myTeamId()), where("clientId", "==", clientId)));
    return snap.docs.map(d => Object.assign({ id: d.id }, d.data())).sort((a, b) => (b.ido || 0) - (a.ido || 0));
}
export async function addNaplo(d){
    if(!isConfigured || !db) return null;
    const ref = await addDoc(collection(db, "naplo"), Object.assign({ team: myTeamId() }, d));
    return ref.id;
}
// napok: 'ÉÉÉÉ-HH-NN' kulcsok (legfeljebb 30) – egyenlőség-szűrők, így nem kell összetett index
export async function getNaplo(napok, team){
    if(!isConfigured || !db || !napok || !napok.length) return [];
    const snap = await getDocs(query(collection(db, "naplo"), where("team", "==", team || myTeamId()), where("nap", "in", napok.slice(0, 30))));
    return snap.docs.map(d => Object.assign({ id: d.id }, d.data())).sort((a, b) => (b.ido || 0) - (a.ido || 0));
}
// a Kukában lévők (a csapaté) – a vezető nézetéhez frissen
export async function getKuka(team){
    if(!isConfigured || !db) return [];
    const snap = await getDocs(team ? query(collection(db, "clients"), where("team", "==", team)) : await csapatLekerdezes("clients"));
    return snap.docs.map(d => Object.assign({ id: d.id }, d.data())).filter(c => c.torolve);
}

// ===== Sikerek (egész képernyős ünneplés) =====
// sikerek: a vezető viszi fel a munkatársnak (vizsga, szeminárium, karrierszint…); csak a munkatárs (mtUid) és a
// felvivő vezető (vezUid) látja. A munkatárs csak a „latta” mezőt írhatja (firestore.rules).
export async function addSiker(d){
    if(!isConfigured || !db) return null;
    const ref = await addDoc(collection(db, "sikerek"), Object.assign({ team: myTeamId(), latta: null }, d));
    return ref.id;
}
export async function getSikerekNekem(uid){
    if(!isConfigured || !db || !uid) return [];
    const snap = await getDocs(query(collection(db, "sikerek"), where("mtUid", "==", uid)));
    return snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
}
export async function getSikereim(uid){
    if(!isConfigured || !db || !uid) return [];
    const snap = await getDocs(query(collection(db, "sikerek"), where("vezUid", "==", uid)));
    return snap.docs.map(d => Object.assign({ id: d.id }, d.data())).sort((a, b) => String(b.datum || '').localeCompare(String(a.datum || '')));
}
export async function setSikerLatta(id){
    if(!isConfigured || !db || !id) return;
    await setDoc(doc(db, "sikerek", id), { latta: new Date().toISOString() }, { merge: true });
}
// a felvivő vezető módosíthatja (pl. az üzenetet)
export async function updateSiker(id, mezok){
    if(!isConfigured || !db || !id) return;
    await setDoc(doc(db, "sikerek", id), mezok, { merge: true });
}
export async function deleteSiker(id){
    if(!isConfigured || !db || !id) return;
    await deleteDoc(doc(db, "sikerek", id));
}

// Megosztott hozzáférés-térkép: ki kinek a beosztottja, hozzáférés-vezérlés
// szempontjából – az Admin "Hozzáférés" fülén állítható be, teljesen
// függetlenül a Struktúra (org-chart) rajztól, ami mostantól csak egy
// vizuális tervező modul. Alak: config/access dokumentum = { [uid]: "felettes uid" }
// (hiányzó kulcs / üres string = nincs felettese).
// Csapatonként külön térkép: team_access/{csapat}. Az alap csapat, amíg nincs sajátja, a régi config/access-t használja.
export async function getAccessMap(team){
    if(!isConfigured || !db) return {};
    const t = team || myTeamId();
    try {
        const snap = await getDoc(doc(db, "team_access", t));
        if(snap.exists()) return snap.data() || {};
        if(t !== ALAP_CSAPAT) return {};
        const regi = await getDoc(doc(db, "config", "access")); return regi.exists() ? (regi.data() || {}) : {};
    } catch(e){ console.warn("Hozzáférés-térkép olvasása sikertelen:", e); return {}; }
}
// ---- Csapatokon átívelő felettesi lánc ----
// A felettes lehet másik csapatban is (pl. a csapatvezető felettese a „szülő” csapatban). A felettesnek
// ilyenkor is látnia kell a beosztottját és annak teljes csapatát. Ehhez az összes csapat térképét
// összefésüljük (uid → felettes uid; minden uid csak a saját csapata térképében kulcs), és a
// teamOf megmondja, melyik uid melyik csapat térképében szerepel kulcsként.
export async function getOsszesAccess(){
    if(!isConfigured || !db) return { map: {}, teamOf: {}, maps: {} };
    const map = {}, teamOf = {}, maps = {};
    const tesz = (t, m) => { maps[t] = {}; Object.entries(m || {}).forEach(([k, v]) => { if(typeof v !== "string") return; map[k] = v; teamOf[k] = t; maps[t][k] = v; }); };
    let csapatok = [];
    try { csapatok = (await getDocs(collection(db, "teams"))).docs.map(d => d.id); } catch(e){}
    if(!csapatok.includes(ALAP_CSAPAT)) csapatok.push(ALAP_CSAPAT);
    await Promise.all(csapatok.map(async t => {
        try {
            const s = await getDoc(doc(db, "team_access", t));
            if(s.exists()) return tesz(t, s.data());
            if(t === ALAP_CSAPAT){ const r = await getDoc(doc(db, "config", "access")); if(r.exists()) tesz(t, r.data()); }
        } catch(e){ /* nincs jogosultság vagy nincs térkép – kimarad */ }
    }));
    return { map, teamOf, maps };
}
// A más csapatban lévő beosztottak (uid → csapat). A modul.js állítja be a belépéskor; az ügyfél- és
// számlálólisták ezekkel bővülnek, hogy a csapaton kívüli felettes is lássa őket.
let kulsoTagok = new Map();
export function setKulsoTagok(m){ kulsoTagok = m instanceof Map ? m : new Map(); }
// Egyes munkatárs-profilok uid alapján (a más csapatban lévő beosztottak / felettes)
export async function getEmployeesByUids(uids){
    if(!isConfigured || !db || !uids || !uids.length) return [];
    const l = await Promise.all([...new Set(uids)].map(u => getDoc(doc(db, "employees", u)).then(s => {
        if(!s.exists()) return null; const x = Object.assign({ uid: s.id }, s.data());
        if(x.nevKezi){ x.googleName = x.name || ""; x.name = x.nevKezi; } return x.torolve ? null : x; }).catch(() => null)));
    return l.filter(Boolean);
}
async function kulsoUgyfelek(){
    if(!kulsoTagok.size) return [];
    const l = await Promise.all([...kulsoTagok].map(([u, t]) => getDocs(query(collection(db, "clients"), where("team", "==", t), where("ownerUid", "==", u)))
        .then(s => s.docs.map(d => Object.assign({ id: d.id }, d.data()))).catch(e => { console.warn("Más csapatban lévő beosztott ügyfelei:", e); return []; })));
    return l.flat();
}
export async function saveAccessMap(map, team){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "team_access", team || myTeamId()), map);
}
// Egy uid összes láncolt (közvetlen + közvetett) beosztottja a hozzáférés-térkép alapján.
export function getSubordinateUids(uid, accessMap){
    const result = new Set();
    let changed = true;
    while(changed){
        changed = false;
        Object.keys(accessMap || {}).forEach(u => {
            if(result.has(u)) return;
            const mgr = accessMap[u];
            if(mgr && (mgr === uid || result.has(mgr))){ result.add(u); changed = true; }
        });
    }
    return result;
}
// Egy felhasználó akkor "vezető", ha a hozzáférés-térkép szerint van legalább
// egy (közvetlen vagy közvetett) beosztottja. Az admin mindig vezetőnek számít.
export function isLeaderByAccess(user, accessMap){
    if(!user) return false;
    if(isAdmin(user)) return true;
    if(!user.uid) return false;
    return getSubordinateUids(user.uid, accessMap).size > 0;
}

// Munkatárs saját Havi terve, hónaponként – havi_terv/{uid}_{year}_{month}.
// Vezető "ránézés" (view-as) esetén a megtekintett munkatárs uid-jával
// dolgozik az index.html, így ugyanazt az adatot látja/szerkesztheti.
export async function getHaviTerv(key){
    if(!isConfigured || !db) return null;
    try { const snap = await getDoc(doc(db, "havi_terv", key)); return snap.exists() ? (snap.data() || null) : null; }
    catch(e){ console.warn("Havi terv olvasása sikertelen:", e); return null; }
}
export async function saveHaviTerv(key, data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "havi_terv", key), data, { merge: true });
}
// Munkatárs saját Éves terve, évenként – eves_terv/{uid}_{year}
export async function getEvesTerv(key){
    if(!isConfigured || !db) return null;
    try { const snap = await getDoc(doc(db, "eves_terv", key)); return snap.exists() ? (snap.data() || null) : null; }
    catch(e){ console.warn("Éves terv olvasása sikertelen:", e); return null; }
}
export async function saveEvesTerv(key, data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "eves_terv", key), data, { merge: true });
}
// Munkatárs személyes pénzügyi terve – penzugyek/{uid}. Egy dokumentumban
// minden év (havi sorok + évnyitó vagyon) és az évekre szóló 5 éves terv,
// mert együtt is csak néhány száz szám.
export async function getPenzugyek(uid){
    if(!isConfigured || !db) return null;
    try { const snap = await getDoc(doc(db, "penzugyek", uid)); return snap.exists() ? (snap.data() || null) : null; }
    catch(e){ console.warn("Pénzügyek olvasása sikertelen:", e); return null; }
}
// Szigorú változat: hibánál DOB, nem null-t ad. Ahol a betöltött adatot
// utána vissza is mentjük, ott a "nem sikerült olvasni" és a "még nincs
// adat" nem keverhető össze – az előbbi után a mentés felülírná a szervert.
export async function getPenzugyekStrict(uid){
    if(!isConfigured || !db) return null;
    const snap = await getDoc(doc(db, "penzugyek", uid));
    return snap.exists() ? (snap.data() || null) : null;
}
export async function savePenzugyek(uid, data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "penzugyek", uid), data, { merge: true });
}

// Tételes költés- és bevétel-napló – pz_tranz/{uid}_{kulcs}.
//
// Miért KÜLÖN gyűjtemény, és miért HAVONTA külön dokumentum?
//  · A penzugyek/{uid} dokumentumot a felettes is látja (canAccess). A havi
//    ÖSSZEG még üzleti adat, a tételes költés viszont magánügy – ez a
//    gyűjtemény ezért szigorúan a gazdájáé, mint a jegyzetek.
//  · Havi bontásban egy dokumentum pár tucat kB, így a mentés gyors marad.
//    Egyetlen éves dokumentum pár ezer tétellel a Firestore 1 MB-os
//    korlátjához közelítene, és minden apró módosítás az egészet újraírná.
// A kulcs "{uid}_{2026-09}" vagy "{uid}_katalogus" alakú – a szabály az
// első szelet alapján dönt, ahogy a havi_terv-nél is.
export async function getPzTranz(uid, kulcs){
    if(!isConfigured || !db) return null;
    try { const snap = await getDoc(doc(db, "pz_tranz", uid + "_" + kulcs)); return snap.exists() ? (snap.data() || null) : null; }
    catch(e){ console.warn("Költésnapló olvasása sikertelen:", e); return null; }
}
// Mint a getPzTranz, de olvasási hibánál KIVÉTELT dob (nem null-t): így meg lehet
// különböztetni a "nincs ilyen dokumentum" esetet a "nem sikerült lehozni"-tól.
export async function getPzTranzStrict(uid, kulcs){
    if(!isConfigured || !db) return null;
    const snap = await getDoc(doc(db, "pz_tranz", uid + "_" + kulcs));
    return snap.exists() ? (snap.data() || null) : null;
}
export async function savePzTranz(uid, kulcs, data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "pz_tranz", uid + "_" + kulcs), data);
}

// Edzésnapló – edzes/{uid}_{kulcs}. A kulcs "torzs" (az előre definiált
// edzések, vagyis a sablonok) vagy egy év ("2026": a napokra tervezett és
// teljesített edzések). Évente egy dokumentum: egy év pár száz tétel, jóval a
// Firestore 1 MB-os korlátja alatt. SZIGORÚAN a gazdájáé, mint a költésnapló.
// Az olvasás hibánál KIVÉTELT dob (nem null-t), hogy az app ne írja felül egy
// üres dokumentummal a szerveren lévő adatot, amit csak nem sikerült lehozni.
export async function getEdzesStrict(uid, kulcs){
    if(!isConfigured || !db) return null;
    const snap = await getDoc(doc(db, "edzes", uid + "_" + kulcs));
    return snap.exists() ? (snap.data() || null) : null;
}
export async function saveEdzes(uid, kulcs, data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "edzes", uid + "_" + kulcs), data);
}

// A Strava-függvények hívása (functions/index.js: stravaCsatol, stravaSzinkron,
// stravaLevalaszt). A belépést a Firebase maga küldi; a Strava-tokent csak a
// szerver látja. Hibánál a függvény magyar üzenete jön vissza.
export async function stravaHivas(nev, adat){
    if(!isConfigured || !functions) throw new Error("A Firebase nincs beállítva.");
    try {
        const r = await httpsCallable(functions, nev, { timeout: 60000 })(adat || {});
        return r.data;
    } catch(e){
        // A Firebase ugyanazt a szűkszavú "internal"-t adja, ha a függvény nincs
        // kitelepítve, nem érhető el, vagy kitelepítve van, de belül elszállt –
        // a pontos ok ilyenkor a függvénynaplóban (functions:log) látszik.
        if(e && e.code === "functions/not-found")
            throw new Error("A Strava-szerver még nincs kitelepítve (firebase deploy --only functions).");
        if(e && e.code === "functions/internal" && /^internal$/i.test(e.message || ""))
            throw new Error(`A Strava-szerver (${nev}) nem válaszolt rendesen: vagy még nincs kitelepítve, vagy belül hibára futott – a pontos ok a függvénynaplóban látszik.`);
        throw e;
    }
}

// Munkatárs személyes céljai – celok/{uid}. Egy dokumentumban a vízió, a
// célok listája és az életterület-önértékelések; együtt is csak néhány kB.
// Privát: a gazdája, a felettesei és az admin éri el (ugyanaz, mint a
// pénzügyeknél) – a vezető a "ránézés" váltóval nézi meg.
// Privát adatok – privat/{uid}_{kulcs}: a nem szakmai célok ("celok") és a
// célok borítóképei ("kep_…"). Csak a gazdája éri el (firestore.rules).
// A "Strict" olvasás hibánál dob, hogy a hívó meg tudja különböztetni a
// "még nincs adat"-ot a "nem sikerült elolvasni"-tól – különben egy
// átmeneti hiba után üres listát mentenénk a meglévő célok helyére.
export async function getPrivatStrict(uid, kulcs){
    if(!isConfigured || !db) return null;
    const snap = await getDoc(doc(db, "privat", uid + "_" + kulcs));
    return snap.exists() ? (snap.data() || null) : null;
}
export async function savePrivat(uid, kulcs, data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "privat", uid + "_" + kulcs), data);
}
// tranzakciós módosítás: a szerver (Cloud Function) közben hozzáírhat ugyanahhoz a dokumentumhoz – így nem írjuk felül.
// fn(adat) módosítja az objektumot; ha false-t ad vissza, nem írunk.
export async function modPrivat(uid, kulcs, fn){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    const r = doc(db, "privat", uid + "_" + kulcs);
    return runTransaction(db, async tx => { const s = await tx.get(r), d = s.exists() ? (s.data() || {}) : {}; const e = fn(d); if(e === false) return d; tx.set(r, d); return d; });
}
export async function deletePrivat(uid, kulcs){
    if(!isConfigured || !db) return;
    await deleteDoc(doc(db, "privat", uid + "_" + kulcs));
}

export async function getCelok(uid){
    if(!isConfigured || !db || !uid) return null;
    try { const snap = await getDoc(doc(db, "celok", uid)); return snap.exists() ? (snap.data() || null) : null; }
    catch(e){ console.warn("Célok olvasása sikertelen:", e); return null; }
}
export async function saveCelok(uid, data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "celok", uid), data, { merge: true });
}

// ===================== ÖNISMERET (régi hely) =====================
// Az Önismeret átkerült a Tükörbe: privat/{uid}_onismeret. A régi onismeret/{uid}
// dokumentumot (a felettes és az admin is olvashatta) csak az átköltöztetés olvassa,
// majd törli. Hibánál dobunk, hogy egy elnyelt olvasási hiba ne tűnjön üres adatnak.
export async function getOnismeret(uid){
    if(!isConfigured || !db || !uid) return null;
    const snap = await getDoc(doc(db, "onismeret", uid));
    return snap.exists() ? (snap.data() || null) : null;
}
export async function deleteOnismeret(uid){
    if(!isConfigured || !db || !uid) return;
    await deleteDoc(doc(db, "onismeret", uid));
}

// ===================== FELADATOK PLUSZ MEZŐI =====================
// A Google Tasks nem tud prioritást tárolni, a határidőnél pedig levágja az
// órát – ezért a prioritás, az időpont és a hosszabb jegyzet ide kerül, a
// feladat azonosítójához kötve. Szigorúan személyes: a Google Tasks is az,
// ezért a vezető sem látja (nincs canAccess, csak a saját uid).
export async function getTaskMeta(uid){
    if(!isConfigured || !db || !uid) return {};
    try { const snap = await getDoc(doc(db, "task_meta", uid)); return snap.exists() ? (snap.data() || {}) : {}; }
    catch(e){ console.warn("Feladat-mezők olvasása sikertelen:", e); return {}; }
}
export async function saveTaskMeta(uid, data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "task_meta", uid), data, { merge: true });
}

// ===================== JEGYZETEK =====================
// Magánjegyzet: szigorúan a gazdájáé (lásd firestore.rules – ott se felettes,
// se admin nem fér hozzá). A listázás EZÉRT szűr ownerUid-ra: szűretlen
// lekérdezést a szabály egészében elutasítana.
export async function getNotes(uid){
    if(!isConfigured || !db || !uid) return [];
    try {
        const snap = await getDocs(query(collection(db, "notes"), where("ownerUid", "==", uid)));
        window.sfNotesError = "";
        return snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
    } catch(e){
        // A hibát KI IS ÍRJUK a felületre (lásd renderJegyzetek): enélkül a
        // sikertelen olvasás pont úgy néz ki, mintha nem lenne egyetlen
        // jegyzet sem – és az ember a saját szövegét keresi hiába.
        window.sfNotesError = String((e && e.message) || e);
        console.warn("Jegyzetek olvasása sikertelen:", e);
        return [];
    }
}
export async function addNote(data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    const ref = await addDoc(collection(db, "notes"), data);
    return ref.id;
}
export async function saveNote(id, data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "notes", id), data, { merge: true });
}
export async function deleteNote(id){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await deleteDoc(doc(db, "notes", id));
}
// A jegyzet-képek a FIRESTORE-ban, képenként külön dokumentumban.
//
// Miért nem a Storage-ban? Mert az fizetős csomagot (Blaze) igényel, a projekt
// pedig a Spark csomagon van – emiatt nem működött a célfal képfeltöltése sem.
// A Firestore viszont itt is elérhető. Cserébe két korlátot tartani kell:
// egy dokumentum legfeljebb 1 MB, és a base64 ~33%-kal hizlal, ezért a képet
// feltöltés előtt zsugorítjuk (lásd jgImageToDoc).
//
// Külön dokumentumban vannak, nem a jegyzetben: így a lista betöltése nem
// rángatja be az összes képet, csak az, amelyik tényleg látszik.
export async function addNoteImage(data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    const ref = await addDoc(collection(db, "note_images"), data);
    return ref.id;
}
export async function getNoteImage(id){
    if(!isConfigured || !db || !id) return null;
    const snap = await getDoc(doc(db, "note_images", id));
    return snap.exists() ? Object.assign({ id: snap.id }, snap.data()) : null;
}
export async function deleteNoteImageDoc(id){
    if(!isConfigured || !db || !id) return;
    try { await deleteDoc(doc(db, "note_images", id)); }
    catch(e){ console.warn("Jegyzet-kép törlése sikertelen:", e); }
}

// --- Pénzügyek: tranzakciókhoz csatolt számlák / blokkok (kép vagy PDF) ---
// Ugyanúgy, mint a jegyzet-képek: dokumentumonként egy fájl base64-ben
// (legfeljebb ~1 MB), a tétel csak az azonosítóját tárolja.
export async function addPzSzamla(data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    const ref = await addDoc(collection(db, "pz_szamlak"), data);
    return ref.id;
}
export async function getPzSzamla(id){
    if(!isConfigured || !db || !id) return null;
    const snap = await getDoc(doc(db, "pz_szamlak", id));
    return snap.exists() ? Object.assign({ id: snap.id }, snap.data()) : null;
}
export async function deletePzSzamla(id){
    if(!isConfigured || !db || !id) return;
    try { await deleteDoc(doc(db, "pz_szamlak", id)); }
    catch(e){ console.warn("Számla törlése sikertelen:", e); }
}

// A Storage-alapú változat megmarad arra az esetre, ha egyszer mégis Blaze
// csomagra váltanál – a célfal ugyanezt használja.
export async function uploadNoteImage(uid, blob, name){
    if(!isConfigured || !storage) throw new Error("A Firebase nincs beállítva.");
    if(!uid) throw new Error("Hiányzik a felhasználó azonosítója.");
    const ext = (String(name||"kep").match(/\.([a-z0-9]{1,5})$/i) || [,"png"])[1].toLowerCase();
    const path = `jegyzet/${uid}/${Date.now()}_${Math.random().toString(36).slice(2,8)}.${ext}`;
    const r = storageRef(storage, path);
    await uploadBytes(r, blob, { contentType: blob.type || "image/png" });
    return { path, url: await getDownloadURL(r) };
}
export async function deleteNoteImage(path){
    if(!isConfigured || !storage || !path) return;
    try { await deleteObject(storageRef(storage, path)); }
    catch(e){ console.warn("A jegyzet-kép törlése sikertelen:", e); }
}

// ===================== PG MODUL =====================
// Két, szándékosan külön kollekció, mert más a láthatóságuk:
//
//  • pg/{id}       – a PG alkalom maga (napirend + a vezető jegyzete). Ez a
//                    VEZETŐÉ: a munkatárs nem látja, mit írt fel róla.
//  • pg_akcio/{id} – az alkalom kimenete, az akcióterv. Ez KÖZÖS: a vezető
//                    írja, a munkatárs olvassa és pipálja, és innen teszi ki
//                    a saját Google Tasks-ába (a Tasks fiókonként privát,
//                    ezért a vezető nem hozhat létre benne feladatot).
//
// A kettéválasztás miatt a "csak az akciótervet kapja meg" szabály egyetlen
// Firestore-szabállyal kikényszeríthető a pg kollekcióra, anélkül hogy az
// akciótervek is elzáródnának.
// FONTOS: szűrt lekérdezés, nem a teljes kollekció. A Firestore-szabály nem
// szűr, csak enged vagy tilt: egy szűretlen listázást egy "csak a sajátodat
// láthatod" szabály egészében elutasítana. A leaderUid szűrő pontosan azt
// hozza, amit a PG oldal használ – a saját Személyes PG-idet és a saját
// Csendes PG-idet (ott a leaderUid is te vagy).
export async function getPGs(uid){
    if(!isConfigured || !db || !uid) return [];
    try {
        const snap = await getDocs(query(collection(db, "pg"), where("leaderUid", "==", uid)));
        return snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
    } catch(e){ console.warn("PG alkalmak olvasása sikertelen:", e); return []; }
}
export async function addPG(data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    const ref = await addDoc(collection(db, "pg"), data);
    return ref.id;
}
export async function savePG(id, data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "pg", id), data, { merge: true });
}
export async function deletePG(id){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await deleteDoc(doc(db, "pg", id));
}
// Két szűrt lekérdezés uniója: a rám bízott akciótervek (mtUid) és az általam
// kiadottak (leaderUid). Ugyanaz az ok, mint a getPGs()-nél – mindkét ágnak
// megvan a maga szabály-ága, így egyik lekérdezés sem kér többet, mint amennyit
// látni szabad.
export async function getAkciok(uid){
    if(!isConfigured || !db || !uid) return [];
    try {
        const [mine, given] = await Promise.all([
            getDocs(query(collection(db, "pg_akcio"), where("mtUid", "==", uid))),
            getDocs(query(collection(db, "pg_akcio"), where("leaderUid", "==", uid))),
        ]);
        const byId = new Map();
        [...mine.docs, ...given.docs].forEach(d => byId.set(d.id, Object.assign({ id: d.id }, d.data())));
        return [...byId.values()];
    } catch(e){ console.warn("Akciótervek olvasása sikertelen:", e); return []; }
}
export async function addAkcio(data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    const ref = await addDoc(collection(db, "pg_akcio"), data);
    return ref.id;
}
export async function saveAkcio(id, data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "pg_akcio", id), data, { merge: true });
}
export async function deleteAkcio(id){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await deleteDoc(doc(db, "pg_akcio", id));
}

// BEDOLGOZÁS – bedolgozas/{mtUid}: egy új munkatárs bedolgozása (Starter PG →
// PG 1–4 → Lezárás): az aktuális lépés, a kipipált napirendi pontok, az
// alkalmak dátuma, a kiadott házi feladatok (pg_akcio id-k) és a jegyzetek.
// A vezető-lánc és az admin írja, a munkatárs csak olvassa (firestore.rules).
// A program sablonja a config/bedolgozas dokumentum (csak az admin írja).
export async function getBedolgozas(mtUid){
    if(!isConfigured || !db || !mtUid) return null;
    const s = await getDoc(doc(db, "bedolgozas", mtUid));
    return s.exists() ? { id: s.id, ...s.data() } : null;
}
export async function saveBedolgozas(mtUid, data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "bedolgozas", mtUid), data);
}
export async function deleteBedolgozas(mtUid){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await deleteDoc(doc(db, "bedolgozas", mtUid));
}
// A vezetői jegyzetek külön: bedolgozas_v/{mtUid} – a vezető-lánc és az admin
// éri el, maga a munkatárs NEM (mint a PG-jegyzetet).
export async function getBedVezetoi(mtUid){
    if(!isConfigured || !db || !mtUid) return null;
    const s = await getDoc(doc(db, "bedolgozas_v", mtUid));
    return s.exists() ? s.data() : null;
}
export async function saveBedVezetoi(mtUid, data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "bedolgozas_v", mtUid), data);
}
export async function getBedSablon(){
    if(!isConfigured || !db) return null;
    const s = await getDoc(doc(db, "config", "bedolgozas"));
    return s.exists() ? s.data() : null;
}
export async function saveBedSablon(data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "config", "bedolgozas"), data);
}

// Belépett munkatársak (employees/{uid}) – a loginWithGoogle() hozza létre/
// frissíti minden belépéskor. Az Admin "Csapat szerepkörök" fülének ez a
// forrása (valódi, bejelentkezett fiókok, névvel).
// A saját csapat munkatársai (a fő admin a getAllEmployees-zel mindenkit lát – Beállítások → Hozzáférés).
export async function getEmployees(osszes){
    if(!isConfigured || !db) return [];
    try {
        const snap = await getDocs(osszes ? collection(db, "employees") : await csapatLekerdezes("employees"));
        // A Google-ből jövő nevet (name) minden belépés felülírja; az admin által
        // beállított név (nevKezi – pl. becenév vagy javított név) ezért külön mezőben
        // van, és ha van, az app mindenhol azt használja.
        // a listáról eltávolított (törölt) munkatárs profilja megmarad, de a listákban nem jelenik meg
        let l = snap.docs.map(d => { const x = Object.assign({ uid: d.id }, d.data());
            if(x.nevKezi){ x.googleName = x.name || ""; x.name = x.nevKezi; } return x; }).filter(x => !x.torolve);
        // a fő admin a belépési listával is egyeztet: a saját csapata = aki ott ehhez a csapathoz tartozik
        // (a profilban tárolt csapat lehet még régi – pl. áthelyezés után, amíg az igazítás le nem fut)
        if(!osszes && auth.currentUser && isAdmin(auth.currentUser)){
            try { const al = await getDocs(collection(db, ALLOWLIST)), t = myTeamId();
                const bent = new Set(al.docs.filter(d => ((d.data() || {}).team || ALAP_CSAPAT) === t).map(d => d.id));
                l = l.filter(x => bent.has(String(x.email || "").toLowerCase())); } catch(e){}
        }
        return l;
    } catch(e){ console.warn("Munkatársak olvasása sikertelen:", e); return []; }
}
export const getAllEmployees = () => getEmployees(true);
// Eltávolításkor a profil „törölt” jelölést kap (az adatai megmaradnak, de a listákból kikerül)
export async function setEmployeeTorolve(uid, torolve){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "employees", uid), { torolve: !!torolve }, { merge: true });
}
// Admin: a munkatárs megjelenített neve (üres = vissza a Google-névre).
export async function saveEmployeeName(uid, nev){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    await setDoc(doc(db, "employees", uid), { nevKezi: String(nev || "").trim() }, { merge: true });
}

let app, auth, db, storage, functions;
if (isConfigured) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    // Néhány hálózat/hirdetésblokkoló megszakítja a Firestore alapértelmezett
    // streamelt (WebChannel) kapcsolatát ("RPC Write stream ... transport
    // errored"), ami miatt egy-egy felhasználónál csendben elhasalnak az
    // írások. Az automatikus long-polling DETEKTÁLÁS (experimentalAutoDetectLongPolling)
    // egy heurisztika, ami nem minden hálózat/blokkoló kombinációnál ismeri fel
    // helyesen, hogy long-pollingra váltson – ezért itt a biztosabb, mindig
    // long-pollingot használó módot kényszerítjük ki (kicsit nagyobb
    // késleltetés árán, de nem hasal el csendben az írás/olvasás).
    db = initializeFirestore(app, { experimentalForceLongPolling: true });
    storage = getStorage(app);
    // A Strava-összekötés függvényei (functions/index.js) – abban a régióban,
    // ahová ki vannak telepítve.
    functions = getFunctions(app, "europe-west1");
}
export { auth, db, storage };

// ============ CÉLFAL KÉPEK – RÉGI, STORAGE-OS ÚT (nem használt) ============
// A képek a celfal/{uid}/{fájlnév} útvonalra mentek, a celok dokumentum pedig
// csak a letöltési URL-t és az útvonalat tárolta. EZ NEM MŰKÖDÖTT: a Firebase
// Storage Blaze (fizetős) csomagot igényel, a projekt pedig Spark csomagon van.
// A helyette használt Firestore-os út lentebb van (addCelImage).
//
// A függvény azért marad itt, mert a RÉGI, még Storage-ba került képek törlése
// ezen keresztül megy (a célfal bejegyzésen path mező van url-lel), és mert
// egy esetleges Blaze-váltás után egy lépésben visszakapcsolható.
export async function uploadCelKep(uid, file){
    if(!isConfigured || !storage) throw new Error("A Firebase nincs beállítva.");
    if(!uid) throw new Error("Hiányzik a felhasználó azonosítója.");
    const ext = (String(file.name||"kep").match(/\.([a-z0-9]{1,5})$/i) || [,"jpg"])[1].toLowerCase();
    const path = `celfal/${uid}/${Date.now()}_${Math.random().toString(36).slice(2,8)}.${ext}`;
    const r = storageRef(storage, path);
    await uploadBytes(r, file, { contentType: file.type || "image/jpeg" });
    return { path, url: await getDownloadURL(r) };
}
export async function deleteCelKep(path){
    if(!isConfigured || !storage || !path) return;
    try { await deleteObject(storageRef(storage, path)); }
    catch(e){ console.warn("A célfal-kép törlése sikertelen:", e); }
}

// ===================== CÉLFAL KÉPEK (Firestore) =====================
// A ténylegesen használt változat. A fenti Storage-os út elvben szebb lenne
// (nincs méretkorlát, nem terheli a Firestore-t), de a Storage BLAZE (fizetős)
// csomagot igényel – emiatt a célfal feltöltés évekig néma hibával hasalt el.
// A Firestore a Spark csomagon is megy, cserébe egy dokumentum legfeljebb
// 1 MB, ezért a képet a kliens zsugorítja (lásd sfKepToB64 az index.html-ben).
//
// Külön kollekció, nem a celok dokumentumban: a célok minden betöltéskor
// lejönnek, a képeket viszont csak akkor akarjuk lehozni, amikor látszanak.
//
// LÁTHATÓSÁG: a jegyzet-képekkel ellentétben itt a felettes és az admin is
// olvashat, mert a célfal a vezetői "ránézés" része – ugyanaz a canAccess(),
// ami a celok dokumentumot is védi.
export async function addCelImage(data){
    if(!isConfigured || !db) throw new Error("A Firebase nincs beállítva.");
    const ref = await addDoc(collection(db, "cel_images"), data);
    return ref.id;
}
export async function getCelImage(id){
    if(!isConfigured || !db || !id) return null;
    const snap = await getDoc(doc(db, "cel_images", id));
    return snap.exists() ? Object.assign({ id: snap.id }, snap.data()) : null;
}
export async function deleteCelImageDoc(id){
    if(!isConfigured || !db || !id) return;
    try { await deleteDoc(doc(db, "cel_images", id)); }
    catch(e){ console.warn("Célfal-kép törlése sikertelen:", e); }
}

// --- Segéd: benne van-e az email az allowlistben? ---
// FONTOS: egy átmeneti hálózati/kapcsolati hiba (pl. a Firestore streamelt
// kapcsolata megszakad – a konzolban "RPC Write/Listen stream ... transport
// errored" – lásd experimentalForceLongPolling fentebb, ez a hiba enélkül is
// jelentkezhet) NEM ugyanaz, mint amikor a dokumentum ténylegesen nem
// létezik. Korábban mindkettő "nincs hozzáférés" eredményt adott, ami egy
// pillanatnyi hálózati akadozásnál is kiléptette (és jogosulatlannak
// mutatta) az egyébként engedélyezett felhasználót. Most egy rövid
// újrapróbálkozás után is hiba esetén a hívó külön ("hálózati hiba") jelzést
// kap, nem hamis "nincs a listán" választ.
async function isEmailAllowed(email, attempt) {
    if (!email) return false;
    try {
        const snap = await getDoc(doc(db, ALLOWLIST, email.toLowerCase()));
        myAllowData = snap.exists() ? (snap.data() || {}) : null;
        // a zárolt (kilépett) munkatárs nem léphet be – az adatai megmaradnak
        return snap.exists() && !(myAllowData && myAllowData.zarolva);
    } catch (e) {
        if (!attempt){
            await new Promise(r => setTimeout(r, 900));
            return isEmailAllowed(email, 1);
        }
        console.error("Allowlist ellenőrzés sikertelen (hálózati hiba):", e);
        const err = new Error("Nem sikerült ellenőrizni a hozzáférést a hálózati kapcsolat miatt. Próbáld újra.");
        err.isNetworkError = true;
        throw err;
    }
}

// --- Belépés Google-fiókkal (login oldalról hívva) ---
// Sikeres és engedélyezett belépés esetén a dashboardra irányít.
export async function loginWithGoogle() {
    if (!isConfigured) throw new Error("A Firebase még nincs beállítva (firebase-config.js).");

    // A bejelentkezés CSAK a naptár-jogot kéri – így akkor is működik,
    // ha a Google-projektben a Tasks API/scope még nincs engedélyezve.
    // A Tasks jogot a PG modul kéri külön (reconnectCalendar → incremental).
    // A belépés CSAK a Google-fiókot kéri (név, e-mail) – a Naptár-jogot nem. Így nincs „A Google nem ellenőrizte
    // ezt az alkalmazást” figyelmeztetés és jogosultság-kérő lépés, és az is be tud lépni, akinek a naptárhoz nincs
    // (vagy nem ad) hozzáférést. A Naptárat a Sikerfüzetben külön lehet összekötni („Naptár összekötése”);
    // akinek már összekötött naptára van, annak a néma (automatikus) csatlakozás belépés után magától megszerzi.
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    const result = await signInWithPopup(auth, provider);
    const email = result.user.email;

    // Allowlist ellenőrzés – ha nincs benne, azonnal kiléptetjük.
    const allowed = await isEmailAllowed(email);
    if (!allowed) {
        await signOut(auth);
        throw new Error("Ehhez az e-mail címhez (" + email + ") nincs hozzáférés. Kérd az adminisztrátortól a felvételt.");
    }

    // (A belépés tokenje naptár-jog nélküli – nem tesszük el naptár-tokenként.)

    // A munkatárs profil létrehozása/frissítése – lásd ensureEmployeeProfile
    // lentebb: itt ÉS minden további oldalbetöltésnél (requireAuth) is fut,
    // hogy egy elakadt írás ne maradjon véglegesen elmentetlen.
    await ensureEmployeeProfile(result.user);

    return result.user;
}

// Tartalék belépés: a Google saját „Sign in with Google” gombja (Google Identity Services) egy ID-tokent ad, ezzel lépünk be
// a Firebase-be. Nem kell hozzá harmadik féltől származó tárolás – ott is működik, ahol a felugró ablakos belépés
// „popup-closed-by-user” hibával elakad (Safari követésvédelem, privát mód, letiltott sütik, Brave…).
// A naptár-jogot ez a belépés nem kéri: a Sikerfüzet a Naptár összekötésénél külön kéri.
export const googleLoginClientId = googleClientId || "";
export async function loginWithIdToken(idToken) {
    if (!isConfigured) throw new Error("A Firebase még nincs beállítva (firebase-config.js).");
    const result = await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
    const email = result.user.email;
    const allowed = await isEmailAllowed(email);
    if (!allowed) {
        await signOut(auth);
        throw new Error("Ehhez az e-mail címhez (" + email + ") nincs hozzáférés. Kérd az adminisztrátortól a felvételt.");
    }
    await ensureEmployeeProfile(result.user);
    return result.user;
}

// Munkatárs profil (employees/{uid}) létrehozása/frissítése. Ugyanaz a
// hálózati hiba (lásd isEmailAllowed fenti megjegyzése) korábban itt is
// előfordulhatott: a mentés csendben elmaradt, és mivel ez a hívás régen
// KIZÁRÓLAG a Google-popupos bejelentkezéskor futott le, egy meglévő
// munkamenettel visszatérő felhasználónál (requireAuth → onAuthStateChanged,
// nincs újabb popup) soha többé nem próbálkozott újra – az illető ettől
// függetlenül simán be tudott lépni és használni az appot, csak a profilja
// (és így pl. az Admin "Hozzáférés" listája) nem jött létre. Most egy rövid
// újrapróbálkozás után is hiba esetén csak figyelmeztet, nem dob hibát –
// ez az írás sosem akadályozhatja a bejelentkezést/appot.
async function ensureEmployeeProfile(user, attempt) {
    if (!user || !user.uid) return;
    try {
        await setDoc(doc(db, "employees", user.uid), {
            email: user.email || "",
            name: user.displayName || "",
            photoURL: user.photoURL || "",
            team: (myAllowData && myAllowData.team) || ALAP_CSAPAT,
            torolve: false,   // újra meghívott munkatárs: visszakerül a listákba
            // a vezető által megadott név (meghíváskor / Felhasználók táblázatban) – ez jelenik meg mindenhol
            ...(myAllowData && myAllowData.nev ? { nevKezi: myAllowData.nev } : {}),
            lastLogin: serverTimestamp()
        }, { merge: true });
    } catch (e) {
        if (!attempt){
            await new Promise(r => setTimeout(r, 900));
            return ensureEmployeeProfile(user, 1);
        }
        console.warn("Munkatárs-profil mentés sikertelen (hálózati hiba), később újra próbálkozik:", e);
    }
}

// --- A session-re eltárolt Google naptár access token ---
// Tartósan (localStorage) a lejárati idővel együtt, hogy az app bezárása és
// újranyitása után ne kelljen újra csatlakozni, amíg a token érvényes (~1 óra).
const TOK_KULCS = "sf_gcal_tok";
function tokMent(t, mp) {
    if (!t) return;
    const lejar = Date.now() + Math.max(300, (Number(mp) || 3600) - 120) * 1000;
    try { localStorage.setItem(TOK_KULCS, JSON.stringify({ t, lejar })); } catch (e) {}
    try { sessionStorage.setItem("sf_gcal_token", t); } catch (e) {}
}
function tokTorol() {
    try { localStorage.removeItem(TOK_KULCS); } catch (e) {}
    try { sessionStorage.removeItem("sf_gcal_token"); } catch (e) {}
}
export function getCalendarToken() {
    try { const x = JSON.parse(localStorage.getItem(TOK_KULCS) || "null"); if (x && x.t && x.lejar > Date.now()) return x.t; } catch (e) {}
    try { return sessionStorage.getItem("sf_gcal_token"); } catch (e) { return null; }
}

// --- NÉMA (automatikus) csatlakozás a Google-hoz ---------------------------
// A Firebase popupos bejelentkezése felhasználói kattintást igényel, ezért
// azzal nem lehet automatikusan tokent szerezni; a hozzáférés ráadásul kb. egy
// óra után lejár. A Google Identity Services token-kliense viszont prompt:""
// mellett ablak nélkül ad új tokent, HA a fiók a jogot már egyszer megadta.
// Ha nincs beállítva googleClientId (vagy bármi hibára fut), null jön vissza –
// ilyenkor marad a régi, gombos csatlakozás.
let gisReady = null;
function loadGis() {
    if (gisReady) return gisReady;
    gisReady = new Promise((resolve, reject) => {
        if (window.google && window.google.accounts && window.google.accounts.oauth2) return resolve();
        const sc = document.createElement("script");
        sc.src = "https://accounts.google.com/gsi/client";
        sc.async = true; sc.defer = true;
        sc.onload = () => resolve();
        sc.onerror = () => reject(new Error("A Google Identity Services nem tölthető be."));
        document.head.appendChild(sc);
    });
    return gisReady;
}
export function hasAutoConnect() { return !!googleClientId || !!functions; }

// --- TARTÓS kapcsolat a szerveren át (functions/index.js: gcalCsatol, gcalToken) ---
// Egyszer kell összekötni (kód → a szerver refresh tokenre cseréli és eltárolja),
// utána minden betöltéskor ablak nélkül jön a friss access token – telefonon is.
// Amíg a függvények nincsenek kitelepítve, a régi (felugró ablakos) út marad.
const GCAL_SCOPE_KULCS = "sf_gcal_scope";
let srvNincs = false;   // a függvények nincsenek kitelepítve (ebben a munkamenetben)
let srvUres = false;    // a szerveren nincs tárolt kapcsolat ehhez a fiókhoz
let srvFut = null;
let srvAtiranyit = false; // a szerver már fogadja az átirányításos összekötést
const nincsKitelepitve = e => e && (e.code === "functions/not-found" || (e.code === "functions/internal" && /^internal$/i.test(e.message || "")));
async function gcalHiv(nev, adat) { return (await httpsCallable(functions, nev, { timeout: 30000 })(adat || {})).data; }
function scopeMent(sc) {
    if (!sc) return;
    try {
        localStorage.setItem(GCAL_SCOPE_KULCS, sc);
        if (sc.includes(CALLIST_SCOPE)) localStorage.setItem("sf_gcal_lista", "1");
        if (sc.includes(SHEETS_SCOPE)) localStorage.setItem("sf_gcal_sheets", "1");
        if (sc.includes(DRIVE_SCOPE)) localStorage.setItem("sf_gcal_drive", "1");
    } catch (e) {}
}
const vanScope = sc => { try { return (localStorage.getItem(GCAL_SCOPE_KULCS) || "").includes(sc); } catch (e) { return false; } };
export async function serverCalendarToken() {
    if (!isConfigured || !functions || srvNincs || srvUres) return null;
    if (srvFut) return srvFut;
    srvFut = (async () => {
        try {
            const r = await gcalHiv("gcalToken");
            if (r && r.atiranyit) srvAtiranyit = true;
            if (r && r.access_token) { tokMent(r.access_token, r.expires_in); scopeMent(r.scope); return r.access_token; }
            if (r && r.nincs) srvUres = true;
            return null;
        } catch (e) {
            if (nincsKitelepitve(e)) srvNincs = true;
            console.warn("A naptár-token lekérése a szerverről nem sikerült:", e);
            return null;
        } finally { setTimeout(() => { srvFut = null; }, 0); }
    })();
    return srvFut;
}
// Egyszeri összekötés: a Google Identity Services kódot ad (felugró ablak –
// gombnyomásra hívjuk), a szerver ebből tartós kapcsolatot csinál. Egyben kéri a
// naptár, a Google Tasks és a naptárlista jogát, hogy később ne kelljen újra.
// null: a szerveres út nem elérhető (a hívó a régi módszerre vált).
async function kodosOsszekotes(extra) {
    if (!googleClientId || !functions || srvNincs) return null;
    await loadGis();
    const user = auth && auth.currentUser;
    const code = await new Promise((resolve, reject) => {
        const client = window.google.accounts.oauth2.initCodeClient({
            client_id: googleClientId,
            scope: [...new Set([CALENDAR_SCOPE, TASKS_SCOPE, CALLIST_SCOPE, ...extraScopes(), ...(extra || [])])].join(" "),
            ux_mode: "popup",
            include_granted_scopes: true,
            login_hint: (user && user.email) || "",
            callback: r => r && r.code ? resolve(r.code) : reject(new Error((r && (r.error_description || r.error)) || "Az összekötés megszakadt.")),
            error_callback: e => { const err = new Error(e && e.type === "popup_closed" ? "A Google összekötő ablaka bezárult, mielőtt a hozzáférést megadtad volna." : e && e.type === "popup_failed_to_open" ? "A böngésző nem engedte megnyitni a Google összekötő ablakát (felugró ablak tiltva)." : ((e && (e.message || e.type)) || "Az összekötés megszakadt.")); err.ablak = !!(e && /popup/.test(e.type || "")); reject(err); }
        });
        client.requestCode();
    });
    try {
        const r = await gcalHiv("gcalCsatol", { code });
        srvUres = false;
        tokMent(r.access_token, r.expires_in); scopeMent(r.scope);
        return r.access_token;
    } catch (e) {
        if (nincsKitelepitve(e)) { srvNincs = true; return null; }
        if (/tartós hozzáférést/.test(e.message || ""))
            throw new Error(e.message + " Ha újra előjön: a Google-fiókodban (myaccount.google.com → Biztonság → Harmadik féltől származó alkalmazások) vedd el a Sikerfüzet hozzáférését, és kösd össze újra.");
        throw e;
    }
}
// Átirányításos összekötés: felugró ablak nélkül – a Google a jóváhagyás után visszaküld az app címére
// (?code=…&state=…), és a szerver ebből tartós kapcsolatot csinál. Ehhez az app címét a Google Cloudban
// az OAuth-kliens „Authorized redirect URIs” listájára fel kell venni.
const GCAL_ALLAPOT = "gcalAllapot";
export function gcalVisszateroCim() { return location.origin + location.pathname.replace(/index\.html$/, ""); }
function gcalAtiranyit() {
    const st = Math.random().toString(36).slice(2) + Date.now().toString(36);
    try { sessionStorage.setItem(GCAL_ALLAPOT, st); localStorage.setItem(GCAL_ALLAPOT, st); } catch (e) {}
    const user = auth && auth.currentUser;
    const q = new URLSearchParams({ client_id: googleClientId, redirect_uri: gcalVisszateroCim(), response_type: "code",
        scope: [...new Set([CALENDAR_SCOPE, TASKS_SCOPE, CALLIST_SCOPE, ...extraScopes()])].join(" "), access_type: "offline", prompt: "consent",
        include_granted_scopes: "true", state: st, login_hint: (user && user.email) || "" });
    location.assign("https://accounts.google.com/o/oauth2/v2/auth?" + q.toString());
}
// Betöltéskor (belépés után): ha a Google visszaküldött, a kódot a szerver tartós kapcsolatra cseréli.
// null: nincs teendő · { ok: true } · { hiba: "…" }
export async function gcalVisszateresFeldolgoz() {
    const q = new URLSearchParams(location.search);
    const code = q.get("code"), st = q.get("state"), err = q.get("error");
    if (!code && !err) return null;
    let var1 = null; try { var1 = sessionStorage.getItem(GCAL_ALLAPOT) || localStorage.getItem(GCAL_ALLAPOT); } catch (e) {}
    if (!var1 && !err) return null;   // nem a mi összekötésünk
    try { ["code", "state", "scope", "error", "authuser", "prompt", "hd", "iss"].forEach(k => q.delete(k));
        history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q.toString() : "") + location.hash); } catch (e) {}
    try { sessionStorage.removeItem(GCAL_ALLAPOT); localStorage.removeItem(GCAL_ALLAPOT); } catch (e) {}
    if (err) return { hiba: err === "access_denied" ? "A hozzáférést nem adtad meg." : "A Google hibát jelzett: " + err };
    if (var1 !== st) return { hiba: "Az összekötés megszakadt – próbáld újra." };
    try {
        const r = await gcalHiv("gcalCsatol", { code, redirect_uri: gcalVisszateroCim() });
        srvUres = false; srvNincs = false;
        tokMent(r.access_token, r.expires_in); scopeMent(r.scope);
        return { ok: true };
    } catch (e) { return { hiba: (e && e.message) || String(e) }; }
}

// Leválasztás: a szerveren (és a Google-nél) is visszavonja a tartós kapcsolatot.
export async function disconnectCalendar() {
    if (isConfigured && functions && !srvNincs) await gcalHiv("gcalLevalaszt");
    srvUres = true; tokTorol();
    try { localStorage.removeItem(GCAL_SCOPE_KULCS); localStorage.removeItem("sf_gcal_lista"); localStorage.removeItem("sf_gcal_sheets"); localStorage.removeItem("sf_gcal_drive"); } catch (e) {}
}
// Admin: a hozzáférés elvételekor a munkatárs tárolt naptár-kapcsolata is törlődik.
export async function gcalTorolEmail(email) {
    if (!isConfigured || !functions || srvNincs) return;
    try { await gcalHiv("gcalTorolEmail", { email }); }
    catch (e) { if (nincsKitelepitve(e)) srvNincs = true; else console.warn("A naptár-kapcsolat törlése nem sikerült:", e); }
}
// A GIS-t előre betöltjük, hogy az összekötő gombnál a felugró ablak még a kattintáshoz tartozzon.
if (googleClientId && typeof window !== "undefined") setTimeout(() => { loadGis().catch(() => {}); }, 1500);

export async function silentCalendarToken() {
    const srv = await serverCalendarToken();
    if (srv) return srv;
    if (functions && !srvNincs) return null;   // a szerveres út él, csak még nincs összekötve
    if (!googleClientId) return null;
    try { await loadGis(); } catch (e) { return null; }
    const user = auth && auth.currentUser;
    return new Promise(resolve => {
        let done = false;
        const finish = tok => { if (done) return; done = true; resolve(tok || null); };
        // Ha a Google se nem válaszol, se nem hibázik, ne akadjon meg az app.
        setTimeout(() => finish(null), 8000);
        try {
            const client = window.google.accounts.oauth2.initTokenClient({
                client_id: googleClientId,
                scope: [CALENDAR_SCOPE, TASKS_SCOPE, ...extraScopes()].join(" "),
                prompt: "",                       // néma: csak már megadott jognál
                login_hint: (user && user.email) || "",
                callback: resp => {
                    if (resp && resp.access_token) {
                        tokMent(resp.access_token, resp.expires_in);
                        finish(resp.access_token);
                    } else finish(null);
                },
                error_callback: () => finish(null)
            });
            client.requestAccessToken();
        } catch (e) { finish(null); }
    });
}

// --- Naptár újra-összekötése (friss access token kérése popup-pal) ---
export async function reconnectCalendar(atiranyit) {
    if (!isConfigured || !auth) throw new Error("A Firebase nincs beállítva.");
    const srv = await serverCalendarToken(); if (srv) return srv;
    // gombnyomásra, ha a szerver már tudja: átirányításos összekötés (nincs felugró ablak, amit a böngésző elnyelhet)
    if (atiranyit && srvAtiranyit && googleClientId && functions && !srvNincs) { gcalAtiranyit(); return new Promise(() => {}); }
    const kod = await kodosOsszekotes(); if (kod) return kod;
    const provider = new GoogleAuthProvider();
    provider.addScope(CALENDAR_SCOPE);
    if (hasCalListGrant()) provider.addScope(CALLIST_SCOPE);
    provider.setCustomParameters({ include_granted_scopes: "true" });
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const token = credential && credential.accessToken;
    if (token) { tokMent(token); }
    return token;
}

// --- Tartalék összekötés: a Firebase saját Google-ablakával (ha a kódos ablak nem működik) ---
// Rövid életű (kb. 1 órás) hozzáférést ad; a tartós kapcsolathoz később újra az elsődleges út kell.
export async function reconnectCalendarTartalek() {
    if (!isConfigured || !auth) throw new Error("A Firebase nincs beállítva.");
    const provider = new GoogleAuthProvider();
    provider.addScope(CALENDAR_SCOPE); provider.addScope(TASKS_SCOPE);
    if (hasCalListGrant()) provider.addScope(CALLIST_SCOPE);
    provider.setCustomParameters({ include_granted_scopes: "true", prompt: "consent" });
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const token = credential && credential.accessToken;
    if (token) { tokMent(token); scopeMent([CALENDAR_SCOPE, TASKS_SCOPE].join(" ")); }
    return token;
}

// --- PG modul: Google Tasks jog kérése (naptár + tasks, inkrementális) ---
// Külön a naptártól, hogy a naptár működjön akkor is, ha a Tasks API nincs
// engedélyezve. A visszakapott token a naptárra ÉS a Tasks-ra is érvényes.
export async function connectTasks() {
    if (!isConfigured || !auth) throw new Error("A Firebase nincs beállítva.");
    if (vanScope(TASKS_SCOPE)) { const srv = await serverCalendarToken(); if (srv) return srv; }
    const kod = await kodosOsszekotes(); if (kod) return kod;
    const provider = new GoogleAuthProvider();
    provider.addScope(CALENDAR_SCOPE);
    provider.addScope(TASKS_SCOPE);
    provider.setCustomParameters({ include_granted_scopes: "true" });
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const token = credential && credential.accessToken;
    if (token) { tokMent(token); }
    return token;
}

// --- Naptárlista jog kérése (az összes Google-naptár megjelenítéséhez) ---
export async function connectCalendarList() {
    if (!isConfigured || !auth) throw new Error("A Firebase nincs beállítva.");
    if (vanScope(CALLIST_SCOPE)) { const srv = await serverCalendarToken(); if (srv) return srv; }
    const kod = await kodosOsszekotes(); if (kod) return kod;
    const provider = new GoogleAuthProvider();
    provider.addScope(CALENDAR_SCOPE);
    provider.addScope(CALLIST_SCOPE);
    provider.setCustomParameters({ include_granted_scopes: "true" });
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const token = credential && credential.accessToken;
    if (token) {
        tokMent(token);
        try { localStorage.setItem("sf_gcal_lista", "1"); } catch (e) {}
    }
    return token;
}

// --- Google-táblázat jog kérése (Iroda beosztás) ---
export function sheetsJog() { return hasSheetsGrant() || vanScope(SHEETS_SCOPE); }
// Drive (csak olvasás) a Quick keresőjéhez: tartós, szerveres kapcsolatként (a Quick a gcalToken-nel kapja meg)
export function driveJog() { return hasDriveGrant() || vanScope(DRIVE_SCOPE); }
export async function connectDrive() {
    if (!isConfigured || !auth) throw new Error("A Firebase nincs beállítva.");
    const kod = await kodosOsszekotes([DRIVE_SCOPE]);
    if (!kod) throw new Error("A Drive összekötéséhez a szerveres Google-kapcsolat kell – előbb a Feladatok oldalon kösd össze a Google-fiókodat.");
    if (!vanScope(DRIVE_SCOPE)) throw new Error("A Drive-hozzáférést nem adtad meg (a Google ablakában pipáld be a Drive-ot is).");
    return kod;
}
export async function connectSheets() {
    if (!isConfigured || !auth) throw new Error("A Firebase nincs beállítva.");
    if (sheetsJog()) { const srv = await serverCalendarToken(); if (srv && vanScope(SHEETS_SCOPE)) return srv; }
    const kod = await kodosOsszekotes([SHEETS_SCOPE]);
    if (kod) return kod;   // a ténylegesen megadott jogokat a scopeMent jegyzi fel
    const provider = new GoogleAuthProvider();
    provider.addScope(CALENDAR_SCOPE);
    provider.addScope(SHEETS_SCOPE);
    provider.setCustomParameters({ include_granted_scopes: "true" });
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const token = credential && credential.accessToken;
    if (token) { tokMent(token); try { localStorage.setItem("sf_gcal_sheets", "1"); } catch (e) {} }
    return token;
}

// --- Kilépés ---
// Belépés-jelző (localStorage): az index.html már a fejlécben ebből dönti el, hogy
// egyáltalán kirajzolja-e az appot, vagy rögtön a belépésre küld – így kijelentkezve
// nem villan fel a naptár / a SZEM indulóképernyője a login előtt.
const belepJel = be => { try { be ? localStorage.setItem("sf_belepve", "1") : localStorage.removeItem("sf_belepve"); } catch (e) {} };
// a ?app=… (Sikerfüzet / SZEM) megmarad a login és az app közti oda-vissza úton
const appKer = () => { try { const q = new URLSearchParams(location.search); q.delete("denied"); if (/szem\.html$/.test(location.pathname)) q.set("cel", "szem"); else if (/\/stoa\//.test(location.pathname)) q.set("cel", "stoa"); const s = q.toString(); return s ? "?" + s : ""; } catch (e) { return ""; } };
// a belépés utáni céloldal: a SZEM-appból érkezve oda térünk vissza
export const celOldal = () => { try { const c = new URLSearchParams(location.search).get("cel"); return c === "stoa" ? "stoa/" : c === "szem" ? "szem.html" : "index.html"; } catch (e) { return "index.html"; } };
const celKer = () => { try { const q = new URLSearchParams(location.search); q.delete("denied"); q.delete("cel"); const s = q.toString(); return s ? "?" + s : ""; } catch (e) { return ""; } };
export async function logout(loginUrl) {
    belepJel(false);
    tokTorol();
    if (isConfigured && auth) await signOut(auth);
    window.location.href = typeof loginUrl === "string" ? loginUrl : "login.html";
}

// --- Védelem a dashboardon: nincs (engedélyezett) belépés → login oldal ---
// onReady(user) callback fut le, ha van érvényes, engedélyezett felhasználó.
// opts.login: a belépő oldal címe a hívó oldalhoz képest (a stoa/ almappából: "../login.html")
export function requireAuth(onReady, opts) {
    const loginUrl = (opts && opts.login) || "login.html";
    if (!isConfigured) {
        // Amíg a Firebase nincs beállítva, a demó szabadon nyitva marad.
        console.warn("Firebase nincs beállítva – a védelem inaktív (demó mód).");
        if (onReady) onReady(null);
        return;
    }
    onAuthStateChanged(auth, async (user) => {
        if (!user) { belepJel(false); window.location.replace(loginUrl + appKer()); return; }
        let allowed;
        try { allowed = await isEmailAllowed(user.email); }
        catch (e) {
            // Hálózati hiba a jogosultság-ellenőrzésnél – ez NEM jelenti azt,
            // hogy nincs hozzáférés. Kiléptetés/redirect helyett egyszerű
            // újratöltés próbálja meg a kapcsolatot, az oldal a helyén marad.
            console.warn("Hozzáférés-ellenőrzés sikertelen (hálózati hiba), újratöltés próbálkozik:", e);
            setTimeout(() => window.location.reload(), 2000);
            return;
        }
        if (!allowed) { belepJel(false); await signOut(auth); window.location.replace(loginUrl + "?denied=1"); return; }
        belepJel(true);
        // Minden érvényes munkamenetnél (nemcsak a Google-popupos belépéskor)
        // – lásd ensureEmployeeProfile megjegyzését. Szándékosan nincs await
        // előtte: ne késleltesse az app betöltését, a hibáját már kezeli.
        ensureEmployeeProfile(user);
        if (onReady) onReady(user);
    });
}

// --- Login oldalon: ha már be van lépve és engedélyezett, tovább a dashboardra ---
export function redirectIfLoggedIn() {
    if (!isConfigured || !auth) return;
    onAuthStateChanged(auth, async (user) => {
        if (!user) return;
        try { if (await isEmailAllowed(user.email)){ belepJel(true); window.location.replace(celOldal() + celKer()); } }
        catch (e) {
            // Hálózati hiba – maradjon a login oldalon, a gomb újra megnyomható.
            console.warn("Hozzáférés-ellenőrzés sikertelen (hálózati hiba):", e);
        }
    });
}
