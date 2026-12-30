// Made-up team and trade for "Try with sample data". It stays in the viewer's page and is never saved.
function sampleData(todayStr){
  let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)],today=dn(todayStr),mo=todayStr.slice(0,7);
  const D={people:{},dists:{},books:{},logs:{},money:{},targets:{},actuals:{},cfg:{},requests:{}};
  const P=(id,n,r,m)=>D.people[id]={n,r,m:m||''};
  P('n1','Sample NSM','NSM');P('z1','Sample ZSM West','ZSM','n1');P('r1','Rohan (sample)','RSM','z1');P('a1','Meera (sample)','ASM','r1');P('a2','Imran (sample)','ASM','r1');
  P('e1','Asha (sample)','ASE','a1');P('e2','Vikram (sample)','ASE','a1');P('e3','Neha (sample)','ASE','a2');P('e4','Joseph (sample)','ASE','a2');P('k1','Sample MT NKAM','MT NKAM','n1');P('k2','Sample E-com KAM','E-com KAM','n1');
  const sk=['London 1','London 2','Oxford 1','Oxford 2','Imperial 1','Imperial 2'];D.cfg.set={sk:Object.fromEntries(sk.map((n,i)=>['s'+(i+1),{n,pr:150+20*Math.floor(i/2),core:i<4,i}]))};
  D.cfg.cal={P:{p1:{n:'Festive offer talker',of:'₹20 off',a:ds(today-12),b:ds(today+10),sz:['L','M']}},L:{l1:{sku:'s6',d:ds(today-32),sz:['L','M']}}};
  const DI=[['d1','Sample Distributor Thane','Thane','a1'],['d2','Sample Distributor Pune','Pune','a2']];for(const [id,n,town,m] of DI)D.dists[id]={n,town,m,cr:7};
  const A=['Shree','New','City','Royal','Star','Metro','Sai','Classic','Prime','Apna','Lucky','Modern'],B=['Medical','General Store','Cosmetics','Super Mart','Provision'],sec={d1:0,d2:0},byDay={d1:{},d2:{}};
  ['e1','e2','e3','e4'].forEach((e,ei)=>{const dist=ei<2?'d1':'d2',town=pick(ei<2?['Thane','Kalyan']:['Pune','Pimpri']);D.books[e]={emp:e,o:{}};
    for(let i=0;i<24;i++){const id=e+'o'+i,sz=i%4===0?'L':i%4<3?'M':'S',at=today-(i<17?118:Math.round(70*rnd())+3);
      const o=D.books[e].o[id]={n:A[i%12]+' '+B[(i+ei)%5]+(i>11?' '+(i-10):''),town,ty:B[(i+ei)%5],sz,dist,wd:i%6+1,at:ds(at),vis:sz==='L'?1:0,pan:i<8?1:0};if(sz==='L')o.ti={s1:1,s3:1};
      let stock=pick([8,10,12]),bought=stock,lastCount=-99,open=[];const st=Object.fromEntries(['s1','s2','s3'].map(k=>[k,6]));
      for(let d=Math.max(at,today-115);d<=today;d++){if(new Date(d*864e5).getUTCDay()!==i%6+1||rnd()<.12||(d===today&&i>11))continue;
        const x={},v={o:id,d:ds(d),h:pad(10+i%7)+':'+pad(Math.floor(rnd()*60)),q:{},val:0,x},skill=[.62,.45,.55,.4][ei];
        if(o.pan&&d-lastCount>=13){v.s={...st};lastCount=d}
        const over=open.filter(b=>b.due<d);
        if(rnd()<skill){const n=1+Math.floor(rnd()*4);for(let j=0;j<n;j++){const k=(j===0&&d>today-32&&rnd()<.5)?'s6':'s'+(1+Math.floor(rnd()*5)),q=pick([3,6,6,12]);v.q[k]=q;if(st[k]!=null)st[k]+=q}
          v.val=sum(Object.entries(v.q),([k,q])=>q*D.cfg.set.sk[k].pr);v.cr=over.length||rnd()<.3?0:14;const day=byDay[dist];day[d]=(day[d]||0)+v.val}else v.r=pick(['Enough stock','Owner not there','Asked to come later']);
        const pay=open.filter(b=>b.due-d<=7&&rnd()<.93);if(pay.length){v.p=Object.fromEntries(pay.map(b=>[b.id,b.amt]));open=open.filter(b=>!pay.includes(b))}
        if(o.vis)x.v=rnd()<.93?1:0;if(o.sz!=='S'&&d>=today-12)x.k={p1:rnd()<.88?1:0};if(o.ti)x.t={s1:rnd()<.93?'ok':'empty',s3:rnd()<.9?'ok':pick(['damaged','missing'])};if(d>today-32&&o.sz!=='S')x.n={s6:rnd()<.8?1:0};
        const vid=id+'v'+d,bk=bucket(e,v.d);(D.logs[bk]??={emp:e,mo:v.d.slice(0,7),v:{}}).v[vid]=v;if(v.cr)open.push({id:vid,due:d+14,amt:v.val});
        for(const k in st)st[k]=Math.max(1,st[k]-pick([1,2,2,3]))}}
    for(let k=-3;k<=0;k++)D.targets[e+'_'+addMo(mo,k)]={sec:[135000,98000,130000,118000][ei],out:22}});
  for(const [id] of DI){const m=D.money[id]={i:{},p:{},s:{},c:{}};let wk=0;for(let d=today-112;d<=today;d+=14,wk++){const amt=Math.round(sum(Object.entries(byDay[id]).filter(([x])=>+x>=d-14&&+x<d),([,v])=>v)/100)*100||45000;m.i['i'+wk]={no:'INV-'+(100+wk),d:ds(d),due:ds(d+7),amt};const pd=d+(id==='d2'&&wk%3===2?11:5);if(pd<=today)m.p['p'+wk]={d:ds(pd),amt,ref:'NEFT'}}
    const day=sum(Object.values(byDay[id]))/115;for(let k=0;k<4;k++)m.s['s'+k]={d:ds(today-2-28*k),val:Math.round(day*(id==='d1'?26:38)),oos:0};
    for(let k=-3;k<0;k++){const cm=addMo(mo,k);m.c['c'+k]={mo:cm,amt:4200,what:'Scheme claim',sub:ds(Math.min(today,moEnd(cm)+(id==='d2'&&k===-1?18:9))),set:k<-1?ds(moEnd(cm)+30):''}}}
  for(let k=-3;k<=0;k++){const m=addMo(mo,k);D.targets['a1_'+m]={prim:290000};D.targets['a2_'+m]={prim:320000};D.targets['r1_'+m]={prim:610000,towns:3};D.targets['z1_'+m]={prim:610000}}
  return D}
if(typeof module!=='undefined')module.exports={sampleData};
