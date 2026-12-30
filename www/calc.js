// All KPI maths. No page access here, so it can be tested on its own.
const ROLES=['ASE','ASM','RSM','ZSM','NSM','MT NKAM','E-com KAM'];
const pad=n=>String(n).padStart(2,'0');
const dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const dn=s=>Math.round(Date.parse(s+'T00:00:00Z')/864e5);          // date string -> day number
const ds=n=>new Date(n*864e5).toISOString().slice(0,10);            // day number -> date string
const addMo=(m,k)=>{const [y,x]=m.split('-').map(Number),d=new Date(Date.UTC(y,x-1+k,1));return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)};
const moStart=m=>dn(m+'-01'),moEnd=m=>dn(addMo(m,1)+'-01')-1;
const bucket=(emp,d)=>emp+'_'+d.slice(0,7)+'-p'+Math.min(4,Math.ceil(+d.slice(8)/8));
const sum=(a,f)=>a.reduce((s,x)=>s+(f?f(x):x),0),div=(a,b)=>b?a/b:null;

// [key, points]. Keys starting m_ are typed in; the rest are worked out from entries.
const CARD={
 'ASE':[['sec',20],['out',15],['neo',10],['rng',5],['beat',5],['stk',5],['mcol',10],['dpay',5],['vis',5],['talk',5],['tst',5],['npd',5],['cnt',5]],
 'ASM':[['sec',20],['prim',10],['out',10],['neo',5],['exec',5],['npd',5],['ter',5],['dhl',5],['mcol',10],['dpay',15],['team',5],['clm',5]],
 'RSM':[['prim',15],['sec',15],['twn',10],['exec',5],['npd',5],['ter',5],['m_roi',5],['dpay',10],['mcol',5],['cyc',5],['m_trade',10],['team',5],['m_fc',5]],
 'ZSM':[['net',20],['sec',10],['m_prof',15],['out',10],['exec',5],['npd',5],['ter',5],['m_dso',5],['dpay',5],['cyc',5],['m_fc',5],['m_teamf',5],['m_ret',5]],
 'NSM':[['m_net',25],['m_prof',15],['m_chan',10],['out',5],['m_exec',5],['m_npdc',5],['ter',5],['thru',5],['m_wc',5],['m_coll',5],['cyc',5],['m_teamf',5],['m_fcn',5]],
 'MT NKAM':[['m_off',20],['m_open',15],['m_net',10],['m_store',5],['m_osa',10],['m_npds',5],['m_fill',5],['m_marg',10],['m_over',10],['m_exec',5],['m_tst',5]],
 'E-com KAM':[['m_net',25],['m_stock',15],['m_ad',10],['m_conv',5],['m_sos',10],['m_promo',5],['m_npdl',5],['m_prof',10],['m_list',5],['m_price',5],['m_fill',5]]};
