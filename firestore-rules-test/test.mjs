import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs, query, where, updateDoc } from 'firebase/firestore';
import fs from 'fs';

const env = await initializeTestEnvironment({
  projectId: 'sikerfuzet-test',
  firestore: { host: '127.0.0.1', port: 8089, rules: fs.readFileSync('../firestore.rules', 'utf8') },
});

const MARK='u-mark', ADAM='u-adam', ZSOLT='u-zsolt', JUNIOR='u-junior', OTHER='u-other', OUT='u-out';
const ctx = (uid, email) => env.authenticatedContext(uid, { email, email_verified: true }).firestore();
const mark  = ctx(MARK,  'szecsimark@gmail.com');   // admin + mindenki felettese
const adam  = ctx(ADAM,  'adam@ovb.hu');            // vezető, Zsolt felettese
const zsolt = ctx(ZSOLT, 'zsolt@ovb.hu');           // munkatárs
const other = ctx(OTHER, 'other@ovb.hu');           // belépő, de senkihez nem tartozik
const junior= ctx(JUNIOR,'junior@ovb.hu');           // Zsolt beosztottja (Ádám a nagyfelettese)
const out   = ctx(OUT,   'idegen@gmail.com');       // NINCS az allowlistán
const anon  = env.unauthenticatedContext().firestore();

// --- alapadatok a szabályok megkerülésével ---
await env.withSecurityRulesDisabled(async c => {
  const d = c.firestore();
  for (const e of ['szecsimark@gmail.com','adam@ovb.hu','zsolt@ovb.hu','junior@ovb.hu','other@ovb.hu'])
    await setDoc(doc(d,'allowed_users',e), { added: true });
  // lánc: Junior → Zsolt → Ádám → Márk. Ádám így Juniornak NEM-ADMIN nagyfelettese,
  // Márk pedig a csúcs (ő az admin is).
  await setDoc(doc(d,'config','access'), { [ADAM]: MARK, [ZSOLT]: ADAM, [JUNIOR]: ZSOLT });
  await setDoc(doc(d,'config','app'), { infoDates: [] });
  await setDoc(doc(d,'employees',ADAM), { name:'Siliga Ádám', team:'alap' });
  await setDoc(doc(d,'penzugyek',ZSOLT), { kezdo:{} });
  await setDoc(doc(d,'celok',ZSOLT), { vizio:{y1:'privát'}, goals:[] });
  await setDoc(doc(d,'structures',ZSOLT), { tree:{} });
  await setDoc(doc(d,'karrier_letra',ADAM), { done_base:true });
  await setDoc(doc(d,'havi_terv',`${ZSOLT}_2026_8`), { x:1 });
  await setDoc(doc(d,'eves_terv',`${ADAM}_2026`), { x:1 });
  await setDoc(doc(d,'activity_timers',`${ZSOLT}_10p_2026-09-13`), { seconds:120 });
  await setDoc(doc(d,'activity_timers','u-bori_nap_2026-09'), { col:'nap', team:'b', napok:{} });
  await setDoc(doc(d,'activity_timers',`${ZSOLT}_nap_2026-09`), { col:'nap', team:'alap', napok:{} });
  await setDoc(doc(d,'clients','c1'), { name:'Ügyfél', ownerUid: ZSOLT, team:'alap' });
  await setDoc(doc(d,'clients','cb1'), { name:'B ügyfél', ownerUid: 'u-bori', team:'b' });
  await setDoc(doc(d,'kov_quarters','2026_Q3'), { x:1 });
  await setDoc(doc(d,'kov_quarters','b~2026_Q3'), { x:2 });
  // Ádám PG-je Zsolttal + a belőle jövő akcióterv
  await setDoc(doc(d,'pg','pg1'),   { type:'szemelyes', leaderUid: ADAM, mtUid: ZSOLT, highlight:'TITKOS JEGYZET' });
  await setDoc(doc(d,'pg','pgm1'),  { type:'szemelyes', leaderUid: MARK, mtUid: ADAM, highlight:'Márk jegyzete' });
  // Zsolt PG-je a beosztottjával – Ádám a nagyfelettes, de NEM admin
  await setDoc(doc(d,'pg','pgz1'),  { type:'szemelyes', leaderUid: ZSOLT, mtUid: JUNIOR, highlight:'Zsolt jegyzete' });
  await setDoc(doc(d,'penzugyek',JUNIOR), { kezdo:{} });
  // csapatok: Béla a „b” csapat adminja, Bori a csapattagja; a régi bejegyzések (team nélkül) az 'alap' csapat
  await setDoc(doc(d,'allowed_users','bela@ovb.hu'), { team:'b', szerep:'admin' });
  await setDoc(doc(d,'allowed_users','bori@ovb.hu'), { team:'b', szerep:'tag' });
  await setDoc(doc(d,'teams','b'), { nev:'B csapat' });
  // kilépett (zárolt) munkatárs a B csapatban, Béla beosztottja
  await setDoc(doc(d,'allowed_users','kilepett@ovb.hu'), { team:'b', szerep:'tag', zarolva:true });
  await setDoc(doc(d,'havi_terv','u-kilep_2026_11'), { x:1 });
  await setDoc(doc(d,'clients','ck1'), { name:'Kilépett ügyfele', ownerUid:'u-kilep', team:'b' });
  // a „b” csapat saját térképe: Bori Béla beosztottja; és Bori havi terve
  await setDoc(doc(d,'team_access','b'), { 'u-bori': 'u-bela', 'u-kilep': 'u-bela' });
  await setDoc(doc(d,'havi_terv','u-bori_2026_11'), { x:1 });
  await setDoc(doc(d,'team_config','b'), { pageAccess:{} });
  await setDoc(doc(d,'team_config','b~linkek'), { lista:[] });
  await setDoc(doc(d,'employees','u-bori'), { name:'Bori', team:'b' });
  await setDoc(doc(d,'pg_akcio','ak1'), { mtUid: ZSOLT, leaderUid: ADAM, text:'Eredeti feladat', done:false, taskId:'', updated:'x' });
});

