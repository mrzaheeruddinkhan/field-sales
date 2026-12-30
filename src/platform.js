// Connects the app screens to Firebase, GPS, camera and file sharing.
import {initializeApp,deleteApp} from 'firebase/app';
import {initializeAuth,indexedDBLocalPersistence,inMemoryPersistence,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,sendPasswordResetEmail,updatePassword,reauthenticateWithCredential,EmailAuthProvider,signOut} from 'firebase/auth';
import {initializeFirestore,persistentLocalCache,persistentSingleTabManager,CACHE_SIZE_UNLIMITED,doc,collection,query,where,onSnapshot,getDoc,getDocFromServer,setDoc,writeBatch,terminate,clearIndexedDbPersistence,waitForPendingWrites} from 'firebase/firestore';
import {Capacitor} from '@capacitor/core';import {App} from '@capacitor/app';import {Geolocation} from '@capacitor/geolocation';import {Camera} from '@capacitor/camera';import {Filesystem,Directory,Encoding} from '@capacitor/filesystem';import {Share} from '@capacitor/share';
import config from '../firebase-config.json';
const native=Capacitor.isNativePlatform(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const SUBBED=['logs','targets','actuals'];           // kept per person, so each one can be protected
let app,auth,db,me=null,prof=null,waiting=0;const FS=window.FS={state:'load',native,err:'',reject:null,status:null};
const say=e=>({'auth/invalid-credential':'Wrong user ID or password.','auth/wrong-password':'Wrong user ID or password.','auth/user-not-found':'Wrong user ID or password.','auth/invalid-email':'Check the user ID or email.','auth/too-many-requests':'Too many tries. Wait a few minutes.','auth/network-request-failed':'Internet is needed for this step.','unavailable':'Internet is needed for this step.','auth/email-already-in-use':'That login already exists.','auth/weak-password':'Use a stronger password.','auth/operation-not-allowed':'Email/Password sign-in is not switched on in Firebase.','auth/user-disabled':'This login is switched off.','permission-denied':'Firebase refused this. Check that the security rules were published.','auth/requires-recent-login':'Log out, log in again, then retry.'}[e?.code]||'That did not work ('+(e?.code||'unknown')+').');
FS.say=say;
if(!config.apiKey||config.apiKey.startsWith('PASTE')){FS.state='noconfig';FS.ready=Promise.resolve()}
else{
  app=initializeApp(config);auth=initializeAuth(app,{persistence:indexedDBLocalPersistence});
  db=initializeFirestore(app,{ignoreUndefinedProperties:true,localCache:persistentLocalCache({cacheSizeBytes:CACHE_SIZE_UNLIMITED,tabManager:persistentSingleTabManager({})})});
  FS.ready=new Promise(done=>{const stop=onAuthStateChanged(auth,async u=>{stop();me=u;
    if(!u){FS.state='login';try{const s=await Promise.race([getDocFromServer(doc(db,'meta/owner')),sleep(8000)]);if(s&&!s.exists())FS.state='first'}catch(e){if(e.code==='permission-denied')FS.err=say(e)}return done()}
    const key='fs-prof-'+u.uid;try{prof=JSON.parse(localStorage.getItem(key))}catch{}
    const load=async()=>{const [o,m]=await Promise.all([getDocFromServer(doc(db,'meta/owner')),getDocFromServer(doc(db,'users',u.uid)).catch(e=>{if(e.code==='unavailable')throw e;return null})]);return{own:o.exists()&&o.data().uid===u.uid,...(m?.exists()?m.data():{})}};
    try{const p=await Promise.race([load(),sleep(prof?4000:15000)]);if(p){prof=p;localStorage.setItem(key,JSON.stringify(p))}}catch(e){if(!prof)FS.err=say(e)}
    FS.state=prof?.own||prof?.on?'in':prof?'nolink':'retry';done()})});
}
// ---------- login
const mail=(id,n)=>`${id}-${n}@${config.projectId}.firebaseapp.com`,clean=s=>s.trim().toLowerCase();
FS.signIn=async(id,pw)=>{id=clean(id);let m=id;if(!id.includes('@')){if(!/^[a-z0-9._]{3,30}$/.test(id))throw{code:'auth/invalid-email'};const s=await getDocFromServer(doc(db,'logins',id));if(!s.exists())throw{code:'auth/invalid-credential'};m=mail(id,s.data().n)}await signInWithEmailAndPassword(auth,m,pw);location.reload()};
FS.first=async(email,pw)=>{let c;try{c=await createUserWithEmailAndPassword(auth,clean(email),pw)}catch(e){if(e.code!=='auth/email-already-in-use')throw e;c=await signInWithEmailAndPassword(auth,clean(email),pw)}await setDoc(doc(db,'meta/owner'),{uid:c.user.uid,at:new Date().toISOString()});location.reload()};
FS.forgot=e=>sendPasswordResetEmail(auth,clean(e));
FS.changePw=async(old,pw)=>{await reauthenticateWithCredential(auth.currentUser,EmailAuthProvider.credential(auth.currentUser.email,old));await updatePassword(auth.currentUser,pw)};
// Head office makes or replaces a login. A second connection is used so head office stays logged in.
FS.makeLogin=async(emp,id,pw,adm,oldUid)=>{id=clean(id);if(!/^[a-z][a-z0-9._]{2,29}$/.test(id))throw{msg:'Use 3 to 30 letters or numbers for the user ID, starting with a letter.'};
  const L=await getDocFromServer(doc(db,'logins',id));if(L.exists()&&L.data().emp!==emp)throw{msg:'That user ID belongs to someone else.'};
  const n=L.exists()?L.data().n+1:1,app2=initializeApp(config,'x'+Date.now()),a2=initializeAuth(app2,{persistence:inMemoryPersistence});
  try{let c,k=n;for(;;k++){try{c=await createUserWithEmailAndPassword(a2,mail(id,k),pw);break}catch(e){if(e.code!=='auth/email-already-in-use'||k>n+5)throw e}}
    const b=writeBatch(db);b.set(doc(db,'users',c.user.uid),{emp,on:true,adm:!!adm});b.set(doc(db,'logins',id),{emp,n:k});b.set(doc(db,'people',emp),{uid:c.user.uid,lid:id},{merge:true});if(oldUid)b.set(doc(db,'users',oldUid),{on:false},{merge:true});await b.commit()}
  finally{await signOut(a2).catch(()=>{});await deleteApp(app2)}};
FS.access=(uid,on)=>uid?setDoc(doc(db,'users',uid),{on},{merge:true}):null;
FS.unsent=()=>waiting;
if(db)FS.ready.then(()=>{if(FS.state==='in'){FS.old=true;waitForPendingWrites(db).then(()=>{FS.old=false;FS.status?.()}).catch(()=>{});setTimeout(()=>FS.status?.(),3500)}}); // entries left from last time
FS.logout=async()=>{const ok=await Promise.race([waitForPendingWrites(db).then(()=>true),sleep(8000)]);if(!ok)throw{msg:'Some entries have not been sent yet. Connect to the internet, then log out.'};await signOut(auth);await terminate(db);await clearIndexedDbPersistence(db).catch(()=>{});for(const k of Object.keys(localStorage))if(k.startsWith('fs-'))localStorage.removeItem(k);location.reload()};
// ---------- data: Firestore keeps its own copy on the phone and sends changes when online
const cut=id=>{const i=id.indexOf('_');return[id.slice(0,i),id.slice(i+1)]};
const ref=(c,id)=>SUBBED.includes(c)?doc(db,c,cut(id)[0],'b',cut(id)[1]):doc(db,c,id);
const bad=e=>({code:e.code==='permission-denied'||e.code==='invalid-argument'?'invalid_argument':e.code==='resource-exhausted'?'quota_exceeded':'unavailable'});
const push=async(r,d)=>{waiting++;FS.status?.();const p=setDoc(r,d,{merge:true}).finally(()=>{waiting--;FS.status?.()});let late=false,fail;p.catch(e=>{if(late)FS.reject?.(bad(e).code);else fail=e});await Promise.race([p.catch(()=>{}),sleep(400)]);late=true;if(fail)throw bad(fail)};
const snap=(id,s)=>({id,exists:s.exists(),data:()=>s.data(),metadata:{fromCache:s.metadata.fromCache}});
const listen=(q,name,next,err)=>onSnapshot(q,s=>next({docs:s.docs.map(d=>snap(name(d.id),d)),docChanges:()=>s.docChanges().map(c=>({type:c.type,doc:{id:name(c.doc.id)}}))}),e=>err?.(bad(e)));
const DB={collection:c=>({doc:id=>({get:async()=>({exists:true}),set:d=>push(ref(c,id),d),update:d=>push(ref(c,id),d)}),onSnapshot:(n,e)=>listen(collection(db,c),x=>x,n,e),
  person:(emp,ms)=>({onSnapshot:(n,e)=>listen(ms?query(collection(db,c,emp,'b'),where('mo','in',ms)):collection(db,c,emp,'b'),x=>emp+'_'+x,n,e)})})};
// ---------- GPS and camera
FS.locate=async()=>{try{if(native){let p=await Geolocation.checkPermissions();if(p.location!=='granted')p=await Geolocation.requestPermissions({permissions:['location']});if(p.location!=='granted')return{no:'Location permission is off'}}
  const g=await Geolocation.getCurrentPosition({enableHighAccuracy:true,timeout:25000,maximumAge:0});return{la:+g.coords.latitude.toFixed(6),lo:+g.coords.longitude.toFixed(6),ac:Math.round(g.coords.accuracy)}}catch(e){return{no:/disabled|enabled/i.test(e?.message||'')?'Phone location is switched off':'Location could not be found'}}};
FS.photo=async(emp,outlet,g)=>{let p;try{p=await Camera.getPhoto({source:'CAMERA',resultType:'uri',quality:80,width:1280,correctOrientation:true,saveToGallery:false})}catch(e){if(/cancel/i.test(e?.message||''))return null;throw{msg:/denied|permission/i.test(e?.message||'')?'Allow camera access in phone settings.':'The camera did not open. Try again.'}}
  const b=await createImageBitmap(await(await fetch(p.webPath)).blob()),id=Date.now().toString(36)+Math.random().toString(36).slice(2,8),at=new Date();
  const c=document.createElement('canvas'),k=Math.min(1,1000/Math.max(b.width,b.height));c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);const x=c.getContext('2d');x.drawImage(b,0,0,c.width,c.height);
  const lines=[outlet,at.toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}),g?.la!=null?`${g.la}, ${g.lo} (within ${g.ac} m)`:'No location'],f=Math.max(18,Math.round(c.width/34));x.fillStyle='rgba(0,0,0,.6)';x.fillRect(0,c.height-f*4.6,c.width,f*4.6);x.fillStyle='#fff';x.font=`600 ${f}px sans-serif`;lines.forEach((t,i)=>x.fillText(t,f*.6,c.height-f*4.6+f*1.4*(i+1),c.width-f*1.2));
  let q=.6,img;do{img=c.toDataURL('image/jpeg',q);q-=.1}while(img.length>160000&&q>.2);
  await push(doc(db,'photos',id),{emp,by:me.uid,at:at.toISOString(),img,...(g?.la!=null?{g}:{})});return id};
const seen={};FS.photoUrl=async id=>{if(!seen[id]){const s=await getDoc(doc(db,'photos',id));const i=s.exists()&&s.data().img;if(!/^data:image\/jpeg;base64,/.test(i||''))return null;seen[id]=i}return seen[id]};
const files={save:async({filename,data})=>{if(!native){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=filename;a.click();return}const w=await Filesystem.writeFile({path:filename,data,directory:Directory.Cache,encoding:Encoding.UTF8});await Share.share({title:filename,files:[w.uri]}).catch(e=>{if(!/cancel/i.test(e?.message||''))throw e})}};
if(native)App.addListener('backButton',()=>{if(!FS.back?.())App.exitApp()});
window.claude={use:async n=>{await FS.ready;if(FS.state!=='in')return null;return{db:DB,downloads:files,user:{id:async()=>me.uid,canEdit:async()=>!!(prof.own||prof.adm&&prof.on),can:async()=>true,profiles:async()=>({})}}[n]||null}};
