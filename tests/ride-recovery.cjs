'use strict';
// The reader and its retry queue run unmodified against a small PostgREST double.
// All examples are synthetic. There is deliberately no support for writes.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=file=>fs.readFileSync(path.join(__dirname,'../web',file),'utf8');
const app=src('app.js');
const reader=app.slice(app.indexOf('let lastRideLoad ='),app.indexOf('/*',app.indexOf('function watchRides_()')));
const conversion=app.slice(app.indexOf('const rowToRec ='),app.indexOf('\n});',app.indexOf('const rowToRec ='))+4);
const recovery=src('ride-recovery.js');
const id=n=>'r'+String(n).padStart(6,'0');
function ride(n){return {id:id(n),user_id:'me',work_date:'2026-12-13',dep:21,fare:900,place:'A'};}
function model(size=700,install=true){
  const data={rides:Array.from({length:size},(_,i)=>ride(i+1)),profiles:[{id:'me',display_name:'Test'}]};
  const calls=[],paints=[],timers=new Map(),win=new EventTarget(),doc=new EventTarget();
  doc.hidden=false;
  doc.getElementById=()=>null;
  const db={
    from(table){
      let fields,opts,after='',limit=Infinity;
      return {
        select(f,o){fields=f;opts=o;return this;},
        order(f,{ascending}){assert.equal(f,'id');assert.equal(ascending,true);return this;},
        gt(f,key){assert.equal(f,'id');after=key;return this;},
        limit(v){limit=v;return this;},
        async then(resolve,reject){
          try {
            const available=data[table].filter(r=>r.id>after).sort((a,b)=>a.id.localeCompare(b.id));
            const result={
              count:opts?.count==='exact'?available.length:null,
              data:opts?.head?null:available.slice(0,Math.min(limit,data.cap||Infinity)).map(r=>fields==='id'?{id:r.id}:{...r})
            };
            const info={table,fields,head:!!opts?.head,after,confirmation:table==='rides' && limit===1000};
            calls.push(info);
            await data.intercept?.(info,result);
            resolve(result);
          }catch(e){reject(e);}
        }
      };
    }
  };
  const ctx=vm.createContext({
    window:win,document:doc,navigator:{onLine:true},ME:{user:{id:'me'}},db,records:[],names:{},
    fillRides:rows=>rows,
    readWithTimeout_:req=>Promise.resolve(req),troGotClear_(){},
    render(){paints.push(ctx.records.map(r=>r.id))},
    setTimeout(fn,ms){const token={};timers.set(token,{fn,ms});return token;},
    clearTimeout(token){timers.delete(token);}
  });
  vm.runInContext(conversion+'\n'+reader+'\nrequestRidePaint_=render;',ctx);
  if(install)vm.runInContext(recovery,ctx);
  vm.runInContext('watchRides_()',ctx);
  return {
    ctx,db,calls,data,paints,timers,win,doc,load:()=>ctx.reload(),poll:()=>ctx.queueRides_(1),
    failed:()=>vm.runInContext('rideLoadFailed',ctx),
    async retry(){const t=[...timers.values()];assert.equal(t.length,1);await t[0].fn();return t[0].ms}
  };
}
function swapBehindCursor(f){
  f.data.intercept=({fields,after})=>{
    if(fields!=='*'||!after)return;
    delete f.data.intercept;
    // A correction between pages can delete one ID and insert one further back.
    f.data.rides.shift();f.data.rides.push(ride(0));
  };
}
test('fallback refuses a stale multi-page read even with unchanged total, retries with current IDs',async()=>{
  const f=model();swapBehindCursor(f);await f.load();
  assert.equal(f.failed(),true);assert.equal(f.ctx.records.length,0);
  assert.equal(await f.retry(),5000);assert.equal(f.failed(),false);
  assert.equal(f.ctx.records.length,700);assert.equal(f.ctx.records[0].id,id(0));
  assert.equal(f.ctx.records.some(r=>r.id===id(1)),false);
});
test('growth behind cursor and unstable ID checks keep the last good list',async()=>{
  const f=model();await f.load();const old=f.ctx.records;
  f.data.intercept=({fields,after})=>{
    if(fields==='*'&&after)f.data.rides.push(ride(0));
  };
  await f.load();assert.equal(f.failed(),true);assert.equal(f.ctx.records,old);
  f.data.intercept=({confirmation},res)=>{if(confirmation)res.error=Error('offline')};
  await f.load();assert.equal(f.failed(),true);assert.equal(f.ctx.records,old);
  delete f.data.intercept;await f.load();assert.equal(f.ctx.records.length,701);
});
test('separate rides sharing the same person, day, time, place and fare survive all page caps',async()=>{
  const f=model(1540);f.data.cap=173;
  await f.load();
  assert.equal(f.failed(),false);assert.equal(f.ctx.records.length,1540);
  assert.equal(new Set(f.ctx.records.map(x=>x.id)).size,1540);
  assert.equal(f.calls.filter(x=>x.confirmation).length,Math.ceil(1540/173));
  const n=f.calls.length;await f.poll();
  assert.equal(f.calls.length,n+1);assert.equal(f.calls.at(-1).head,true);
});
test('a late pre-disconnect response is never published or used to grant a reward',async()=>{
  const f=model(5);
  f.data.intercept=({fields})=>{
    if(fields!=='*')return;
    delete f.data.intercept;
    f.win.dispatchEvent(new Event('offline'));f.data.rides.pop();f.win.dispatchEvent(new Event('online'));
  };
  await f.load();
  assert.equal(f.failed(),false);assert.equal(f.ctx.records.length,4);
  assert.equal(f.paints.some(a=>a.includes(id(5))),false);
  assert.equal(f.timers.size,1);
});
test('version-guarded full reads skip the extra ID pass and reject stale revisions',async()=>{
  const f=model();let digest='initial';f.db.rpc=()=>Promise.resolve({data:digest});
  await f.load();assert.equal(f.failed(),false);
  const old=f.ctx.records;
  f.data.intercept=({fields})=>{if(fields==='*')digest='updated'};
  await f.load();assert.equal(f.failed(),true);assert.equal(f.ctx.records,old);
  assert.equal(f.calls.some(x=>x.confirmation),false);
});
test('missing active profile cannot be published as a fresh ledger',async()=>{
  const f=model(2);await f.load();const old=f.ctx.records;
  f.data.profiles=[];f.data.rides=[];
  await f.load();assert.equal(f.failed(),true);assert.equal(f.ctx.records,old);
  f.data.profiles=[{id:'me',display_name:'Test'}];
  await f.load();assert.equal(f.failed(),false);assert.equal(f.ctx.records.length,0);
});
test('truncated confirmation responses and repeating cursors are never treated as a complete list',async()=>{
  for(const mode of ['short','repeat']){
    const f=model(1200);
    f.data.intercept=({confirmation,after},res)=>{
      if(confirmation&&after){
        if(mode==='short')res.data=[];
        else res.data[0]={id:after};
      }
    };
    await f.load();assert.equal(f.failed(),true);assert.equal(f.ctx.records.length,0);
  }
});
test('one queued post-write refresh wins over a simultaneous ordinary read',async()=>{
  const f=model(3);
  f.data.intercept=({fields})=>{
    if(fields!=='*')return;
    delete f.data.intercept;f.data.rides[0].fare=2000;f.load();
  };
  await f.load();assert.equal(f.ctx.records[0].fare,2000);assert.equal(f.paints.length,1);
});
test('a late-loaded reader supersedes an in-flight startup fetch before publishing it',async()=>{
  const f=model(4,false);
  f.data.intercept=({fields})=>{
    if(fields!=='*')return;
    delete f.data.intercept;
    f.data.rides.pop();
    vm.runInContext(recovery,f.ctx);
  };
  await f.load();
  assert.equal(f.ctx.records.length,3);assert.equal(f.paints.length,1);
  assert.equal(f.calls.filter(x=>x.confirmation).length,1);
});
test('phone clock rollback forces reconciliation even when a fare edit leaves the row count unchanged',async()=>{
  const f=model(2);await f.load();
  f.data.rides[0].fare=1200;
  vm.runInContext('lastRideLoad=Date.now()+3600000',f.ctx);
  await f.poll();assert.equal(f.ctx.records[0].fare,1200);
});
test('a proxy omitting totals requires a final empty page, not a guessed page cap',async()=>{
  const f=model(1200);f.data.cap=200;
  f.data.intercept=(_,res)=>{res.count=null};
  await f.load();
  assert.equal(f.failed(),false);assert.equal(f.ctx.records.length,1200);
  assert.equal(f.calls.filter(x=>x.confirmation).length,7);
  const old=f.ctx.records;f.data.rides=[];
  await f.load();assert.equal(f.failed(),true);assert.equal(f.ctx.records,old);
  delete f.data.intercept;await f.retry();
  assert.equal(f.failed(),false);assert.equal(f.ctx.records.length,0);
});
test('the real garage only observes verified snapshots; reconnect and replay cannot duplicate credit',async()=>{
  const f=model(700), {ctx,doc,win}=f;
  const storage=new Map(),lane={querySelector:()=>null};
  const appRoot={hidden:false};
  doc.getElementById=id=>id==='panesTop'?lane:id==='app'?appRoot:null;
  ctx.tab='in';
  doc.querySelector=()=>null;
  doc.documentElement={classList:{contains:()=>false}};
  win.TNCrew=require('../web/crew.js');
  Object.assign(ctx,{
    MutationObserver:class {observe(){}},setInterval(){},queueMicrotask,
    bannerCard:()=>'',bnPlate_:()=>'',bannerSvg:()=>'',bnDrawMap_:()=>'',refreshDriveSky_:()=>{},
    accountKey_:key=>key+'.me',troAll:()=>[],troLv:()=>({lv:1}),
    localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)}
  });
  vm.runInContext(src('track.js'),ctx);
  const balance=()=>JSON.parse(storage.get('tn.garage.v1.me')).points;
  await f.load();assert.equal(balance(),10000);
  const extra={...ride(701),source_key:'synthetic'};
  f.data.rides.push(extra);
  f.data.intercept=({confirmation},res)=>{if(confirmation)res.data.pop()};
  await f.load();assert.equal(f.failed(),true);assert.equal(balance(),10000);
  delete f.data.intercept;await f.retry();
  assert.equal(f.failed(),false);assert.equal(balance(),10130);
  extra.id=id(702);await f.load();assert.equal(balance(),10130);
  f.win.dispatchEvent(new Event('offline'));f.win.dispatchEvent(new Event('online'));
  await f.poll();assert.equal(balance(),10130);
});