const bela = ctx('u-bela', 'bela@ovb.hu');   // a „b” csapat adminja
const bori = ctx('u-bori', 'bori@ovb.hu');   // a „b” csapat tagja
const kilep = ctx('u-kilep', 'kilepett@ovb.hu');   // zárolt (kilépett) munkatárs
const out_ = [];
const T = async (name, p, expect) => {
  try { await (expect === 'ok' ? assertSucceeds(p) : assertFails(p)); out_.push('✓ ' + name); }
  catch (e) { out_.push('✗ ' + name + '  →  ' + String(e.message).split('\n')[0].slice(0,140)); }
};

// ---------- 1. Belépés-vezérlés ----------
await T('nem belépett user semmit nem lát', getDoc(doc(anon,'clients','c1')), 'fail');
await T('allowlistán KÍVÜLI fiók nem látja az ügyfeleket', getDoc(doc(out,'clients','c1')), 'fail');
await T('allowlistán kívüli fiók nem látja a munkatársakat', getDocs(collection(out,'employees')), 'fail');
await T('bárki lekérdezheti a SAJÁT allowlist-bejegyzését (belépés)', getDoc(doc(out,'allowed_users','idegen@gmail.com')), 'ok');
await T('más email allowlist-bejegyzése nem kérdezhető le', getDoc(doc(out,'allowed_users','adam@ovb.hu')), 'fail');
await T('az allowlistát csak az admin listázhatja', getDocs(collection(adam,'allowed_users')), 'fail');
await T('az admin listázhatja az allowlistát', getDocs(collection(mark,'allowed_users')), 'ok');
await T('az allowlistára csak az admin vehet fel', setDoc(doc(adam,'allowed_users','uj@ovb.hu'),{a:1}), 'fail');
await T('az admin felvehet az allowlistára', setDoc(doc(mark,'allowed_users','uj@ovb.hu'),{a:1}), 'ok');

// ---------- 2. employees / config ----------
await T('munkatárs látja a csapatát (team-szűréssel)', getDocs(query(collection(zsolt,'employees'), where('team','==','alap'))), 'ok');
await T('szűretlen munkatárslistázás tiltott', getDocs(collection(zsolt,'employees')), 'fail');
await T('mindenki írja a SAJÁT profilját', setDoc(doc(zsolt,'employees',ZSOLT),{name:'Kovács Zsolt'},{merge:true}), 'ok');
await T('más profilját nem írhatja át', setDoc(doc(zsolt,'employees',ADAM),{name:'hekk'},{merge:true}), 'fail');
await T('mindenki olvassa a config/app-ot', getDoc(doc(zsolt,'config','app')), 'ok');
await T('a config/app-ot csak az admin írja', setDoc(doc(adam,'config','app'),{x:1},{merge:true}), 'fail');
await T('a hozzáférés-térképet csak az admin írja', setDoc(doc(adam,'config','access'),{[MARK]:ADAM}), 'fail');
await T('az admin írja a hozzáférés-térképet', setDoc(doc(mark,'config','access'),{[ADAM]:MARK,[ZSOLT]:ADAM,[JUNIOR]:ZSOLT}), 'ok');

// ---------- 3. Személyes adatok + a felettes-lánc ----------
await T('saját pénzügyeit olvassa', getDoc(doc(zsolt,'penzugyek',ZSOLT)), 'ok');
await T('a felettes SEM olvassa (SZEM privát)', getDoc(doc(adam,'penzugyek',ZSOLT)), 'fail');
await T('az admin SEM olvassa (SZEM privát)', getDoc(doc(mark,'penzugyek',ZSOLT)), 'fail');
await T('idegen munkatárs NEM olvassa', getDoc(doc(other,'penzugyek',ZSOLT)), 'fail');
await T('a BEOSZTOTT nem olvassa a felettese pénzügyeit', getDoc(doc(zsolt,'penzugyek',MARK)), 'fail');
await T('a felettes ránézésben szerkeszthet is', setDoc(doc(adam,'structures',ZSOLT),{tree:{a:1}}), 'ok');
await T('célok: saját olvasható', getDoc(doc(zsolt,'celok',ZSOLT)), 'ok');
await T('célok: a felettes SEM olvassa (SZEM privát)', getDoc(doc(adam,'celok',ZSOLT)), 'fail');
await T('célok: IDEGEN munkatárs NEM olvassa', getDoc(doc(other,'celok',ZSOLT)), 'fail');
await T('célok: a beosztott nem olvassa a felettesét', getDoc(doc(zsolt,'celok',ADAM)), 'fail');
await T('célok: a felettes nem írhat', setDoc(doc(adam,'celok',ZSOLT),{vizio:{y1:'x'}},{merge:true}), 'fail');
await T('célok: idegen nem írhat', setDoc(doc(other,'celok',ZSOLT),{vizio:{}},{merge:true}), 'fail');

