import {readFileSync} from 'node:fs';import {test,before,after} from 'node:test';
import {initializeTestEnvironment as init,assertFails as no,assertSucceeds as yes} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,collection,query,where,getDocs} from 'firebase/firestore';
let env;const as=u=>u?env.authenticatedContext(u).firestore():env.unauthenticatedContext().firestore();
before(async()=>{env=await init({projectId:'demo-field-sales',firestore:{rules:readFileSync('firestore.rules','utf8')}});
 await env.withSecurityRulesDisabled(async c=>{const d=c.firestore(),s=(p,v)=>setDoc(doc(d,p),v);await s('meta/owner',{uid:'boss'});
  const P={nsm:['NSM',''],zsm:['ZSM','nsm'],rsm:['RSM','zsm'],asm:['ASM','rsm'],asm2:['ASM','rsm'],a1:['ASE','asm'],a2:['ASE','asm'],b1:['ASE','asm2'],gone:['ASE','asm']};
  for(const [k,[r,m]] of Object.entries(P)){await s('people/'+k,{n:k,r,m});await s('users/'+k,{emp:k,on:k!=='gone'})}
  for(const e of['a1','b1']){await s(`logs/${e}/b/2026-12-p1`,{emp:e,mo:'2026-12',v:{}});await s(`targets/${e}/b/2026-12`,{sec:1})}
  await s('money/d1',{s:{},i:{}});await s('photos/x',{emp:'a1',by:'a1',img:''})})});
after(()=>env.cleanup());
const L=(u,e)=>getDocs(query(collection(as(u),`logs/${e}/b`),where('mo','in',['2026-12'])));
test('visits: own, team and managers only',async()=>{for(const u of['a1','a2','asm','rsm','zsm','nsm','boss'])await yes(L(u,'a1'));for(const u of['b1','asm2','gone',null,'stranger'])await no(L(u,'a1'))});
test('an ASE writes only their own visits',async()=>{const v={emp:'a1',mo:'2026-12',v:{k:{o:'x'}}};await yes(setDoc(doc(as('a1'),'logs/a1/b/2026-12-p1'),v,{merge:true}));await no(setDoc(doc(as('a2'),'logs/a1/b/2026-12-p1'),v,{merge:true}));await yes(setDoc(doc(as('a1'),'logs/a1/b/2026-12-p2'),v,{merge:true}))});
test('targets are set by head office only',async()=>{await yes(getDoc(doc(as('a1'),'targets/a1/b/2026-12')));await no(getDoc(doc(as('a2'),'targets/a1/b/2026-12')));await no(setDoc(doc(as('a1'),'targets/a1/b/2026-12'),{sec:2}));await no(setDoc(doc(as('asm'),'targets/a1/b/2026-12'),{sec:2}));await yes(setDoc(doc(as('boss'),'targets/a1/b/2026-12'),{sec:2}))});
test('no one scores themselves',async()=>{await no(setDoc(doc(as('asm'),'actuals/asm/b/2026-12'),{x:1}));await yes(setDoc(doc(as('rsm'),'actuals/asm/b/2026-12'),{x:1}))});
test('ASEs add stock but not invoices',async()=>{await yes(setDoc(doc(as('a1'),'money/d1'),{s:{q:{val:1}}},{merge:true}));await no(setDoc(doc(as('a1'),'money/d1'),{i:{q:{amt:1}}},{merge:true}));await yes(setDoc(doc(as('asm'),'money/d1'),{i:{q:{amt:1}}},{merge:true}))});
test('photos follow the team',async()=>{await yes(getDoc(doc(as('asm'),'photos/x')));await no(getDoc(doc(as('b1'),'photos/x')));await no(setDoc(doc(as('b1'),'photos/y'),{emp:'a1',by:'b1',img:''}));await yes(setDoc(doc(as('a1'),'photos/z'),{emp:'a1',by:'a1',img:''}))});
test('no one can take over head office or make their own login',async()=>{await no(setDoc(doc(as('a1'),'meta/owner'),{uid:'a1'}));await no(setDoc(doc(as('a1'),'users/a1'),{emp:'nsm',on:true,adm:true}));await no(setDoc(doc(as('stranger'),'users/stranger'),{emp:'nsm',on:true}));await no(setDoc(doc(as('a1'),'people/a1'),{r:'NSM'},{merge:true}))});