test('a same-ID manual correction during pagination cannot be certified as current',async()=>{
 for(const [field,value] of Object.entries({
   fare:1700,work_date:'2026-12-14',dep:21.5,wait_min:12,ride_min:11,place:'B',
   note:'corrected',method:'other',source_key:'new-source',user_id:'other'
 })){
  const f=model(510);await f.load();const before=f.ctx.records;
  f.data.intercept=({fields,after,confirmation})=>{
   if(fields!=='*'||!after||confirmation)return;
   delete f.data.intercept;f.data.rides[0][field]=value;
  };
  await f.load();assert.equal(f.failed(),true,field);assert.equal(f.ctx.records,before,field);
  await f.retry();assert.equal(f.failed(),false,field);assert.notEqual(f.ctx.records,before,field);
  const row=f.ctx.records.find(r=>r.id===id(1));
  const raw={work_date:'date',wait_min:'wait',ride_min:'rawRide',place:'rawPlace'};
  assert.equal(row[raw[field]||field],value,field);
 }
});
test('verification ignores derived labels and ride estimates',async()=>{
 const f=model(12);
 f.ctx.fillRides=rows=>rows.map(r=>({...r,place:'display alias',ride:55}));
 await f.load();await f.load();
 assert.equal(f.failed(),false);assert.equal(f.ctx.records[0].ride,55);
 assert.equal(f.ctx.records[0].rawPlace,'A');
});
test('an invalidated account cannot publish a delayed ledger response',async()=>{
 const f=model(12);const account=new AbortController();
 f.ctx.ME.accountSignal=account.signal;
 f.data.intercept=({confirmation})=>{if(confirmation)account.abort()};
 await f.load();assert.equal(f.failed(),true);
 assert.equal(f.ctx.records.length,0);assert.equal(f.paints.some(rows=>rows.length),false);
 const n=f.calls.length;await f.retry();assert.equal(f.calls.length,n);
});

test('admin status distinguishes pending checks and historical differences from success',()=>{
  const start=app.indexOf('function gasSyncHTML_'), end=app.indexOf('function gasStatCard',start);
  assert.ok(start>0&&end>start);
  const ctx={esc:String};
  vm.runInNewContext(app.slice(start,end),ctx,{timeout:1000});
  for(const [state,n,review,label] of [
    ['running',null,null,'実行開始'],['ok',0,null,'正常終了'],
    ['review',0,4,'要照合 4件'],['error',null,null,'同期未完了'],
    ['review',null,null,'結果不明'],[undefined,null,null,'結果不明']
  ]){
    const result=ctx.gasSyncHTML_({at:'01-03 00:00',state,n,review});
    assert.ok(result.includes(label));
    if(state!=='ok')assert.ok(!result.includes('正常終了'));
  }
});