// A célfal képei a celok dokumentummal EGYEZŐ láthatóságúak: a SZEM privát,
// így csak a gazdájuk látja – a felettes és az admin sem.
await T('célfal-kép: sajátot létrehoz',
    setDoc(doc(zsolt,'cel_images','ci1'), { ownerUid: ZSOLT, mime:'image/jpeg', data:'AAAA' }), 'ok');
await T('célfal-kép: sajátot olvas',          getDoc(doc(zsolt,'cel_images','ci1')), 'ok');
await T('célfal-kép: a felettes SEM olvassa',  getDoc(doc(adam,'cel_images','ci1')), 'fail');
await T('célfal-kép: az admin SEM olvassa',    getDoc(doc(mark,'cel_images','ci1')), 'fail');
await T('célfal-kép: IDEGEN munkatárs nem olvassa', getDoc(doc(other,'cel_images','ci1')), 'fail');
await T('célfal-kép: a felettes nem tölt fel a nevére',
    setDoc(doc(adam,'cel_images','ci2'), { ownerUid: ZSOLT, mime:'image/jpeg', data:'BBBB' }), 'fail');
await T('célfal-kép: idegen nem tölt fel a nevére',
    setDoc(doc(other,'cel_images','ci3'), { ownerUid: ZSOLT, data:'x' }), 'fail');
await T('célfal-kép: a gazdája nem írathatja át idegenre',
    updateDoc(doc(zsolt,'cel_images','ci1'), { ownerUid: OTHER }), 'fail');
await T('célfal-kép: kívülálló (nem allowlistás) nem fér hozzá', getDoc(doc(out,'cel_images','ci1')), 'fail');
await T('célfal-kép: idegen nem törli',  deleteDoc(doc(other,'cel_images','ci1')), 'fail');
await T('célfal-kép: a felettes nem töröl', deleteDoc(doc(adam,'cel_images','ci1')), 'fail');
await T('célfal-kép: a gazdája törli',   deleteDoc(doc(zsolt,'cel_images','ci1')), 'ok');
await T('idegen nem szerkesztheti a struktúrát', setDoc(doc(other,'structures',ZSOLT),{tree:{}}), 'fail');
await T('karrier-létra: saját', setDoc(doc(adam,'karrier_letra',ADAM),{miert:{pozicio:'x'}},{merge:true}), 'ok');
await T('karrier-létra: idegen tiltva', getDoc(doc(other,'karrier_letra',ADAM)), 'fail');
await T('havi terv: a kulcsból jól olvassuk ki a gazdát (felettes)', getDoc(doc(adam,'havi_terv',`${ZSOLT}_2026_8`)), 'ok');
await T('havi terv: idegen tiltva', getDoc(doc(other,'havi_terv',`${ZSOLT}_2026_8`)), 'fail');
await T('éves terv: saját', getDoc(doc(adam,'eves_terv',`${ADAM}_2026`)), 'ok');
await T('éves terv: beosztott nem látja a felettesét', getDoc(doc(zsolt,'eves_terv',`${ADAM}_2026`)), 'fail');
await T('számláló: a felettes olvassa', getDoc(doc(adam,'activity_timers',`${ZSOLT}_10p_2026-09-13`)), 'ok');
await T('számláló: csapattárs is olvassa (Control)', getDoc(doc(other,'activity_timers',`${ZSOLT}_10p_2026-09-13`)), 'ok');
await T('számláló: kívülálló nem olvassa', getDoc(doc(out,'activity_timers',`${ZSOLT}_10p_2026-09-13`)), 'fail');
await T('számláló: más nevében nem írható', setDoc(doc(adam,'activity_timers',`${ZSOLT}_10p_2026-09-14`),{seconds:1}), 'fail');
await T('számláló: sajátot ír', setDoc(doc(zsolt,'activity_timers',`${ZSOLT}_10p_2026-09-14`),{seconds:1}), 'ok');
await T('számláló: más csapat tagja NEM olvassa (régi, jelölés nélküli)', getDoc(doc(bori,'activity_timers',`${ZSOLT}_10p_2026-09-13`)), 'fail');
await T('számláló: más csapat tagja NEM olvassa (jelölt)', getDoc(doc(zsolt,'activity_timers','u-bori_nap_2026-09')), 'fail');
await T('számláló: a saját csapat adminja olvassa', getDoc(doc(bela,'activity_timers','u-bori_nap_2026-09')), 'ok');
await T('számláló: a fő admin bármelyiket olvassa', getDoc(doc(mark,'activity_timers','u-bori_nap_2026-09')), 'ok');
await T('számláló: listázás a saját csapatra szűrve megy', getDocs(query(collection(zsolt,'activity_timers'), where('col','==','nap'), where('team','==','alap'))), 'ok');
await T('számláló: szűretlen listázás tiltott', getDocs(query(collection(zsolt,'activity_timers'), where('col','==','nap'))), 'fail');
await T('számláló: más csapat listája tiltott', getDocs(query(collection(bori,'activity_timers'), where('col','==','nap'), where('team','==','alap'))), 'fail');
await T('számláló: a fő admin szűretlenül listáz', getDocs(query(collection(mark,'activity_timers'), where('col','==','nap'))), 'ok');
await T('számláló: saját írás más csapat jelölésével tiltott', setDoc(doc(bori,'activity_timers','u-bori_nap_2026-10'),{team:'alap'}), 'fail');
await T('számláló: saját írás a saját csapatával', setDoc(doc(bori,'activity_timers','u-bori_nap_2026-10'),{team:'b'}), 'ok');