// label, format, fixed target (null = set by the person entering it), 1 = lower is better
const KPI={sec:['Secondary sales','inr'],out:['Active outlets','n'],neo:['New outlets that reorder in 60 days','pct',.4],rng:['Variants per billed outlet','dec',3],beat:['Productive calls','pct',.4],
 stk:['Distributor stock, 21–30 days with core range in','stk'],mcol:['Retailer payments on time','pct',.95],dpay:['Distributor payments on time','pct',.95],vis:['Displays live','pct',.9],talk:['Promo talkers correct','pct',.9],tst:['Testers working','pct',.9],
 npd:['New product placement','pct',.7],cnt:['Panel stock counts done','pct',.95],prim:['Primary sales','inr'],net:['Net sales, general trade','inr'],exec:['In-store execution, weakest part','pct',.9],ter:['Tertiary ÷ secondary','pct',.9],
 dhl:['Distributors at 21–30 days of stock','pct',.85],team:['Team at 90% of secondary target','pct',.8],clm:['Claims sent within 15 days','pct',.95],twn:['Outlets and towns, weaker of the two','pct',1],cyc:['Distributor cash cycle','days',35,1],thru:['Secondary ÷ primary, 3 months','pct',.95],
 m_roi:['Distributors at minimum ROI (%)','num',80],m_trade:['Trade spend, % of net sales','num',null,1],m_fc:['Forecast accuracy (%)','num',70],m_fcn:['Forecast accuracy (%)','num',75],m_prof:['Contribution, ₹','num',null],m_dso:['Days sales outstanding','num',null,1],m_teamf:['Team at target (%)','num',80],m_ret:['Returns and near-expiry, % of net sales','num',2,1],
 m_net:['Net sales, ₹','num',null],m_chan:['Channels at 90% of target','num',3],m_exec:['Displays and talkers, weakest (%)','num',90],m_npdc:['Channels meeting launch target','num',3],m_wc:['Receivable plus stock days','num',null,1],m_coll:['Payments on time, all channels (%)','num',95],
 m_off:['Offtake, ₹','num',null],m_open:['Chains live','num',null],m_store:['Stores live (%)','num',90],m_osa:['On-shelf availability (%)','num',92],m_npds:['New product in agreed stores (%)','num',80],m_fill:['Order fill rate (%)','num',95],m_marg:['Account contribution, ₹','num',null],m_over:['Overdue, % of outstanding','num',5,1],m_tst:['Testers working (%)','num',90],
 m_stock:['In-stock rate (%)','num',95],m_ad:['Ad spend, % of platform sales','num',null,1],m_conv:['Conversion growth (%)','num',10],m_sos:['Share of search gain (points)','num',2],m_promo:['Promotions live on time (%)','num',95],m_npdl:['New SKUs live by launch (%)','num',90],m_list:['Listings rated 4.0+ and complete (%)','num',90],m_price:['Days below price floor','num',0,1]};

function reach(k,a,t){ // achievement, before floor and cap
  if(a==null||(t==null&&k!=='stk'))return null;
  if(k==='stk')return a>=21&&a<=30?1:0;
  if(KPI[k][3])return a<=t?1:t/a;
  return t?a/t:null}
const points=r=>r==null?null:r<.8-1e-9?0:Math.min(r,1.2);

// Oldest bill first
function fifo(items,pays){
  const p=pays.map(x=>({...x})).sort((a,b)=>a.d-b.d);let i=0;
  return items.slice().sort((a,b)=>a.due-b.due||a.d-b.d).map(b=>{let need=b.amt;const got=[];
    while(need>.005&&i<p.length){const x=Math.min(need,p[i].amt);got.push({d:p[i].d,amt:x});p[i].amt-=x;need-=x;if(p[i].amt<.005)i++}
    return{...b,got}})}
const dues=(bills,at)=>{let out=0,over=0;const age=[0,0,0,0];for(const b of bills)if(b.d<=at){const left=b.amt-sum(b.got.filter(g=>g.d<=at),g=>g.amt);if(left>.5){out+=left;const o=at-b.due;if(o>0){over+=left;age[o<=7?0:o<=14?1:o<=30?2:3]+=left}}}return{out,over,age}};
const onTime=(bills,a,b)=>{let due=0,ok=0;for(const x of bills)if(x.due>=a&&x.due<=b){due+=x.amt;ok+=sum(x.got.filter(g=>g.d<=x.due),g=>g.amt)}return div(ok,due)};