// ---------- 4. Csapatszintű ----------
await T('ügyféllista: a csapat listája minden tagnak megy (team-szűréssel)', getDocs(query(collection(zsolt,'clients'), where('team','==','alap'))), 'ok');
await T('ügyféllista: szűretlen listázás tiltott', getDocs(collection(zsolt,'clients')), 'fail');
await T('ügyfél: a gazdája írja', setDoc(doc(zsolt,'clients','c1'),{name:'Új név'},{merge:true}), 'ok');
await T('ügyfél: idegen nem írja', setDoc(doc(other,'clients','c1'),{name:'hekk'},{merge:true}), 'fail');
await T('ügyfél: a felettes írja', setDoc(doc(adam,'clients','c1'),{name:'Vezető átírta'},{merge:true}), 'ok');
await T('ügyfél: átadás a csapaton belül megy', setDoc(doc(adam,'clients','c1'),{ownerUid:ADAM},{merge:true}), 'ok');
await T('ügyfél: kívülre nem adható át', setDoc(doc(adam,'clients','c1'),{ownerUid:OTHER},{merge:true}), 'fail');
await T('ügyfél: idegen nevére nem hozható létre', setDoc(doc(zsolt,'clients','c9'),{ownerUid:OTHER}), 'fail');
await T('ügyfél: sajátot létrehoz (a csapatával)', setDoc(doc(zsolt,'clients','c9'),{ownerUid:ZSOLT, team:'alap'}), 'ok');
await T('ügyfél: csapat nélkül nem hozható létre', setDoc(doc(zsolt,'clients','c9x'),{ownerUid:ZSOLT}), 'fail');
await T('Ki lesz a következő: vezető írja', setDoc(doc(zsolt,'kov_quarters','2026_Q3'),{x:2},{merge:true}), 'ok');
await T('Ki lesz a következő: admin írja', setDoc(doc(mark,'kov_quarters','2026_Q3'),{x:3},{merge:true}), 'ok');
await T('Ki lesz a következő: beosztott nélküli csak olvassa', getDoc(doc(other,'kov_quarters','2026_Q3')), 'ok');
await T('Ki lesz a következő: beosztott nélküli nem írja', setDoc(doc(other,'kov_quarters','2026_Q3'),{x:4},{merge:true}), 'fail');
await T('Ki lesz a következő: legalsó szint (junior) nem írja', setDoc(doc(junior,'kov_quarters','2026_Q3'),{x:5},{merge:true}), 'fail');

// ---------- 5. PG: a jegyzet a vezetőé ----------
await T('A MUNKATÁRS NEM OLVASHATJA A RÓLA SZÓLÓ PG-JEGYZETET', getDoc(doc(zsolt,'pg','pg1')), 'fail');
await T('a PG-t a vezetője olvassa', getDoc(doc(adam,'pg','pg1')), 'ok');
await T('idegen vezető sem olvassa', getDoc(doc(other,'pg','pg1')), 'fail');
await T('a nem-admin nagyfelettes SEM olvassa más PG-jegyzetét', getDoc(doc(adam,'pg','pgz1')), 'fail');
await T('a nagyfelettes a pénzügyeket SEM látja (SZEM privát)', getDoc(doc(adam,'penzugyek',JUNIOR)), 'fail');
await T('az admin mindent lát (a saját Firebase-projektje)', getDoc(doc(mark,'pg','pg1')), 'ok');
await T('szűrt listázás (leaderUid) megy', getDocs(query(collection(adam,'pg'), where('leaderUid','==',ADAM))), 'ok');
await T('SZŰRETLEN listázás tiltott', getDocs(collection(adam,'pg')), 'fail');
await T('más nevére nem hozható létre PG', setDoc(doc(zsolt,'pg','pgX'),{leaderUid:ADAM,mtUid:ZSOLT}), 'fail');
await T('saját nevére létrehozható', setDoc(doc(adam,'pg','pgX'),{leaderUid:ADAM,mtUid:ZSOLT}), 'ok');
await T('a munkatárs nem törölheti a róla szóló PG-t', deleteDoc(doc(zsolt,'pg','pg1')), 'fail');

// ---------- 6. Akciótervek ----------
await T('a munkatárs látja a rá bízott akciótervet', getDoc(doc(zsolt,'pg_akcio','ak1')), 'ok');
await T('a kiadó vezető is látja', getDoc(doc(adam,'pg_akcio','ak1')), 'ok');
await T('idegen nem látja', getDoc(doc(other,'pg_akcio','ak1')), 'fail');
await T('szűrt listázás mtUid-ra megy', getDocs(query(collection(zsolt,'pg_akcio'), where('mtUid','==',ZSOLT))), 'ok');
await T('szűrt listázás leaderUid-ra megy', getDocs(query(collection(adam,'pg_akcio'), where('leaderUid','==',ADAM))), 'ok');
await T('szűretlen listázás tiltott', getDocs(collection(zsolt,'pg_akcio')), 'fail');
await T('a munkatárs pipálhat', updateDoc(doc(zsolt,'pg_akcio','ak1'),{done:true,doneAt:'2026-09-13',updated:'y'}), 'ok');
await T('a munkatárs beírhatja a Google Task azonosítót', updateDoc(doc(zsolt,'pg_akcio','ak1'),{taskId:'gt1',updated:'z'}), 'ok');
await T('A MUNKATÁRS NEM ÍRHATJA ÁT A FELADAT SZÖVEGÉT', updateDoc(doc(zsolt,'pg_akcio','ak1'),{text:'átírva'}), 'fail');
await T('a munkatárs nem írhatja át a határidőt', updateDoc(doc(zsolt,'pg_akcio','ak1'),{due:'2030-01-01'}), 'fail');
await T('a vezető bármit átírhat', updateDoc(doc(adam,'pg_akcio','ak1'),{text:'új szöveg',due:'2026-10-01'}), 'ok');
await T('a munkatárs nem törölheti a rá bízott feladatot', deleteDoc(doc(zsolt,'pg_akcio','ak1')), 'fail');
await T('a vezető törölheti', deleteDoc(doc(adam,'pg_akcio','ak1')), 'ok');
await T('saját akcióterv felvétele (Csendes PG)', setDoc(doc(zsolt,'pg_akcio','ak9'),{mtUid:ZSOLT,leaderUid:ZSOLT,text:'sajat'}), 'ok');
await T('más nevében nem adható ki akcióterv', setDoc(doc(zsolt,'pg_akcio','ak8'),{mtUid:ADAM,leaderUid:ADAM,text:'hamis'}), 'fail');

// ---------- 7. Közös naptárak és oldal-tiltás (config/app) ----------
// Mindkettő az app-configban él, és az egész csapat olvassa: ha a munkatárs
// nem tudná olvasni, nem kapná meg sem a közös naptárak listáját, sem a saját
// oldal-korlátait. Írni viszont csak az admin írhatja.
await T('közös naptár: az admin mentheti',
    updateDoc(doc(mark,'config','app'), { sharedCalendars:[{id:'team@group.calendar.google.com',name:'Csapat'}] }), 'ok');
await T('közös naptár: vezető NEM mentheti',
    updateDoc(doc(adam,'config','app'), { sharedCalendars:[{id:'x',name:'x'}] }), 'fail');
await T('oldal-tiltás: az admin mentheti',
    updateDoc(doc(mark,'config','app'), { pageAccess:{ [ZSOLT]:['pg','struktura'] } }), 'ok');
await T('oldal-tiltás: a munkatárs NEM írhatja felül magának',
    updateDoc(doc(zsolt,'config','app'), { pageAccess:{} }), 'fail');
await T('app-config: a munkatárs olvassa', getDoc(doc(zsolt,'config','app')), 'ok');

// ---------- 8. Kiértékelő telefon mentése ----------
// A vezető a beosztott ügyfelére menti az eredményt – részleges update, tehát
// az ownerUid a meglévő dokumentumból marad (ezt a clients-szabály elfogadja).
await T('kiértékelő: a felettes rámentheti a beosztott ügyfelére',
    updateDoc(doc(adam,'clients','c1'), { kiertekelo:{ status:'elvegezve', feedback:'ok' } }), 'ok');
await T('kiértékelő: idegen nem mentheti',
    updateDoc(doc(other,'clients','c1'), { kiertekelo:{ status:'elvegezve' } }), 'fail');

// ---------- 8b. Feladatok plusz mezői (task_meta) ----------
// A Google Tasks fiókonként privát, ezért itt a FELETTES SEM olvashat bele.
await T('feladat-mezők: a sajátját írja', setDoc(doc(zsolt,'task_meta',ZSOLT),{ t1:{p:'magas'} }), 'ok');
await T('feladat-mezők: a sajátját olvassa', getDoc(doc(zsolt,'task_meta',ZSOLT)), 'ok');
await T('feladat-mezők: A FELETTES SEM olvassa', getDoc(doc(adam,'task_meta',ZSOLT)), 'fail');
await T('feladat-mezők: idegen nem írja', setDoc(doc(other,'task_meta',ZSOLT),{ t1:{p:'alacsony'} }), 'fail');

// ---------- 8c. Jegyzetek ----------
// Magánjegyzet: a gazdáján KÍVÜL senki – se felettes, se admin.
await T('jegyzet: sajátot létrehoz',
    setDoc(doc(zsolt,'notes','n1'), { ownerUid: ZSOLT, title:'Sajátom', body:'titok', tags:['teszt'] }), 'ok');