function makeCalc(D,todayStr){
  const today=dn(todayStr),O={},V=[],byO={},paid={},byE={};
  for(const [emp,b] of Object.entries(D.books))for(const [id,o] of Object.entries(b.o||{}))if(!o.off)O[id]={...o,id,emp,at:dn(o.at)};
  for(const [,l] of Object.entries(D.logs))for(const [id,v] of Object.entries(l.v||{}))if(!v.z)V.push({...v,id,emp:l.emp,day:dn(v.d)});
  V.sort((a,b)=>a.day-b.day||(a.h<b.h?-1:1));
  for(const v of V){(byO[v.o]??=[]).push(v);(byE[v.emp]??=[]).push(v);for(const [b,x] of Object.entries(v.p||{}))if(x)(paid[b]??=[]).push({d:v.day,amt:x})}
  const outlets=Object.values(O),people=Object.entries(D.people).filter(([,p])=>!p.off).map(([id,p])=>({...p,id}));
  const kids=id=>people.filter(p=>p.m===id);
  const under=(id,seen=new Set)=>{if(seen.has(id))return[];seen.add(id);return[id,...kids(id).flatMap(p=>under(p.id,seen))]};
  const ases=id=>under(id).filter(x=>D.people[x]?.r==='ASE');
  const credit=vs=>vs.filter(v=>v.val>0&&v.cr>0).map(v=>({id:v.id,o:v.o,d:v.day,due:v.day+v.cr,amt:v.val,got:paid[v.id]||[]}));
  const oBills=o=>credit(byO[o]||[]);
  const firstDay=V.length?V[0].day:today;
  const daily=(vs,at)=>{const from=at-89,x=vs.filter(v=>v.val>0&&v.day>=from&&v.day<=at);return x.length?sum(x,v=>v.val)/Math.max(14,Math.min(90,at-firstDay+1)):0};
  const distOf=emps=>{const s=new Set(outlets.filter(o=>emps.includes(o.emp)).map(o=>o.dist));for(const [id,x] of Object.entries(D.dists))if(emps.includes(x.m))s.add(id);return[...s].filter(x=>D.dists[x]&&!D.dists[x].off)};
  const live=x=>Object.entries(x||{}).filter(([,v])=>!v.z).map(([id,v])=>({...v,id}));
  const memo={};
  function dist(id,at=today){return memo[id+at]??=(()=>{
    const m=D.money[id]||{},inv=live(m.i).map(x=>({...x,d:dn(x.d),due:dn(x.due)})),pay=live(m.p).map(x=>({...x,d:dn(x.d)}));
    const bills=fifo(inv,pay),vs=outlets.filter(o=>o.dist===id).flatMap(o=>byO[o.id]||[]),day=daily(vs,at);
    const st=live(m.s).filter(x=>dn(x.d)<=at).sort((a,b)=>dn(a.d)-dn(b.d)).pop(),mk=dues(credit(vs),at),co=dues(bills,at);
    const inv90=inv.filter(x=>x.d>=at-89&&x.d<=at),pd=inv90.length?sum(inv90,x=>x.amt)/Math.max(14,Math.min(90,at-Math.min(...inv.map(x=>x.d))+1)):0;
    const sd=st&&day?st.val/day:null,md=day?mk.out/day:null,cd=pd?co.out/pd:0;
    return{id,inv,bills,co,mk,st,sd,md,cd,cyc:sd==null||md==null?null:sd+md-cd,worst:Math.max(0,...bills.filter(b=>b.amt-sum(b.got,g=>g.amt)>.5).map(b=>at-b.due))}})()}
  const inSize=(x,o)=>!x.sz?.length||x.sz.includes(o.sz);
  function raw(emps,mo){
    const a=moStart(mo),end=moEnd(mo),b=Math.min(end,today),R={};if(a>today)return R;
    const vs=emps.flatMap(e=>byE[e]||[]),mv=vs.filter(v=>v.day>=a&&v.day<=b),bv=mv.filter(v=>v.val>0),os=outlets.filter(o=>emps.includes(o.emp)&&o.at<=b);
    const T=k=>{const x=emps.map(e=>D.targets[e+'_'+mo]?.[k]).filter(x=>x>0);return x.length?sum(x):null};
    R.sec={a:sum(bv,v=>v.val),t:T('sec')};const billed=new Set(bv.map(v=>v.o));R.out={a:billed.size,t:T('out')};
    const coh=os.filter(o=>o.at+60>=a&&o.at+60<=b);R.neo={a:div(coh.filter(o=>new Set((byO[o.id]||[]).filter(v=>v.val>0&&v.day<=o.at+60).map(v=>v.day)).size>1).length,coh.length)};
    R.rng={a:div(sum([...billed],o=>new Set(bv.filter(v=>v.o===o).flatMap(v=>Object.keys(v.q||{}).filter(k=>v.q[k]>0))).size),billed.size)};
    const calls=mv.filter(v=>v.y!=='p');R.beat={a:div(calls.filter(v=>v.val>0).length,calls.length)};
    const cb=credit(vs);R.mcol={a:onTime(cb,a,b)};R.mk=dues(cb,b);
    const last=(o,f)=>(byO[o.id]||[]).filter(v=>v.day>=a&&v.day<=b&&f(v)).pop();
    const disp=os.filter(o=>o.vis);R.vis={a:div(disp.filter(o=>last(o,v=>v.x?.v!=null)?.x.v===1).length,disp.length)};
    const pr=live(D.cfg.cal?.P).filter(p=>dn(p.a)<=b&&dn(p.b)>=a);let pt=0,po=0;
    for(const p of pr)for(const o of os)if(inSize(p,o)){pt++;if(last(o,v=>v.x?.k?.[p.id]!=null)?.x.k[p.id]===1)po++}R.talk={a:div(po,pt)};
    let ti=0,tw=0,tm=0;for(const o of os)for(const s of Object.keys(o.ti||{}))if(o.ti[s]){ti++;const l=last(o,v=>v.x?.t?.[s]);if(l?.x.t[s]==='ok')tw++;if(l?.x.t[s]==='missing')tm++}
    R.tst={a:div(tw,ti)};R.testers={issued:ti,working:tw,missing:tm};
    const ex=[R.vis.a,R.talk.a,R.tst.a].filter(x=>x!=null);R.exec={a:ex.length?Math.min(...ex):null};
    let nt=0,no=0;for(const l of live(D.cfg.cal?.L)){const s=dn(l.d);if(s>b||s+45<a)continue;for(const o of os)if(inSize(l,o)){nt++;const w=(byO[o.id]||[]).filter(v=>v.day>=s&&v.day<=Math.min(s+45,b));if(w.some(v=>v.q?.[l.sku]>0)&&w.some(v=>v.x?.n?.[l.sku]===1))no++}}R.npd={a:div(no,nt)};
    const pan=os.filter(o=>o.pan),fort=b-a>=15?2:1;let cd=0,s1=0,te=0,first=Infinity;
    for(const o of pan){const c=(byO[o.id]||[]).filter(v=>v.s&&v.day<=b);if(c[0])first=Math.min(first,c[0].day);
      for(let f=0;f<fort;f++)if(c.some(v=>v.day>=(f?a+15:a)&&v.day<=(f?end:a+14)))cd++;
      for(let i=1;i<c.length;i++){const p=c[i-1],q=c[i];if(q.day<b-89)continue;for(const s of Object.keys(q.s))if(p.s[s]!=null&&q.s[s]!=null){const buy=sum((byO[o.id]||[]).filter(v=>v.day>=p.day&&v.day<q.day),v=>v.q?.[s]||0);s1+=buy;te+=p.s[s]+buy-q.s[s]}}}
    R.cnt={a:div(cd,pan.length*fort)};R.ter=b-first>=90&&s1?{a:te/s1}:{a:R.cnt.a,t:.95,alt:'Panel stock counts done (first 3 months)'};R.terNow=s1?te/s1:null;
    const di=distOf(emps).map(x=>dist(x,b));R.dists=di;const sd=di.filter(x=>x.sd!=null);
    const dead=sd.filter(x=>x.st.oos),avg=sd.length?sum(sd,x=>x.sd)/sd.length:null;
    R.stk={a:avg,bad:dead.length>0||sd.some(x=>x.sd<21||x.sd>30)};R.dhl={a:div(sd.filter(x=>x.sd>=21&&x.sd<=30).length,sd.length)};
    R.dpay={a:onTime(di.flatMap(x=>x.bills),a,b)};R.co={out:sum(di,x=>x.co.out),over:sum(di,x=>x.co.over)};
    const cy=di.filter(x=>x.cyc!=null);R.cyc={a:cy.length?sum(cy,x=>x.cyc)/cy.length:null};
    const inv=di.flatMap(x=>x.inv);R.prim={a:sum(inv.filter(x=>x.d>=a&&x.d<=b),x=>x.amt)};R.net={...R.prim};
    const q0=moStart(addMo(mo,-2)),p3=sum(inv.filter(x=>x.d>=q0&&x.d<=b),x=>x.amt);R.thru={a:p3?sum(vs.filter(v=>v.val>0&&v.day>=q0&&v.day<=b),v=>v.val)/p3:null};
    const pm=addMo(mo,-1),cl=di.flatMap(x=>live(D.money[x.id]?.c)).filter(c=>c.mo===pm);R.clm={a:div(cl.filter(c=>c.sub&&dn(c.sub)<=moEnd(pm)+15).length,cl.length)};
    R.towns=new Set([...billed].map(o=>O[o]?.town?.trim().toLowerCase()).filter(Boolean)).size;return R}
  const rmemo={},rawFor=(id,mo)=>rmemo[id+mo]??=raw(D.people[id]?.r==='ASE'?[id]:ases(id),mo);
  function card(id,mo){
    const p=D.people[id],R={...rawFor(id,mo)},M=D.actuals[id+'_'+mo]||{},own=D.targets[id+'_'+mo]||{};
    if(R.prim){R.prim={...R.prim,t:own.prim||null};R.net={...R.net,t:own.prim||null}}
    if(R.out&&R.towns!=null){const x=[R.out.t?R.out.a/R.out.t:null,own.towns?R.towns/own.towns:null].filter(v=>v!=null);R.twn={a:x.length?Math.min(...x):null}}
    const sub=kids(id).filter(k=>CARD[k.r]&&['ASE','ASM','RSM','ZSM'].includes(k.r)).map(k=>rawFor(k.id,mo).sec).filter(s=>s?.t);R.team={a:div(sub.filter(s=>s.a/s.t>=.9).length,sub.length)};
    let rows=CARD[p.r].map(([k,w])=>{const m=k.startsWith('m_'),x=m?{a:M[k]?.a??null,t:KPI[k][2]??M[k]?.t??null}:R[k]||{a:null};const t=x.t!==undefined?x.t:KPI[k][2]??null;
      let r=reach(k,x.a,t);if(k==='stk'&&x.bad)r=0;if(k==='m_price'&&x.a!=null)r=x.a<=0?1:0;return{k,w,m,a:x.a,t,label:x.alt||KPI[k][0],r}});
    const shift=(from,to)=>{const f=rows.find(x=>x.k===from),t=rows.find(x=>x.k===to);if(f&&t&&f.r==null){t.w+=f.w;f.w=0;f.moved=t.label}};
    const running=x=>live(D.cfg.cal?.[x]).some(l=>x==='P'?dn(l.a)<=moEnd(mo)&&dn(l.b)>=moStart(mo):dn(l.d)<=moEnd(mo)&&dn(l.d)+45>=moStart(mo));
    if(!running('L'))shift('npd',rows[0].k);if(!running('P'))shift('talk','vis');
    const gates=[];const load=R.prim&&R.prim.a>R.sec.a&&R.dists.some(x=>x.sd>45);
    for(const x of rows){x.pts=points(x.r);x.pts=x.pts==null?null:x.pts*x.w;if(load&&(x.k==='prim'||x.k==='net')){x.pts=0}}
    if(load&&rows.some(x=>x.k==='prim'||x.k==='net'))gates.push('Channel loading: primary is above secondary with over 45 days of stock. Primary points are zero.');
    const got=rows.filter(x=>x.pts!=null),of=sum(got,x=>x.w),score=of?sum(got,x=>x.pts)/of*100:null;
    const need=rows.some(x=>['sec','out','prim','net'].includes(x.k)&&x.r==null);let pay=score==null||of<70||need?null:score<80?0:score<90?50:score<100?75:score<110?100:120,held=false;
    if(R.mk&&(R.mk.out&&R.mk.over/R.mk.out>.1||R.co.out&&R.co.over/R.co.out>.1)){held=true;gates.push('Overdue is above 10% of dues. Payout is held until collected.')}
    if(M.m_over?.a>10){held=true;gates.push('Overdue is above 10% of dues. Payout is held until collected.')}
    if(M.fraud){pay=0;gates.push('False reporting recorded. No payout for this month.')}
    return{id,rows,of,score,pay,need,held,gates,R}}
  return{today,O,V,byO,outlets,people,kids,under,ases,oBills,dist,distOf,raw:rawFor,card,live,inSize,dues,daily}}
if(typeof module!=='undefined')module.exports={makeCalc,dn,ds,dstr,addMo,moStart,moEnd,bucket,CARD,KPI,ROLES,reach,points,fifo,dues,onTime};