await T('jegyzet: sajátot olvas',       getDoc(doc(zsolt,'notes','n1')), 'ok');
await T('jegyzet: sajátot módosít',     updateDoc(doc(zsolt,'notes','n1'), { body:'új' }), 'ok');
await T('jegyzet: A FELETTES SEM olvassa', getDoc(doc(adam,'notes','n1')), 'fail');
await T('jegyzet: AZ ADMIN SEM olvassa',   getDoc(doc(mark,'notes','n1')), 'fail');
await T('jegyzet: idegen nem olvassa',     getDoc(doc(other,'notes','n1')), 'fail');
await T('jegyzet: a felettes nem írja át', updateDoc(doc(adam,'notes','n1'), { body:'belenyúlok' }), 'fail');
await T('jegyzet: idegen nem törli',       deleteDoc(doc(other,'notes','n1')), 'fail');
await T('jegyzet: más nevére nem hozható létre',
    setDoc(doc(other,'notes','n2'), { ownerUid: ZSOLT, title:'hamis' }), 'fail');
await T('jegyzet: a gazdája nem írathatja át másra',
    updateDoc(doc(zsolt,'notes','n1'), { ownerUid: OTHER }), 'fail');
await T('jegyzet: kívülálló (nem allowlistás) nem fér hozzá', getDoc(doc(out,'notes','n1')), 'fail');
await T('jegyzet: a gazdája törli', deleteDoc(doc(zsolt,'notes','n1')), 'ok');

// A jegyzet-képek ugyanolyan zártak, mint maga a jegyzet.
await T('jegyzet-kép: sajátot létrehoz',
    setDoc(doc(zsolt,'note_images','i1'), { ownerUid: ZSOLT, mime:'image/jpeg', data:'AAAA' }), 'ok');
await T('jegyzet-kép: sajátot olvas',        getDoc(doc(zsolt,'note_images','i1')), 'ok');
await T('jegyzet-kép: A FELETTES SEM olvassa', getDoc(doc(adam,'note_images','i1')), 'fail');
await T('jegyzet-kép: AZ ADMIN SEM olvassa',   getDoc(doc(mark,'note_images','i1')), 'fail');
await T('jegyzet-kép: más nevére nem hozható létre',
    setDoc(doc(other,'note_images','i2'), { ownerUid: ZSOLT, data:'x' }), 'fail');
await T('jegyzet-kép: a gazdája törli', deleteDoc(doc(zsolt,'note_images','i1')), 'ok');

// Privát célok és borítóképek (privat/{uid}_…): csak a gazdája – a felettes a
// ránézéssel sem, az admin sem. Ide kerülnek a nem szakmai célok.
await T('privát célok: a gazdája írja',        setDoc(doc(zsolt,'privat',ZSOLT + '_celok'), { goals:[{ id:'c1', name:'Ház' }] }), 'ok');
await T('privát célok: a gazdája olvassa',     getDoc(doc(zsolt,'privat',ZSOLT + '_celok')), 'ok');
await T('privát célok: A FELETTES SEM olvassa', getDoc(doc(adam,'privat',ZSOLT + '_celok')), 'fail');
await T('privát célok: AZ ADMIN SEM olvassa',   getDoc(doc(mark,'privat',ZSOLT + '_celok')), 'fail');
await T('privát célok: a felettes nem írja',    setDoc(doc(adam,'privat',ZSOLT + '_celok'), { goals:[] }), 'fail');
await T('privát célok: más nevére nem írható',  setDoc(doc(other,'privat',ZSOLT + '_kep_k1'), { data:'x' }), 'fail');
await T('privát kép: a gazdája feltölti',       setDoc(doc(zsolt,'privat',ZSOLT + '_kep_k1'), { mime:'image/jpeg', data:'AAAA' }), 'ok');
await T('privát kép: a gazdája törli',          deleteDoc(doc(zsolt,'privat',ZSOLT + '_kep_k1')), 'ok');
await T('privát: kívülálló nem fér hozzá',       getDoc(doc(out,'privat',ZSOLT + '_celok')), 'fail');

// ---------- csapatok ----------
await T('csapat-admin listázza a SAJÁT csapatát (szűrt lekérdezés)', getDocs(query(collection(bela,'allowed_users'), where('team','==','b'))), 'ok');
await T('csapat-admin NEM listázhat szűretlenül', getDocs(collection(bela,'allowed_users')), 'fail');
await T('csapat-admin NEM listázhatja más csapatát', getDocs(query(collection(bela,'allowed_users'), where('team','==','alap'))), 'fail');
await T('csapat-admin felvehet a saját csapatába', setDoc(doc(bela,'allowed_users','ujb@ovb.hu'), { team:'b', szerep:'tag' }), 'ok');
await T('csapat-admin kinevezhet csapat-admint a saját csapatába', setDoc(doc(bela,'allowed_users','uj2@ovb.hu'), { team:'b', szerep:'admin' }), 'ok');
await T('csapat-admin NEM vehet fel más csapatba', setDoc(doc(bela,'allowed_users','uj3@ovb.hu'), { team:'alap' }), 'fail');
await T('csapat-admin NEM írhatja át más csapat tagját', setDoc(doc(bela,'allowed_users','zsolt@ovb.hu'), { team:'b' }), 'fail');
await T('csapat-admin NEM törölheti más csapat tagját', deleteDoc(doc(bela,'allowed_users','zsolt@ovb.hu')), 'fail');
await T('csapat-admin törölheti a saját csapata tagját', deleteDoc(doc(bela,'allowed_users','ujb@ovb.hu')), 'ok');
await T('csapat-admin önmagát nem törölheti', deleteDoc(doc(bela,'allowed_users','bela@ovb.hu')), 'fail');
await T('csapattag NEM listázhatja a csapatát', getDocs(query(collection(bori,'allowed_users'), where('team','==','b'))), 'fail');
await T('csapattag NEM vehet fel senkit', setDoc(doc(bori,'allowed_users','x@ovb.hu'), { team:'b' }), 'fail');
await T('régi (team nélküli) felhasználó nem csapat-admin', setDoc(doc(adam,'allowed_users','x@ovb.hu'), { team:'alap' }), 'fail');
await T('fő admin bármelyik csapatba felvehet', setDoc(doc(mark,'allowed_users','x@ovb.hu'), { team:'b', szerep:'tag' }), 'ok');
await T('fő admin mindent listáz', getDocs(collection(mark,'allowed_users')), 'ok');
await T('a csapatok nevét bármely belépett olvassa', getDoc(doc(bori,'teams','b')), 'ok');
await T('csapatot csak a fő admin hoz létre', setDoc(doc(bela,'teams','c'), { nev:'C' }), 'fail');
await T('fő admin csapatot hoz létre', setDoc(doc(mark,'teams','c'), { nev:'C' }), 'ok');

// ---------- csapatonkénti térkép és beállítások ----------
await T('csapat-admin olvassa a saját térképét', getDoc(doc(bela,'team_access','b')), 'ok');
await T('csapat-admin írja a saját térképét', setDoc(doc(bela,'team_access','b'), { 'u-bori':'u-bela', 'u-kilep':'u-bela' }), 'ok');
await T('csapat-admin NEM írja más csapat térképét', setDoc(doc(bela,'team_access','alap'), { x:'y' }), 'fail');
await T('csapat-admin NEM olvassa más csapat térképét', getDoc(doc(bela,'team_access','alap')), 'fail');
await T('csapattag olvassa a csapata térképét', getDoc(doc(bori,'team_access','b')), 'ok');
await T('csapattag NEM írja a térképet', setDoc(doc(bori,'team_access','b'), { 'u-bori':'' }), 'fail');
await T('csapat-admin (felettes) látja a beosztottja havi tervét', getDoc(doc(bela,'havi_terv','u-bori_2026_11')), 'ok');
await T('más csapat vezetője NEM látja a havi tervét', getDoc(doc(adam,'havi_terv','u-bori_2026_11')), 'fail');
await T('a fő admin látja más csapat havi tervét', getDoc(doc(mark,'havi_terv','u-bori_2026_11')), 'ok');
await T('csapattag olvassa a csapata beállításait', getDoc(doc(bori,'team_config','b')), 'ok');
await T('csapattag olvassa a csapata linkjeit', getDoc(doc(bori,'team_config','b~linkek')), 'ok');
await T('csapattag NEM írja a beállításokat', setDoc(doc(bori,'team_config','b'), { x:1 }), 'fail');
await T('csapat-admin írja a csapata beállításait', setDoc(doc(bela,'team_config','b'), { pageAccess:{} }, { merge:true }), 'ok');
await T('csapat-admin írja a csapata linkjeit', setDoc(doc(bela,'team_config','b~linkek'), { lista:[] }), 'ok');
await T('csapat-admin NEM írja más csapat beállításait', setDoc(doc(bela,'team_config','alap'), { x:1 }), 'fail');
await T('más csapat tagja NEM olvassa a beállításokat', getDoc(doc(zsolt,'team_config','b')), 'fail');
await T('a közös config/app-ot a csapat-admin NEM írja', setDoc(doc(bela,'config','app'), { ranks:{} }, { merge:true }), 'fail');
await T('a fő admin írja más csapat beállításait', setDoc(doc(mark,'team_config','b'), { szintek:{} }, { merge:true }), 'ok');
// ---------- csapatonkénti adatok ----------
await T('B csapattag látja a csapata ügyfeleit', getDocs(query(collection(bori,'clients'), where('team','==','b'))), 'ok');
await T('B csapattag NEM listázhatja az alap csapat ügyfeleit', getDocs(query(collection(bori,'clients'), where('team','==','alap'))), 'fail');
await T('B csapattag NEM olvashat alap ügyfelet', getDoc(doc(bori,'clients','c1')), 'fail');
await T('alap munkatárs NEM olvashat B ügyfelet', getDoc(doc(zsolt,'clients','cb1')), 'fail');
await T('a fő admin olvassa a B ügyfelet', getDoc(doc(mark,'clients','cb1')), 'ok');
await T('B csapattag ügyfelet csak a saját csapatába vehet fel', setDoc(doc(bori,'clients','cb2'), { name:'X', ownerUid:'u-bori', team:'b' }), 'ok');
await T('B csapattag NEM vehet fel ügyfelet csapat nélkül', setDoc(doc(bori,'clients','cb3'), { name:'X', ownerUid:'u-bori' }), 'fail');
await T('B csapattag NEM vehet fel ügyfelet más csapatba', setDoc(doc(bori,'clients','cb4'), { name:'X', ownerUid:'u-bori', team:'alap' }), 'fail');
await T('ügyfél csapata nem írható át', setDoc(doc(bori,'clients','cb2'), { team:'alap' }, { merge:true }), 'fail');
await T('B csapattag látja a csapata munkatársait', getDocs(query(collection(bori,'employees'), where('team','==','b'))), 'ok');
await T('B csapattag NEM látja az alap munkatársakat', getDocs(query(collection(bori,'employees'), where('team','==','alap'))), 'fail');
await T('B csapattag NEM olvashat alap munkatárs-profilt', getDoc(doc(bori,'employees',ADAM)), 'fail');
await T('saját profilba nem írható idegen csapat', setDoc(doc(bori,'employees','u-bori'), { team:'alap' }, { merge:true }), 'fail');
await T('saját profil a saját csapattal írható', setDoc(doc(bori,'employees','u-bori'), { team:'b', name:'Bori' }, { merge:true }), 'ok');
await T('B csapattag olvassa a csapata negyedévét', getDoc(doc(bori,'kov_quarters','b~2026_Q3')), 'ok');
await T('B csapattag NEM olvassa az alap negyedévet', getDoc(doc(bori,'kov_quarters','2026_Q3')), 'fail');
await T('alap munkatárs NEM olvassa a B negyedévet', getDoc(doc(zsolt,'kov_quarters','b~2026_Q3')), 'fail');
await T('B csapat-admin írja a csapata negyedévét', setDoc(doc(bela,'kov_quarters','b~2026_Q4'), { x:1 }), 'ok');
await T('B csapat-admin NEM írja az alap negyedévet', setDoc(doc(bela,'kov_quarters','2026_Q4'), { x:1 }), 'fail');
await T('B csapattag (nem vezető) NEM írja a negyedévet', setDoc(doc(bori,'kov_quarters','b~2026_Q4'), { x:2 }), 'fail');
// ---------- zárolt (kilépett) munkatárs ----------
await T('a zárolt munkatárs semmit nem lát (ügyfél)', getDoc(doc(kilep,'clients','ck1')), 'fail');
await T('a zárolt munkatárs a saját havi tervét sem látja', getDoc(doc(kilep,'havi_terv','u-kilep_2026_11')), 'fail');
await T('a zárolt munkatárs a saját allowlist-bejegyzését látja (belépéskor)', getDoc(doc(kilep,'allowed_users','kilepett@ovb.hu')), 'ok');
await T('a felettes látja a zárolt munkatárs havi tervét', getDoc(doc(bela,'havi_terv','u-kilep_2026_11')), 'ok');
await T('a csapat-admin átadja a zárolt munkatárs ügyfelét magának', setDoc(doc(bela,'clients','ck1'), { ownerUid:'u-bela' }, { merge:true }), 'ok');
await T('csapattag (nem admin, nem felettes) NEM adhat át', setDoc(doc(bori,'clients','ck1'), { ownerUid:'u-bori' }, { merge:true }), 'fail');
await T('a csapat-admin zárolhat a csapatában', setDoc(doc(bela,'allowed_users','bori@ovb.hu'), { team:'b', zarolva:true }, { merge:true }), 'ok');
await T('a csapat-admin feloldhatja a zárolást', setDoc(doc(bela,'allowed_users','bori@ovb.hu'), { team:'b', zarolva:false }, { merge:true }), 'ok');
// ---------- megjelenített név ----------
await T('csapat-admin átírja a csapattagja nevét', setDoc(doc(bela,'employees','u-bori'), { nevKezi:'Kovács Bori' }, { merge:true }), 'ok');
await T('csapat-admin a nevén kívül mást nem írhat', setDoc(doc(bela,'employees','u-bori'), { team:'alap' }, { merge:true }), 'fail');
await T('csapat-admin más csapat tagjának nevét nem írhatja', setDoc(doc(bela,'employees',ADAM), { nevKezi:'X' }, { merge:true }), 'fail');
await T('csapattag (nem admin) más nevét nem írhatja', setDoc(doc(zsolt,'employees',ADAM), { nevKezi:'X' }, { merge:true }), 'fail');
await T('meghívás névvel a saját csapatba', setDoc(doc(bela,'allowed_users','nevvel@ovb.hu'), { team:'b', szerep:'tag', nev:'Új Ember' }), 'ok');
// ---------- eltávolított munkatárs jelölése ----------
await T('csapat-admin „törölt” jelölést tehet a csapattagja profiljára', setDoc(doc(bela,'employees','u-bori'), { torolve:true }, { merge:true }), 'ok');
await T('csapat-admin más csapat tagját nem jelölheti', setDoc(doc(bela,'employees',ADAM), { torolve:true }, { merge:true }), 'fail');
await T('a munkatárs a saját jelölését visszaveheti (újrabelépés)', setDoc(doc(bori,'employees','u-bori'), { torolve:false, team:'b' }, { merge:true }), 'ok');
// ---------- 9. ismeretlen kollekció ----------
await T('ismeretlen kollekció tiltott', setDoc(doc(mark,'valami_mas','x'),{a:1}), 'fail');

await env.cleanup();
console.log(out_.join('\n'));
const bad = out_.filter(l => l.startsWith('✗'));

console.log(`\n${out_.length - bad.length}/${out_.length} teszt zöld` + (bad.length ? ' — BUKÓ VAN' : ''));
process.exit(bad.length ? 1 : 0);
